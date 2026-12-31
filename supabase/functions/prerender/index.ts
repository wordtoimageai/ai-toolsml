import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

const Y = new Date().getFullYear();

// Synced with src/data/tools.ts (exact 35 tools across 13 categories)
// t[0]=name, t[1]=desc, t[2]=category, t[3]=rating, t[4]=company, t[5]=website
const T: Record<string, [string, string, string, string, string, string]> = {
  'chatgpt': ['ChatGPT', 'Advanced conversational AI that can help with writing, coding, analysis, and creative tasks. Used by 200M+ users weekly.', 'Writing', '4.8', 'OpenAI', 'https://chat.openai.com'],
  'claude': ['Claude', 'Advanced AI assistant by Anthropic with industry-leading 200K context window. Best for long documents, analysis, and safe AI.', 'Writing', '4.6', 'Anthropic', 'https://claude.ai'],
  'midjourney': ['Midjourney', 'Create stunning, photorealistic and artistic images from text descriptions. The gold standard for AI image generation quality.', 'Design', '4.7', 'Midjourney Inc.', 'https://midjourney.com'],
  'stable-diffusion': ['Stable Diffusion', 'Open-source AI image generator with incredible flexibility and customization options.', 'Design', '4.5', 'Stability AI', 'https://stability.ai'],
  'adobe-firefly': ['Adobe Firefly', 'Generative AI for creative assets integrated with Adobe Creative Cloud.', 'Design', '4.4', 'Adobe', 'https://firefly.adobe.com'],
  'figma': ['Figma', 'The #1 collaborative design platform used by 4M+ designers. Browser-based UI/UX design, prototyping, and dev handoff.', 'Design', '4.7', 'Figma', 'https://figma.com'],
  'github-copilot': ['GitHub Copilot', 'AI-powered code completion and chat that helps developers write better code 55% faster. Used by 1.8M+ developers.', 'Coding', '4.6', 'GitHub/Microsoft', 'https://github.com/features/copilot'],
  'codesignal': ['CodeSignal', 'AI-powered technical assessment and developer skill evaluation platform.', 'Coding', '4.2', 'CodeSignal', 'https://codesignal.com'],
  'codium-ai': ['CodiumAI', 'AI-powered code integrity and test generation for developers.', 'Coding', '4.1', 'CodiumAI', 'https://codium.ai'],
  'replit-ghostwriter': ['Replit Ghostwriter', 'AI coding assistant integrated with cloud-based development environment.', 'Coding', '4.3', 'Replit', 'https://replit.com'],
  'deepseek': ['DeepSeek', 'Open-weight AI model for developers building custom AI applications.', 'Coding', '4.5', 'DeepSeek', 'https://deepseek.com'],
  'jasper-ai': ['Jasper AI', 'AI-powered marketing copywriting platform trusted by 100,000+ brands. Create blog posts, ads, and social copy 10x faster.', 'Marketing', '4.5', 'Jasper AI', 'https://jasper.ai'],
  'hubspot-email-writer': ['HubSpot Email Writer', 'AI-powered email copywriting integrated with CRM and marketing automation.', 'Marketing', '4.3', 'HubSpot', 'https://hubspot.com'],
  'albert-ai': ['Albert.ai', 'Self-optimizing digital advertising platform that autonomously manages ad campaigns.', 'Marketing', '4.6', 'Albert Technologies', 'https://albert.ai'],
  'notion-ai': ['Notion AI', 'AI-powered workspace for notes, docs, and project management. Used by 30M+ users at startups and enterprises.', 'Productivity', '4.6', 'Notion Labs', 'https://notion.so'],
  'otter-ai': ['Otter.ai', 'AI-powered meeting transcription and note-taking with real-time collaboration features.', 'Productivity', '4.5', 'Otter.ai', 'https://otter.ai'],
  'reclaim-ai': ['Reclaim AI', 'Automated scheduling and calendar management that protects your time for deep work.', 'Productivity', '4.4', 'Reclaim.ai', 'https://reclaim.ai'],
  'clickup-ai': ['ClickUp', 'All-in-one project management platform with AI-powered task automation and insights.', 'Productivity', '4.3', 'ClickUp', 'https://clickup.com'],
  'loom': ['Loom', 'AI-enhanced screen recording and video messaging for async communication.', 'Productivity', '4.6', 'Loom', 'https://loom.com'],
  'fireflies-ai': ['Fireflies.ai', 'AI meeting assistant for transcription, analysis, and conversation intelligence.', 'Productivity', '4.3', 'Fireflies.ai', 'https://fireflies.ai'],
  'synthesia': ['Synthesia', 'Create professional AI avatar videos in 140+ languages without cameras or studios.', 'Video', '4.5', 'Synthesia', 'https://synthesia.io'],
  'runway-ml': ['Runway ML', 'Leading AI video generation and editing platform. Create and edit professional videos with Gen-3 Alpha text-to-video.', 'Video', '4.6', 'Runway AI', 'https://runwayml.com'],
  'descript': ['Descript', 'Edit video and audio by editing text — the simplest way to create podcasts, videos, and social clips.', 'Video', '4.7', 'Descript', 'https://descript.com'],
  'elevenlabs': ['ElevenLabs', 'Industry-leading AI voice generation and cloning with 300+ ultra-realistic voices in 32 languages.', 'Audio', '4.8', 'ElevenLabs', 'https://elevenlabs.io'],
  'mubert': ['Mubert', 'Generate royalty-free music and soundtracks using AI for any project or mood.', 'Audio', '4.3', 'Mubert', 'https://mubert.com'],
  'perplexity': ['Perplexity', 'AI-powered research assistant that provides accurate answers with source citations.', 'Research', '4.6', 'Perplexity AI', 'https://perplexity.ai'],
  'arc-search': ['Arc Search', 'Mobile-focused AI search engine with intelligent browsing features.', 'Research', '4.5', 'The Browser Company', 'https://arc.net'],
  'google-trends': ['Google Trends', 'Analyze real-time search data trends and market insights.', 'Data', '4.4', 'Google', 'https://trends.google.com'],
  'semrush-market-explorer': ['Semrush Market Explorer', 'Comprehensive market research and competitor analysis platform.', 'Data', '4.5', 'Semrush', 'https://semrush.com'],
  'zapier': ['Zapier', 'Connect and automate workflows between 7000+ apps without coding.', 'Automation', '4.5', 'Zapier', 'https://zapier.com'],
  'wix-adi': ['Wix ADI', 'AI-powered website builder that creates custom sites based on your needs.', 'Automation', '4.2', 'Wix.com', 'https://wix.com'],
  'sprout-social': ['Sprout Social', 'AI-powered social media management with sentiment analysis and optimization.', 'Social', '4.4', 'Sprout Social', 'https://sproutsocial.com'],
  'reply-io': ['Reply.io', 'AI-powered sales outreach automation with personalized email sequences.', 'Sales', '4.2', 'Reply', 'https://reply.io'],
  'marketmuse': ['MarketMuse', 'AI-powered content strategy and SEO optimization platform.', 'SEO', '4.3', 'MarketMuse', 'https://marketmuse.com'],
  'surfer-seo': ['Surfer SEO', 'Data-driven content optimization with real-time SEO scoring.', 'SEO', '4.6', 'Surfer', 'https://surferseo.com'],
};

const CATS = ['writing', 'design', 'coding', 'marketing', 'productivity', 'audio', 'video', 'research', 'data', 'automation', 'sales', 'social', 'seo'];

const BLOG_POSTS: Record<string, [string, string]> = {
  'future-ai-tools-2025': ['Future of AI Tools in 2025: Trends and Predictions', 'Explore the key AI tool trends shaping workflows, productivity, and creative work.'],
  'choose-ai-writing-tool': ['How to Choose the Best AI Writing Tool for Your Needs', 'Compare AI writing assistants by quality, features, pricing, and workflow fit.'],
  'ai-design-tools-2025': ['Top AI Design Tools Compared: Complete Guide', 'A practical guide comparing leading AI image generation and design platforms.'],
};

const PM: Record<string, [string, string, string]> = {
  '/': [`ToolsML - Discover Curated AI Tools ${Y} | Free & Paid Options`, 'Find the right AI tool from our curated directory across 13 categories. Compare features, pricing, and reviews.', 'Find the Perfect AI Tool for Every Task'],
  '/browse': ['Browse Curated AI Tools by Category | ToolsML', 'Explore our complete directory of curated AI tools. Filter by category, pricing, features, and ratings.', 'Browse All AI Tools'],
  '/about': ['About ToolsML - AI Tool Discovery Platform', 'ToolsML helps professionals discover and compare curated AI tools.', 'About ToolsML'],
  '/blog': [`AI Tools Blog - Reviews & Insights ${Y} | ToolsML`, 'AI tool reviews, comparison guides, and practical tutorials.', 'AI Tools Blog'],
  '/contact': ['Contact ToolsML - Get Help & Partner With Us', 'Contact our team for support, partnerships, or tool submissions.', 'Contact Us'],
  '/submit': ['Submit Your AI Tool - Get Listed on ToolsML', 'List your AI tool on ToolsML and reach professionals discovering AI solutions.', 'Submit Your AI Tool'],
  '/privacy': ['Privacy Policy - ToolsML', 'Learn how ToolsML protects your data and respects user privacy.', 'Privacy Policy'],
  '/terms': ['Terms of Service - ToolsML', 'ToolsML terms of service and user agreement.', 'Terms of Service'],
  '/advertise': ['Advertise on ToolsML - Reach AI Tool Buyers', 'Reach professionals actively searching for AI solutions.', 'Advertise with ToolsML'],
  '/tutorials': ['AI Tools Tutorials - Step-by-Step Guides | ToolsML', 'Free tutorials on using AI tools effectively.', 'AI Tools Tutorials'],
  '/changelog': [`Changelog - ToolsML Updates ${Y}`, 'See what is new on ToolsML. New features and tool additions.', 'Changelog'],
  '/api-docs': ['ToolsML API Documentation', 'Access ToolsML data via API documentation.', 'API Documentation'],
  '/site-map': ['Site Map - ToolsML', 'Browse all pages and categories on ToolsML.', 'Site Map'],
  '/other-ai-tools': [`Other AI Tools ${Y} — Hidden Gems Beyond ChatGPT & Midjourney`, 'Discover lesser-known AI tools for automation, data analysis, sales, social media, SEO, audio, and research.', `Other AI Tools You Should Know in ${Y}`],
};

const NOINDEX_EXACT = new Set([
  '/auth',
  '/favorites',
  '/unsubscribe',
  '/compare',
  '/comparison',
  '/privacy-dashboard',
  '/vendor-dashboard',
]);

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const tagLabel = (t: string) => t.split('-').map(cap).join(' ');

function normalizePath(rawPath: string): string {
  const safePath = rawPath.replace(/[^a-zA-Z0-9/_-]/g, '');
  const withSlash = safePath.startsWith('/') ? safePath : `/${safePath}`;
  if (withSlash.length > 1 && withSlash.endsWith('/')) {
    return withSlash.replace(/\/+$/, '');
  }
  return withSlash;
}

interface PageMeta {
  title: string;
  description: string;
  h1: string;
  canonical: string;
  status: number;
  robots: string;
  ogType: string;
}

function getMeta(path: string): PageMeta {
  if (NOINDEX_EXACT.has(path) || path.startsWith('/admin')) {
    const label = path === '/' ? 'ToolsML' : cap(path.replace(/^\//, '').replace(/-/g, ' '));
    return {
      title: `${label} | ToolsML`,
      description: 'ToolsML account and utility page.',
      h1: label,
      canonical: `https://toolsml.com${path}`,
      status: 200,
      robots: 'noindex, nofollow',
      ogType: 'website',
    };
  }

  const p = PM[path];
  if (p) {
    return {
      title: p[0],
      description: p[1],
      h1: p[2],
      canonical: `https://toolsml.com${path === '/' ? '/' : path}`,
      status: 200,
      robots: 'index, follow',
      ogType: 'website',
    };
  }

  const tm = path.match(/^\/tool\/([a-z0-9-]+)$/);
  if (tm) {
    const t = T[tm[1]];
    if (t) {
      return {
        title: `${t[0]} Review ${Y} - Pricing, Features & Alternatives (${t[3]}★)`,
        description: `${t[0]} by ${t[4]}: ${t[1]} Rating: ${t[3]}/5.`,
        h1: `${t[0]} - AI ${t[2]} Tool Review`,
        canonical: `https://toolsml.com/tool/${tm[1]}`,
        status: 200,
        robots: 'index, follow',
        ogType: 'article',
      };
    }
    return {
      title: 'Tool Not Found | ToolsML',
      description: 'The requested AI tool could not be found in our directory.',
      h1: 'Tool Not Found',
      canonical: `https://toolsml.com${path}`,
      status: 404,
      robots: 'noindex, nofollow',
      ogType: 'website',
    };
  }

  const cm = path.match(/^\/category\/([a-z0-9-]+)$/);
  if (cm) {
    if (CATS.includes(cm[1])) {
      const cn = cap(cm[1]);
      return {
        title: `Best ${cn} AI Tools ${Y} - Free & Paid | ToolsML`,
        description: `Top ${cn.toLowerCase()} AI tools with ratings and reviews. Compare features and pricing.`,
        h1: `Best AI ${cn} Tools ${Y}`,
        canonical: `https://toolsml.com/category/${cm[1]}`,
        status: 200,
        robots: 'index, follow',
        ogType: 'website',
      };
    }
    return {
      title: 'Category Not Found | ToolsML',
      description: 'The requested category could not be found.',
      h1: 'Category Not Found',
      canonical: `https://toolsml.com${path}`,
      status: 404,
      robots: 'noindex, nofollow',
      ogType: 'website',
    };
  }

  const bm = path.match(/^\/blog\/([a-z0-9-]+)$/);
  if (bm) {
    const post = BLOG_POSTS[bm[1]];
    if (post) {
      return {
        title: `${post[0]} | ToolsML Blog`,
        description: post[1],
        h1: post[0],
        canonical: `https://toolsml.com/blog/${bm[1]}`,
        status: 200,
        robots: 'index, follow',
        ogType: 'article',
      };
    }
    return {
      title: 'Article Not Found | ToolsML',
      description: 'The requested blog post could not be found.',
      h1: 'Article Not Found',
      canonical: `https://toolsml.com${path}`,
      status: 404,
      robots: 'noindex, nofollow',
      ogType: 'website',
    };
  }

  const tg = path.match(/^\/tag\/([a-z0-9-]+)$/);
  if (tg) {
    const tn = tagLabel(tg[1]);
    return {
      title: `${tn} AI Tools ${Y} | ToolsML`,
      description: `Browse ${tn.toLowerCase()} AI tools. Compare features, pricing, and ratings.`,
      h1: `${tn} AI Tools`,
      canonical: `https://toolsml.com/tag/${tg[1]}`,
      status: 200,
      robots: 'noindex, follow',
      ogType: 'website',
    };
  }

  return {
    title: 'Page Not Found | ToolsML',
    description: 'The requested page could not be found on ToolsML.',
    h1: 'Page Not Found',
    canonical: `https://toolsml.com${path}`,
    status: 404,
    robots: 'noindex, nofollow',
    ogType: 'website',
  };
}

function buildHtml(path: string, m: PageMeta): string {
  const tm = path.match(/^\/tool\/([a-z0-9-]+)$/);
  let body = `<h1>${esc(m.h1)}</h1><p>${esc(m.description)}</p>`;
  const ldScripts: string[] = [];

  const webPageLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: m.title,
    description: m.description,
    url: m.canonical,
    isPartOf: { '@type': 'WebSite', name: 'ToolsML', url: 'https://toolsml.com/' },
  };
  ldScripts.push(`<script type="application/ld+json">${JSON.stringify(webPageLd)}</script>`);

  if (tm && T[tm[1]]) {
    const t = T[tm[1]];
    const rel = Object.entries(T)
      .filter(([i, v]) => v[2] === t[2] && i !== tm[1])
      .slice(0, 5)
      .map(([i, v]) => `<a href="/tool/${esc(i)}">${esc(v[0])}</a>`)
      .join(' | ');
    body = `<article><h1>${esc(t[0])}</h1><p>${esc(t[1])}</p><p>Category: <a href="/category/${esc(t[2].toLowerCase())}">${esc(t[2])}</a> | Rating: ${esc(t[3])}/5 | By ${esc(t[4])}</p><a href="${esc(t[5])}" rel="noopener noreferrer" target="_blank">Visit ${esc(t[0])}</a>${rel ? `<nav><h2>Related Tools</h2><p>${rel}</p></nav>` : ''}</article>`;

    const appLd = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: t[0],
      description: t[1],
      applicationCategory: t[2],
      url: t[5],
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: t[3],
        bestRating: '5',
        worstRating: '1',
      },
    };
    const bcLd = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://toolsml.com/' },
        { '@type': 'ListItem', position: 2, name: `${t[2]} Tools`, item: `https://toolsml.com/category/${t[2].toLowerCase()}` },
        { '@type': 'ListItem', position: 3, name: t[0], item: m.canonical },
      ],
    };
    ldScripts.push(`<script type="application/ld+json">${JSON.stringify(appLd)}</script>`);
    ldScripts.push(`<script type="application/ld+json">${JSON.stringify(bcLd)}</script>`);
  }

  const catLinks = CATS.map(c => `<a href="/category/${c}">${cap(c)}</a>`).join(' | ');
  const toolLinks = Object.entries(T).map(([id, t]) => `<a href="/tool/${esc(id)}">${esc(t[0])}</a>`).join(' | ');
  const canonical = esc(m.canonical);
  const ogImage = 'https://toolsml.com/og-image.jpg';
  const isNoindex = m.robots.includes('noindex');

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(m.title)}</title><meta name="description" content="${esc(m.description)}">${!isNoindex ? `<link rel="canonical" href="${canonical}">` : ''}<meta name="robots" content="${esc(m.robots)}"><meta property="og:type" content="${esc(m.ogType)}"><meta property="og:title" content="${esc(m.title)}"><meta property="og:description" content="${esc(m.description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${ogImage}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(m.title)}"><meta name="twitter:description" content="${esc(m.description)}"><meta name="twitter:image" content="${ogImage}">${ldScripts.join('')}</head><body><header><a href="/">ToolsML</a></header><main>${body}</main><footer><nav><p>${catLinks}</p><p>${toolLinks}</p></nav><p>&copy; ${Y} ToolsML</p></footer></body></html>`;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  try {
    const url = new URL(req.url);
    const rawPath = url.searchParams.get('path') || '/';
    const np = normalizePath(rawPath);
    const meta = getMeta(np);
    const fmt = url.searchParams.get('format');
    if (fmt === 'json') {
      return new Response(JSON.stringify(meta), {
        status: meta.status,
        headers: { ...cors, 'Content-Type': 'application/json', 'X-Robots-Tag': meta.robots },
      });
    }
    return new Response(buildHtml(np, meta), {
      status: meta.status,
      headers: {
        ...cors,
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': meta.status === 200 ? 'public, max-age=86400' : 'public, max-age=300',
        'X-Prerendered': 'true',
        'X-Robots-Tag': meta.robots,
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'fail' }), {
      status: 500,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  }
});
