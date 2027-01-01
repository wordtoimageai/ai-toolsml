import type { VercelRequest, VercelResponse } from '@vercel/node';

const Y = new Date().getFullYear();

// Bot user agents to detect crawlers
const BOT_USER_AGENTS = [
  'googlebot', 'bingbot', 'slurp', 'duckduckbot', 'baiduspider',
  'yandexbot', 'facebookexternalhit', 'twitterbot', 'linkedinbot',
  'discordbot', 'telegrambot', 'whatsapp', 'slackbot', 'applebot',
  'pinterest', 'redditbot', 'semrushbot', 'ahrefsbot', 'mj12bot',
  'petalbot', 'screaming frog', 'dotbot', 'rogerbot'
];

// Synced with src/data/tools.ts (exact 35 tools across 13 categories)
const toolsMetadata: Record<string, { title: string; description: string; category: string; rating: string; company: string; website: string }> = {
  // Writing
  'chatgpt': { title: 'ChatGPT', description: 'Advanced conversational AI that can help with writing, coding, analysis, and creative tasks. Used by 200M+ users weekly.', category: 'Writing', rating: '4.8', company: 'OpenAI', website: 'https://chat.openai.com' },
  'claude': { title: 'Claude', description: 'Advanced AI assistant by Anthropic with industry-leading 200K context window. Best for long documents, analysis, and safe AI.', category: 'Writing', rating: '4.6', company: 'Anthropic', website: 'https://claude.ai' },

  // Design
  'midjourney': { title: 'Midjourney', description: 'Create stunning, photorealistic and artistic images from text descriptions. The gold standard for AI image generation quality.', category: 'Design', rating: '4.7', company: 'Midjourney Inc.', website: 'https://midjourney.com' },
  'stable-diffusion': { title: 'Stable Diffusion', description: 'Open-source AI image generator with incredible flexibility and customization options.', category: 'Design', rating: '4.5', company: 'Stability AI', website: 'https://stability.ai' },
  'adobe-firefly': { title: 'Adobe Firefly', description: 'Generative AI for creative assets integrated with Adobe Creative Cloud.', category: 'Design', rating: '4.4', company: 'Adobe', website: 'https://firefly.adobe.com' },
  'figma': { title: 'Figma', description: 'The #1 collaborative design platform used by 4M+ designers. Browser-based UI/UX design, prototyping, and dev handoff.', category: 'Design', rating: '4.7', company: 'Figma', website: 'https://figma.com' },

  // Coding
  'github-copilot': { title: 'GitHub Copilot', description: 'AI-powered code completion and chat that helps developers write better code 55% faster. Used by 1.8M+ developers.', category: 'Coding', rating: '4.6', company: 'GitHub/Microsoft', website: 'https://github.com/features/copilot' },
  'replit-ghostwriter': { title: 'Replit Ghostwriter', description: 'AI coding assistant integrated with cloud-based development environment.', category: 'Coding', rating: '4.3', company: 'Replit', website: 'https://replit.com' },
  'deepseek': { title: 'DeepSeek', description: 'Open-weight AI model for developers building custom AI applications.', category: 'Coding', rating: '4.5', company: 'DeepSeek', website: 'https://deepseek.com' },
  'codesignal': { title: 'CodeSignal', description: 'AI-powered technical assessment and developer skill evaluation platform.', category: 'Coding', rating: '4.2', company: 'CodeSignal', website: 'https://codesignal.com' },
  'codium-ai': { title: 'CodiumAI', description: 'AI-powered code integrity and test generation for developers.', category: 'Coding', rating: '4.1', company: 'CodiumAI', website: 'https://codium.ai' },

  // Productivity
  'notion-ai': { title: 'Notion AI', description: 'AI-powered workspace for notes, docs, and project management. Used by 30M+ users at startups and enterprises.', category: 'Productivity', rating: '4.6', company: 'Notion Labs', website: 'https://notion.so' },
  'otter-ai': { title: 'Otter.ai', description: 'AI-powered meeting transcription and note-taking with real-time collaboration features.', category: 'Productivity', rating: '4.5', company: 'Otter.ai', website: 'https://otter.ai' },
  'reclaim-ai': { title: 'Reclaim AI', description: 'Automated scheduling and calendar management that protects your time for deep work.', category: 'Productivity', rating: '4.4', company: 'Reclaim.ai', website: 'https://reclaim.ai' },
  'clickup-ai': { title: 'ClickUp', description: 'All-in-one project management platform with AI-powered task automation and insights.', category: 'Productivity', rating: '4.3', company: 'ClickUp', website: 'https://clickup.com' },
  'loom': { title: 'Loom', description: 'AI-enhanced screen recording and video messaging for async communication.', category: 'Productivity', rating: '4.6', company: 'Loom', website: 'https://loom.com' },
  'fireflies-ai': { title: 'Fireflies.ai', description: 'AI meeting assistant for transcription, analysis, and conversation intelligence.', category: 'Productivity', rating: '4.3', company: 'Fireflies.ai', website: 'https://fireflies.ai' },

  // Video
  'synthesia': { title: 'Synthesia', description: 'Create professional AI avatar videos in 140+ languages without cameras or studios.', category: 'Video', rating: '4.5', company: 'Synthesia', website: 'https://synthesia.io' },
  'runway-ml': { title: 'Runway ML', description: 'Leading AI video generation and editing platform. Create and edit professional videos with Gen-3 Alpha text-to-video.', category: 'Video', rating: '4.6', company: 'Runway AI', website: 'https://runwayml.com' },
  'descript': { title: 'Descript', description: 'Edit video and audio by editing text — the simplest way to create podcasts, videos, and social clips.', category: 'Video', rating: '4.7', company: 'Descript', website: 'https://descript.com' },

  // Audio
  'elevenlabs': { title: 'ElevenLabs', description: 'Industry-leading AI voice generation and cloning with 300+ ultra-realistic voices in 32 languages.', category: 'Audio', rating: '4.8', company: 'ElevenLabs', website: 'https://elevenlabs.io' },
  'mubert': { title: 'Mubert', description: 'Generate royalty-free music and soundtracks using AI for any project or mood.', category: 'Audio', rating: '4.3', company: 'Mubert', website: 'https://mubert.com' },

  // Research
  'perplexity': { title: 'Perplexity', description: 'AI-powered research assistant that provides accurate answers with source citations.', category: 'Research', rating: '4.6', company: 'Perplexity AI', website: 'https://perplexity.ai' },
  'arc-search': { title: 'Arc Search', description: 'Mobile-focused AI search engine with intelligent browsing features.', category: 'Research', rating: '4.5', company: 'The Browser Company', website: 'https://arc.net' },

  // Data
  'google-trends': { title: 'Google Trends', description: 'Analyze real-time search data trends and market insights.', category: 'Data', rating: '4.4', company: 'Google', website: 'https://trends.google.com' },
  'semrush-market-explorer': { title: 'Semrush Market Explorer', description: 'Comprehensive market research and competitor analysis platform.', category: 'Data', rating: '4.5', company: 'Semrush', website: 'https://semrush.com' },

  // Marketing
  'jasper-ai': { title: 'Jasper AI', description: 'AI-powered marketing copywriting platform trusted by 100,000+ brands. Create blog posts, ads, and social copy 10x faster.', category: 'Marketing', rating: '4.5', company: 'Jasper AI', website: 'https://jasper.ai' },
  'hubspot-email-writer': { title: 'HubSpot Email Writer', description: 'AI-powered email copywriting integrated with CRM and marketing automation.', category: 'Marketing', rating: '4.3', company: 'HubSpot', website: 'https://hubspot.com' },
  'albert-ai': { title: 'Albert.ai', description: 'Self-optimizing digital advertising platform that autonomously manages ad campaigns.', category: 'Marketing', rating: '4.6', company: 'Albert Technologies', website: 'https://albert.ai' },

  // Social
  'sprout-social': { title: 'Sprout Social', description: 'AI-powered social media management with sentiment analysis and optimization.', category: 'Social', rating: '4.4', company: 'Sprout Social', website: 'https://sproutsocial.com' },

  // Sales
  'reply-io': { title: 'Reply.io', description: 'AI-powered sales outreach automation with personalized email sequences.', category: 'Sales', rating: '4.2', company: 'Reply', website: 'https://reply.io' },

  // SEO
  'surfer-seo': { title: 'Surfer SEO', description: 'Data-driven content optimization with real-time SEO scoring.', category: 'SEO', rating: '4.6', company: 'Surfer', website: 'https://surferseo.com' },
  'marketmuse': { title: 'MarketMuse', description: 'AI-powered content strategy and SEO optimization platform.', category: 'SEO', rating: '4.3', company: 'MarketMuse', website: 'https://marketmuse.com' },

  // Automation
  'zapier': { title: 'Zapier', description: 'Connect and automate workflows between 7000+ apps without coding.', category: 'Automation', rating: '4.5', company: 'Zapier', website: 'https://zapier.com' },
  'wix-adi': { title: 'Wix ADI', description: 'AI-powered website builder that creates custom sites based on your needs.', category: 'Automation', rating: '4.2', company: 'Wix.com', website: 'https://wix.com' },
};

const blogPosts: Record<string, { title: string; description: string }> = {
  'future-ai-tools-2025': {
    title: 'Future of AI Tools in 2025: Trends and Predictions',
    description: 'Explore the key AI tool trends shaping workflows, productivity, and creative work.',
  },
  'choose-ai-writing-tool': {
    title: 'How to Choose the Best AI Writing Tool for Your Needs',
    description: 'Compare AI writing assistants by quality, features, pricing, and workflow fit.',
  },
  'ai-design-tools-2025': {
    title: 'Top AI Design Tools Compared: Complete Guide',
    description: 'A practical guide comparing leading AI image generation and design platforms.',
  },
};

const pageMetadata: Record<string, { title: string; description: string; h1: string }> = {
  '/': {
    title: `ToolsML - Discover Curated AI Tools ${Y}`,
    description: 'Find the right AI tool from our curated directory across 13 categories. Compare features, pricing, and reviews.',
    h1: 'Find the Perfect AI Tool for Every Task',
  },
  '/browse': {
    title: 'Browse Curated AI Tools by Category | ToolsML',
    description: 'Explore our complete directory of curated AI tools. Filter by category, pricing, and features with detailed reviews.',
    h1: 'Browse All AI Tools',
  },
  '/about': {
    title: 'About ToolsML - AI Tool Discovery Platform',
    description: 'Learn about ToolsML, the platform for discovering and comparing curated AI tools.',
    h1: 'About ToolsML',
  },
  '/blog': {
    title: `AI Tools Blog - Latest Insights & Reviews ${Y} | ToolsML`,
    description: 'Stay updated with the latest AI tools, trends, and expert reviews.',
    h1: 'AI Tools Blog',
  },
  '/other-ai-tools': {
    title: `Other AI Tools ${Y} — Hidden Gems Beyond ChatGPT & Midjourney | ToolsML`,
    description: 'Discover lesser-known AI tools for automation, data analysis, sales, social media, SEO, audio, and research.',
    h1: `Other AI Tools You Should Know in ${Y}`,
  },
  '/contact': {
    title: 'Contact ToolsML - Get in Touch',
    description: 'Have questions? Contact ToolsML team for support, partnerships, or tool submissions.',
    h1: 'Contact Us',
  },
  '/submit': {
    title: 'Submit Your AI Tool - Get Listed on ToolsML',
    description: 'Submit your AI tool to ToolsML directory.',
    h1: 'Submit Your AI Tool',
  },
  '/privacy': {
    title: 'Privacy Policy - ToolsML',
    description: 'Learn how ToolsML protects your privacy and handles personal information.',
    h1: 'Privacy Policy',
  },
  '/terms': {
    title: 'Terms of Service - ToolsML',
    description: 'Read ToolsML terms of service and user agreement.',
    h1: 'Terms of Service',
  },
  '/advertise': {
    title: 'Advertise on ToolsML - Reach AI Tool Buyers',
    description: 'Advertise your AI tool on ToolsML and reach engaged users searching for AI solutions.',
    h1: 'Advertise with ToolsML',
  },
  '/tutorials': {
    title: 'AI Tools Tutorials - Learn How to Use AI | ToolsML',
    description: 'Step-by-step tutorials on how to use AI tools effectively.',
    h1: 'AI Tools Tutorials',
  },
  '/changelog': {
    title: `Changelog - ToolsML Updates ${Y}`,
    description: 'Stay updated with the latest ToolsML features and improvements.',
    h1: 'Changelog',
  },
  '/api-docs': {
    title: 'API Documentation | ToolsML',
    description: 'Integrate ToolsML data into your applications with our API.',
    h1: 'API Documentation',
  },
  '/site-map': {
    title: 'Site Map | ToolsML',
    description: 'Navigate all pages and tools on ToolsML with our complete site map.',
    h1: 'Site Map',
  },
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

const categories = ['writing', 'design', 'coding', 'marketing', 'productivity', 'audio', 'video', 'research', 'data', 'automation', 'sales', 'social', 'seo'];
const categoryDescriptions: Record<string, string> = {
  'writing': 'Discover AI writing tools for content creation, copywriting, and editing. Compare ChatGPT and Claude.',
  'design': 'Find AI design tools for image generation, graphic design, and prototyping. Compare Midjourney, Stable Diffusion, Adobe Firefly, and Figma.',
  'coding': 'Explore AI coding assistants and development tools including GitHub Copilot, Replit Ghostwriter, DeepSeek, CodeSignal, and CodiumAI.',
  'marketing': 'Discover AI marketing tools for copywriting, email, and advertising including Jasper AI, HubSpot Email Writer, and Albert.ai.',
  'productivity': 'Find AI productivity tools for notes, meetings, and scheduling including Notion AI, Otter.ai, Reclaim AI, ClickUp, Loom, and Fireflies.ai.',
  'audio': 'Explore AI audio tools for voice generation and music creation including ElevenLabs and Mubert.',
  'video': 'Discover AI video tools for avatars, generation, and editing including Synthesia, Runway ML, and Descript.',
  'research': 'Find AI research tools for cited search and discovery including Perplexity and Arc Search.',
  'data': 'Explore AI data tools for market research and search trends including Google Trends and Semrush Market Explorer.',
  'automation': 'Discover AI automation tools for workflows and website building including Zapier and Wix ADI.',
  'sales': 'Find AI sales outreach tools including Reply.io.',
  'social': 'Explore AI social media management tools including Sprout Social.',
  'seo': 'Discover AI SEO optimization tools including Surfer SEO and MarketMuse.',
};

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function isBot(userAgent: string | undefined): boolean {
  if (!userAgent) return false;
  const ua = userAgent.toLowerCase();
  return BOT_USER_AGENTS.some(bot => ua.includes(bot));
}

function normalizePath(rawPath: string): string {
  const sanitized = rawPath.replace(/[^a-zA-Z0-9/_-]/g, '');
  const withSlash = sanitized.startsWith('/') ? sanitized : `/${sanitized}`;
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

function getMetadata(path: string): PageMeta {
  if (NOINDEX_EXACT.has(path) || path.startsWith('/admin')) {
    const label = path.replace(/^\//, '').replace(/-/g, ' ');
    const title = label.charAt(0).toUpperCase() + label.slice(1);
    return {
      title: `${title} | ToolsML`,
      description: 'ToolsML account and utility page.',
      h1: title,
      canonical: `https://toolsml.com${path}`,
      status: 200,
      robots: 'noindex, nofollow',
      ogType: 'website',
    };
  }

  if (pageMetadata[path]) {
    return {
      ...pageMetadata[path],
      canonical: `https://toolsml.com${path === '/' ? '/' : path}`,
      status: 200,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'website',
    };
  }

  const toolMatch = path.match(/^\/tool\/([a-z0-9-]+)$/);
  if (toolMatch) {
    const toolId = toolMatch[1];
    const tool = toolsMetadata[toolId];
    if (tool) {
      return {
        title: `${tool.title} Review ${Y} - Features, Pricing & Alternatives | ToolsML`,
        description: `${tool.title} by ${tool.company}: ${tool.description} Rating: ${tool.rating}/5.`,
        h1: `${tool.title} - AI ${tool.category} Tool Review`,
        canonical: `https://toolsml.com/tool/${toolId}`,
        status: 200,
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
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

  const categoryMatch = path.match(/^\/category\/([a-z0-9-]+)$/);
  if (categoryMatch) {
    const cat = categoryMatch[1];
    if (categories.includes(cat)) {
      const catName = cat.charAt(0).toUpperCase() + cat.slice(1);
      return {
        title: `Best ${catName} AI Tools ${Y} - Top Rated & Compared | ToolsML`,
        description: categoryDescriptions[cat] || `Discover the best ${catName.toLowerCase()} AI tools with ratings, reviews, and comparisons.`,
        h1: `Best AI ${catName} Tools ${Y}`,
        canonical: `https://toolsml.com/category/${cat}`,
        status: 200,
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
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

  const blogMatch = path.match(/^\/blog\/([a-z0-9-]+)$/);
  if (blogMatch) {
    const post = blogPosts[blogMatch[1]];
    if (post) {
      return {
        title: `${post.title} | ToolsML Blog`,
        description: post.description,
        h1: post.title,
        canonical: `https://toolsml.com/blog/${blogMatch[1]}`,
        status: 200,
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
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

  const tagMatch = path.match(/^\/tag\/([a-z0-9-]+)$/);
  if (tagMatch) {
    const tag = tagMatch[1];
    const tagName = tag.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    return {
      title: `${tagName} AI Tools - Browse & Compare ${Y} | ToolsML`,
      description: `Browse ${tagName.toLowerCase()} AI tools. Compare features, pricing, and user reviews.`,
      h1: `${tagName} AI Tools`,
      canonical: `https://toolsml.com/tag/${tag}`,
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

function generateToolContent(toolId: string): string {
  const tool = toolsMetadata[toolId];
  if (!tool) return '';

  const relatedTools = Object.entries(toolsMetadata)
    .filter(([id, t]) => t.category === tool.category && id !== toolId)
    .slice(0, 5)
    .map(([id, t]) => `<a href="/tool/${escapeHtml(id)}">${escapeHtml(t.title)}</a>`)
    .join(' | ');

  return `
    <article itemscope itemtype="https://schema.org/SoftwareApplication">
      <h1 itemprop="name">${escapeHtml(tool.title)}</h1>
      <p itemprop="description">${escapeHtml(tool.description)}</p>
      <div class="tool-meta">
        <span itemprop="applicationCategory">Category: <a href="/category/${escapeHtml(tool.category.toLowerCase())}">${escapeHtml(tool.category)}</a></span>
        <span>Company: <span itemprop="author">${escapeHtml(tool.company)}</span></span>
        <div itemprop="aggregateRating" itemscope itemtype="https://schema.org/AggregateRating">
          Rating: <span itemprop="ratingValue">${escapeHtml(tool.rating)}</span>/5
        </div>
      </div>
      <div class="tool-actions">
        <a href="${escapeHtml(tool.website)}" rel="noopener noreferrer" target="_blank" itemprop="url">Visit ${escapeHtml(tool.title)} Official Website</a>
      </div>
      ${relatedTools ? `<nav aria-label="Related Tools"><h2>Related ${escapeHtml(tool.category)} Tools</h2><p>${relatedTools}</p></nav>` : ''}
    </article>
  `;
}

function generateInternalLinks(): string {
  const categoryLinks = categories.map(cat => {
    const catName = cat.charAt(0).toUpperCase() + cat.slice(1);
    return `<a href="/category/${cat}">${catName} AI Tools</a>`;
  }).join(' | ');

  const toolLinks = Object.entries(toolsMetadata)
    .map(([id, tool]) => `<a href="/tool/${escapeHtml(id)}">${escapeHtml(tool.title)}</a>`)
    .join(' | ');

  return `
    <nav aria-label="Categories"><h2>AI Tool Categories</h2><p>${categoryLinks}</p></nav>
    <nav aria-label="All Tools List"><h2>All AI Tools</h2><p>${toolLinks}</p></nav>
    <nav aria-label="Resources">
      <a href="/browse">Browse All Tools</a> | <a href="/other-ai-tools">Other AI Tools</a> |
      <a href="/blog">Blog</a> | <a href="/tutorials">Tutorials</a> |
      <a href="/about">About</a> | <a href="/contact">Contact</a> |
      <a href="/advertise">Advertise</a> | <a href="/submit">Submit Tool</a> |
      <a href="/api-docs">API Docs</a> | <a href="/changelog">Changelog</a> |
      <a href="/site-map">Site Map</a> | <a href="/privacy">Privacy</a> | <a href="/terms">Terms</a>
    </nav>
  `;
}

function generateHTML(path: string, meta: PageMeta): string {
  const internalLinks = generateInternalLinks();
  const toolMatch = path.match(/^\/tool\/([a-z0-9-]+)$/);
  const toolContent = toolMatch ? generateToolContent(toolMatch[1]) : '';
  const currentDate = new Date().toISOString().split('T')[0];
  const isNoindex = meta.robots.includes('noindex');

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": meta.title,
    "description": meta.description,
    "url": meta.canonical,
    "dateModified": currentDate,
    "isPartOf": { "@type": "WebSite", "name": "ToolsML", "url": "https://toolsml.com/" },
    "publisher": {
      "@type": "Organization",
      "name": "ToolsML",
      "url": "https://toolsml.com/",
      "logo": {
        "@type": "ImageObject",
        "url": "https://toolsml.com/favicon.png",
      },
    },
  };

  const breadcrumbData: { "@context": string; "@type": string; itemListElement: Array<{ "@type": string; position: number; name: string; item: string }> } = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://toolsml.com/" },
    ],
  };

  if (path.startsWith('/category/')) {
    const cat = path.replace('/category/', '');
    if (categories.includes(cat)) {
      breadcrumbData.itemListElement.push({
        "@type": "ListItem", "position": 2, "name": cat.charAt(0).toUpperCase() + cat.slice(1) + " AI Tools", "item": meta.canonical,
      });
    }
  } else if (path.startsWith('/tool/')) {
    const toolId = path.replace('/tool/', '');
    const tool = toolsMetadata[toolId];
    if (tool) {
      breadcrumbData.itemListElement.push(
        { "@type": "ListItem", "position": 2, "name": tool.category + " Tools", "item": `https://toolsml.com/category/${tool.category.toLowerCase()}` },
        { "@type": "ListItem", "position": 3, "name": tool.title, "item": meta.canonical }
      );
    }
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(meta.title)}</title>
  <meta name="description" content="${escapeHtml(meta.description)}">
  ${!isNoindex ? `<link rel="canonical" href="${escapeHtml(meta.canonical)}">` : ''}
  <meta name="robots" content="${escapeHtml(meta.robots)}">

  <meta property="og:type" content="${escapeHtml(meta.ogType)}">
  <meta property="og:url" content="${escapeHtml(meta.canonical)}">
  <meta property="og:title" content="${escapeHtml(meta.title)}">
  <meta property="og:description" content="${escapeHtml(meta.description)}">
  <meta property="og:image" content="https://toolsml.com/og-image.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:site_name" content="ToolsML">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(meta.title)}">
  <meta name="twitter:description" content="${escapeHtml(meta.description)}">
  <meta name="twitter:image" content="https://toolsml.com/og-image.jpg">

  <link rel="icon" type="image/png" href="/favicon.png">
  <script type="application/ld+json">${JSON.stringify(structuredData)}</script>
  <script type="application/ld+json">${JSON.stringify(breadcrumbData)}</script>
</head>
<body>
  <header>
    <nav aria-label="Main navigation">
      <a href="/">ToolsML</a>
      <a href="/browse">Browse Tools</a>
      <a href="/blog">Blog</a>
      <a href="/tutorials">Tutorials</a>
    </nav>
  </header>
  <main>
    ${toolContent || `<h1>${escapeHtml(meta.h1)}</h1><p>${escapeHtml(meta.description)}</p>`}
  </main>
  <footer>
    ${internalLinks}
    <p>&copy; ${Y} ToolsML. All rights reserved.</p>
  </footer>
</body>
</html>`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const rawPath = (req.query.path as string) || '/';
  const normalizedPath = normalizePath(rawPath);
  const userAgent = req.headers['user-agent'] || '';
  const isBotRequest = isBot(userAgent);

  console.log(`[Prerender] Request: path=${normalizedPath}, userAgent=${userAgent.substring(0, 50)}, isBot=${isBotRequest}`);

  try {
    const meta = getMetadata(normalizedPath);
    const html = generateHTML(normalizedPath, meta);
    const isNoindex = meta.robots.includes('noindex');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', meta.status === 200 ? 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400' : 'public, max-age=300');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Prerendered', 'true');
    res.setHeader('X-Prerender-Path', normalizedPath);
    res.setHeader('X-Robots-Tag', meta.robots);
    if (!isNoindex) {
      res.setHeader('X-Canonical-URL', meta.canonical);
      res.setHeader('Link', `<${meta.canonical}>; rel="canonical"`);
    }
    res.status(meta.status).send(html);
  } catch (error) {
    console.error('[Prerender] Error:', error);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.status(500).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Error | ToolsML</title>
  <meta name="robots" content="noindex, nofollow">
</head>
<body>
  <h1>Temporary Error</h1>
  <p>Please try again shortly.</p>
</body>
</html>`);
  }
}
