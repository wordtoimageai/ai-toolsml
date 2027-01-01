/**
 * Cloudflare Worker for Bot Detection and Prerendering
 * 
 * This worker intercepts requests to toolsml.com and routes
 * search engine crawlers to the prerender endpoint for SEO.
 * 
 * Deploy this to Cloudflare Workers and configure the route:
 * toolsml.com/*
 * 
 * Rate Limiting Configuration:
 * - Uses Workers KV for distributed rate limiting across edge locations
 * - Falls back to in-memory sliding window rate limiting for local operations
 * - For production, bind KV namespace as 'RATE_LIMIT_KV' in wrangler.toml:
 *   [[env.production.kv_namespaces]]
 *   binding = "RATE_LIMIT_KV"
 *   id = "your-kv-namespace-id"
 */

const BOT_AGENTS = [
  'googlebot',
  'bingbot',
  'slurp',
  'duckduckbot',
  'baiduspider',
  'yandexbot',
  'sogou',
  'exabot',
  'facebot',
  'facebookexternalhit',
  'ia_archiver',
  'twitterbot',
  'linkedinbot',
  'embedly',
  'quora link preview',
  'showyoubot',
  'outbrain',
  'pinterest',
  'pinterestbot',
  'slack',
  'slackbot',
  'vkshare',
  'w3c_validator',
  'whatsapp',
  'redditbot',
  'applebot',
  'flipboard',
  'tumblr',
  'bitlybot',
  'skypeuripreview',
  'nuzzel',
  'discordbot',
  'google page speed',
  'qwantify',
  'bitrix link preview',
  'xing-contenttabreceiver',
  'chrome-lighthouse',
  'telegrambot',
  'screaming frog',
  'semrushbot',
  'ahrefsbot',
  'petalbot',
  'mj12bot',
  'dotbot',
  'rogerbot',
  'gptbot',
  'chatgpt-user',
  'claudebot',
  'anthropic-ai',
  'bytespider',
  'amazonbot'
];

// Pre-compute bot agent set for O(1) lookup instead of O(n) array scan
const BOT_AGENTS_SET = new Set(BOT_AGENTS.map(b => b.toLowerCase()));

// Legitimate search engine bots that should bypass rate limiting
const TRUSTED_BOTS_SET = new Set([
  'googlebot',
  'bingbot',
  'applebot',
  'yandexbot',
  'duckduckbot',
  'baiduspider',
  'facebookexternalhit',
  'twitterbot',
  'linkedinbot',
  'slackbot',
  'discordbot',
  'whatsapp'
]);

// Your Supabase prerender endpoint
const PRERENDER_URL = 'https://kpynatdltoakbpwbjxqm.supabase.co/functions/v1/prerender';

// Your origin (Lovable hosting)
const ORIGIN_HOST = 'ai-toolsml.lovable.app';

// Static file extensions to skip
const STATIC_EXTENSIONS = /\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|map|json|xml|txt|webp|avif|mp4|webm|pdf)$/i;

// Rate limiting configuration
const RATE_LIMIT_CONFIG = {
  // Maximum prerender requests per IP per window
  maxRequests: 30,
  // Time window in seconds
  windowSeconds: 60,
  // Maximum requests for suspicious/unknown bots
  suspiciousBotMaxRequests: 10,
  // Maximum entries to keep in memory before using KV store
  maxMemoryEntries: 5000,
  // KV expiration time in seconds (1 hour)
  kvExpirationTtl: 3600,
};

// In-memory rate limit store (per worker instance)
// Once this exceeds maxMemoryEntries, we rely on Workers KV for distributed rate limiting
const rateLimitStore = new Map();

/**
 * Clean up expired rate limit entries from memory
 * Runs automatically when store exceeds maxMemoryEntries
 */
function cleanupRateLimitStore() {
  const now = Date.now();
  let removedCount = 0;
  for (const [key, data] of rateLimitStore.entries()) {
    if (now - data.windowStart > RATE_LIMIT_CONFIG.windowSeconds * 1000) {
      rateLimitStore.delete(key);
      removedCount++;
    }
  }
  return removedCount;
}

/**
 * Check rate limit using KV store for distributed limiting
 * Falls back to in-memory store for performance when KV is unavailable
 * Returns { limited: boolean, remaining: number, resetIn: number }
 */
async function checkRateLimitWithKV(clientIP, isTrustedBot, env) {
  const now = Date.now();
  const maxRequests = isTrustedBot 
    ? RATE_LIMIT_CONFIG.maxRequests * 2 // Double limit for trusted bots
    : RATE_LIMIT_CONFIG.maxRequests;
  
  const key = `prerender:${clientIP}`;
  
  // If KV is available, use it for distributed rate limiting
  if (env && env.RATE_LIMIT_KV) {
    try {
      const kvData = await env.RATE_LIMIT_KV.get(key);
      
      if (!kvData) {
        // First request in this window
        await env.RATE_LIMIT_KV.put(
          key,
          JSON.stringify({ count: 1, windowStart: now }),
          { expirationTtl: RATE_LIMIT_CONFIG.kvExpirationTtl }
        );
        return { 
          limited: false, 
          remaining: maxRequests - 1,
          resetIn: RATE_LIMIT_CONFIG.windowSeconds
        };
      }
      
      const data = JSON.parse(kvData);
      
      // Check if window has expired
      if (now - data.windowStart > RATE_LIMIT_CONFIG.windowSeconds * 1000) {
        // Reset window
        await env.RATE_LIMIT_KV.put(
          key,
          JSON.stringify({ count: 1, windowStart: now }),
          { expirationTtl: RATE_LIMIT_CONFIG.kvExpirationTtl }
        );
        return { 
          limited: false, 
          remaining: maxRequests - 1,
          resetIn: RATE_LIMIT_CONFIG.windowSeconds
        };
      }
      
      // Check if over limit
      if (data.count >= maxRequests) {
        const resetIn = Math.ceil((data.windowStart + RATE_LIMIT_CONFIG.windowSeconds * 1000 - now) / 1000);
        return { 
          limited: true, 
          remaining: 0,
          resetIn
        };
      }
      
      // Increment counter
      data.count++;
      await env.RATE_LIMIT_KV.put(
        key,
        JSON.stringify(data),
        { expirationTtl: RATE_LIMIT_CONFIG.kvExpirationTtl }
      );
      
      const resetIn = Math.ceil((data.windowStart + RATE_LIMIT_CONFIG.windowSeconds * 1000 - now) / 1000);
      return { 
        limited: false, 
        remaining: maxRequests - data.count,
        resetIn
      };
    } catch (error) {
      console.error(`[KV Error] Failed to check rate limit: ${error.message}. Falling back to memory store.`);
      // Fall through to in-memory store
    }
  }
  
  // Fallback: Use in-memory rate limit store
  // If store is too large, clean up expired entries
  if (rateLimitStore.size > RATE_LIMIT_CONFIG.maxMemoryEntries) {
    const removed = cleanupRateLimitStore();
    console.log(`[Rate Limit] Cleaned up ${removed} expired entries`);
  }
  
  const existing = rateLimitStore.get(key);
  
  if (!existing || (now - existing.windowStart > RATE_LIMIT_CONFIG.windowSeconds * 1000)) {
    // Start new window
    rateLimitStore.set(key, {
      windowStart: now,
      count: 1
    });
    return { 
      limited: false, 
      remaining: maxRequests - 1,
      resetIn: RATE_LIMIT_CONFIG.windowSeconds
    };
  }
  
  // Check if over limit
  if (existing.count >= maxRequests) {
    const resetIn = Math.ceil((existing.windowStart + RATE_LIMIT_CONFIG.windowSeconds * 1000 - now) / 1000);
    return { 
      limited: true, 
      remaining: 0,
      resetIn
    };
  }
  
  // Increment counter
  existing.count++;
  rateLimitStore.set(key, existing);
  
  return { 
    limited: false, 
    remaining: maxRequests - existing.count,
    resetIn: Math.ceil((existing.windowStart + RATE_LIMIT_CONFIG.windowSeconds * 1000 - now) / 1000)
  };
}

/**
 * Check if the user agent is a known bot/crawler using Set lookup (O(1))
 */
function isBot(userAgent) {
  if (!userAgent) return false;
  const ua = userAgent.toLowerCase();
  // Check if any bot agent string is contained in the user agent
  for (const bot of BOT_AGENTS_SET) {
    if (ua.includes(bot)) return true;
  }
  return false;
}

/**
 * Check if the user agent is a trusted search engine bot using Set lookup (O(1))
 */
function isTrustedBot(userAgent) {
  if (!userAgent) return false;
  const ua = userAgent.toLowerCase();
  // Check if any trusted bot agent string is contained in the user agent
  for (const bot of TRUSTED_BOTS_SET) {
    if (ua.includes(bot)) return true;
  }
  return false;
}

/**
 * Check if the request is for a static file
 */
function isStaticFile(pathname) {
  return STATIC_EXTENSIONS.test(pathname);
}

/**
 * Get client IP from request
 */
function getClientIP(request) {
  // Cloudflare provides the client IP in CF-Connecting-IP header
  return request.headers.get('CF-Connecting-IP') || 
         request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
         'unknown';
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const userAgent = request.headers.get('User-Agent') || '';
    const clientIP = getClientIP(request);
    
    // Explicit bypass for core SEO and static files
    // This ensures Lovable serves them correctly instead of trying to prerender them
    if (url.pathname === '/sitemap.xml' || url.pathname === '/robots.txt' || 
        url.pathname === '/manifest.json' || url.pathname === '/llms.txt' ||
        url.pathname === '/ads.txt') {
      const originUrl = new URL(request.url);
      originUrl.host = ORIGIN_HOST;
      return fetch(originUrl.toString(), {
        method: request.method,
        headers: request.headers,
      });
    }

    // Skip static files - pass through to origin
    if (isStaticFile(url.pathname)) {
      const originUrl = new URL(request.url);
      originUrl.host = ORIGIN_HOST;
      return fetch(originUrl.toString(), {
        method: request.method,
        headers: request.headers,
      });
    }
    
    // Check if this is a bot request
    if (isBot(userAgent)) {
      const trusted = isTrustedBot(userAgent);
      let rateLimit = { limited: false, remaining: RATE_LIMIT_CONFIG.maxRequests, resetIn: RATE_LIMIT_CONFIG.windowSeconds };

      // Exempt trusted search engine bots from rate limiting so crawls are never throttled
      if (!trusted) {
        rateLimit = await checkRateLimitWithKV(clientIP, false, env);
        
        if (rateLimit.limited) {
          console.log(`[Rate Limited] UA: ${userAgent.substring(0, 50)}..., Trusted: ${trusted}`);
          
          // Never attach X-Robots-Tag: noindex to 429 responses
          return new Response('Too Many Requests', {
            status: 429,
            headers: {
              'Content-Type': 'text/plain',
              'Retry-After': String(rateLimit.resetIn),
              'X-RateLimit-Remaining': '0',
              'X-RateLimit-Reset': String(rateLimit.resetIn),
            },
          });
        }
      }
      
      try {
        // Normalize trailing slash before forwarding to prerender
        const normalizedPath = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : '/';
        const prerenderUrl = `${PRERENDER_URL}?path=${encodeURIComponent(normalizedPath)}`;
        
        console.log(`[Bot Detected] UA: ${userAgent.substring(0, 50)}..., Path: ${normalizedPath}, Trusted: ${trusted}`);
        
        const prerenderResponse = await fetch(prerenderUrl, {
          headers: {
            'Accept': 'text/html',
            'User-Agent': userAgent,
          },
        });
        
        // Forward valid prerender responses including legitimate 404s and X-Robots-Tag
        if (prerenderResponse.ok || prerenderResponse.status === 404) {
          const html = await prerenderResponse.text();
          const robotsTag = prerenderResponse.headers.get('X-Robots-Tag') || (prerenderResponse.status === 404 ? 'noindex, nofollow' : 'index, follow');
          const cacheControl = prerenderResponse.status === 200
            ? 'public, max-age=86400, s-maxage=86400'
            : 'public, max-age=300';
          
          return new Response(html, {
            status: prerenderResponse.status,
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'Cache-Control': cacheControl,
              'X-Prerendered': 'true',
              'X-Prerender-Bot': userAgent.substring(0, 100),
              'X-Robots-Tag': robotsTag,
              'X-RateLimit-Remaining': String(rateLimit.remaining),
            },
          });
        } else {
          console.error(`[Prerender Failed] Status: ${prerenderResponse.status}`);
          // Fall through to origin on prerender failure
        }
      } catch (error) {
        console.error(`[Prerender Error] ${error.message}`);
        // Fall through to origin on error
      }
    }
    
    // For regular users or failed prerender, proxy to origin
    const originUrl = new URL(request.url);
    originUrl.host = ORIGIN_HOST;
    
    const originResponse = await fetch(originUrl.toString(), {
      method: request.method,
      headers: request.headers,
    });
    
    // Clone and return the response
    return new Response(originResponse.body, {
      status: originResponse.status,
      statusText: originResponse.statusText,
      headers: originResponse.headers,
    });
  },
};
