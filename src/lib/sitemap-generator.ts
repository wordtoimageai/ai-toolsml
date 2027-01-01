import { tools } from '../data/tools';
import { CATEGORIES } from './constants';

/**
 * Dynamic sitemap generation utilities for better SEO crawling
 */

interface SitemapEntry {
  url: string;
  lastmod: string;
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority: number;
}

const escapeXml = (str: string): string =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const REAL_BLOG_POSTS = [
  {
    slug: 'future-ai-tools-2025',
    title: 'Future of AI Tools in 2025: Trends and Predictions',
    lastmod: '2025-01-15',
    publishDate: '2025-01-15T00:00:00.000Z',
  },
  {
    slug: 'choose-ai-writing-tool',
    title: 'How to Choose the Best AI Writing Tool for Your Needs',
    lastmod: '2025-01-10',
    publishDate: '2025-01-10T00:00:00.000Z',
  },
  {
    slug: 'ai-design-tools-2025',
    title: 'Top AI Design Tools Compared: Complete Guide',
    lastmod: '2025-01-05',
    publishDate: '2025-01-05T00:00:00.000Z',
  },
];

/**
 * Generate sitemap entries for all indexable pages
 */
export const generateSitemapEntries = (): SitemapEntry[] => {
  const baseUrl = 'https://toolsml.com';
  const currentDate = new Date().toISOString().split('T')[0];
  const entries: SitemapEntry[] = [];

  // Homepage (standardized with trailing slash)
  entries.push({
    url: `${baseUrl}/`,
    lastmod: currentDate,
    changefreq: 'daily',
    priority: 1.0,
  });

  // Indexable static pages (excludes /favorites which is noindex and /tools which redirects to /browse)
  const staticPages = [
    { path: '/browse', priority: 0.9, changefreq: 'daily' as const },
    { path: '/about', priority: 0.8, changefreq: 'monthly' as const },
    { path: '/blog', priority: 0.8, changefreq: 'weekly' as const },
    { path: '/other-ai-tools', priority: 0.8, changefreq: 'weekly' as const },
    { path: '/tutorials', priority: 0.7, changefreq: 'monthly' as const },
    { path: '/contact', priority: 0.7, changefreq: 'monthly' as const },
    { path: '/submit', priority: 0.7, changefreq: 'monthly' as const },
    { path: '/changelog', priority: 0.7, changefreq: 'weekly' as const },
    { path: '/api-docs', priority: 0.6, changefreq: 'monthly' as const },
    { path: '/advertise', priority: 0.6, changefreq: 'monthly' as const },
    { path: '/privacy', priority: 0.6, changefreq: 'yearly' as const },
    { path: '/terms', priority: 0.6, changefreq: 'yearly' as const },
    { path: '/site-map', priority: 0.5, changefreq: 'monthly' as const },
  ];

  staticPages.forEach(page => {
    entries.push({
      url: `${baseUrl}${page.path}`,
      lastmod: currentDate,
      changefreq: page.changefreq,
      priority: page.priority,
    });
  });

  // Real blog posts
  REAL_BLOG_POSTS.forEach(post => {
    entries.push({
      url: `${baseUrl}/blog/${post.slug}`,
      lastmod: post.lastmod,
      changefreq: 'monthly',
      priority: 0.7,
    });
  });

  // Tool detail pages
  tools.forEach(tool => {
    entries.push({
      url: `${baseUrl}/tool/${tool.id}`,
      lastmod: currentDate,
      changefreq: 'weekly',
      priority: 0.9,
    });
  });

  // Category pages
  const categories = [...new Set(tools.map(tool => tool.category))];
  categories.forEach(category => {
    entries.push({
      url: `${baseUrl}/category/${category}`,
      lastmod: currentDate,
      changefreq: 'daily',
      priority: 0.8,
    });
  });

  // Tag pages and /compare are intentionally excluded (noindexed to preserve crawl budget).

  return entries;
};

/**
 * Generate XML sitemap content with XSL stylesheet for better visualization
 */
export const generateSitemapXML = (): string => {
  const entries = generateSitemapEntries();

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n';
  xml += '        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"\n';
  xml += '        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9\n';
  xml += '        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">\n';

  entries.forEach(entry => {
    xml += '  <url>\n';
    xml += `    <loc>${escapeXml(entry.url)}</loc>\n`;
    xml += `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n`;
    xml += `    <changefreq>${escapeXml(entry.changefreq)}</changefreq>\n`;
    xml += `    <priority>${entry.priority.toFixed(1)}</priority>\n`;
    xml += '  </url>\n';
  });

  xml += '</urlset>';

  return xml;
};

/**
 * Generate robots.txt content
 */
export const generateRobotsTxt = (): string => {
  const baseUrl = 'https://toolsml.com';

  const categorySitemaps = CATEGORIES.map(
    cat => `Sitemap: ${baseUrl}/sitemap-${cat.value}.xml`
  ).join('\n');

  return `User-agent: *
Allow: /

# Sitemap index (includes all sitemaps)
Sitemap: ${baseUrl}/sitemap-index.xml

# Individual sitemaps
Sitemap: ${baseUrl}/sitemap.xml
${categorySitemaps}

# Crawl-delay for respectful crawling
Crawl-delay: 1

# Disallow admin and internal paths
Disallow: /admin/
Disallow: /api/
Disallow: /_internal/
Disallow: /auth
Disallow: /vendor-dashboard
Disallow: /privacy-dashboard

# Allow specific important paths for better crawling
Allow: /tool/
Allow: /category/
Allow: /blog/
Allow: /about
Allow: /tutorials
Allow: /contact
Allow: /submit
Allow: /advertise

# SEO optimization for specific bots
User-agent: Googlebot
Allow: /
Crawl-delay: 0

User-agent: Bingbot
Allow: /
Crawl-delay: 1

User-agent: Slurp
Allow: /

User-agent: DuckDuckBot
Allow: /

User-agent: Baiduspider
Allow: /
Crawl-delay: 2

User-agent: Yandex
Allow: /
Crawl-delay: 2

# Social media crawlers (for link previews)
User-agent: Twitterbot
Allow: /

User-agent: facebookexternalhit
Allow: /

User-agent: LinkedInBot
Allow: /

User-agent: WhatsApp
Allow: /

User-agent: TelegramBot
Allow: /

User-agent: Slackbot
Allow: /

User-agent: Discordbot
Allow: /

# AI crawlers
User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: CCBot
Allow: /

User-agent: anthropic-ai
Allow: /

User-agent: Claude-Web
Allow: /

# Block bad bots and scrapers
User-agent: AhrefsBot
Crawl-delay: 10

User-agent: SemrushBot
Crawl-delay: 10

User-agent: MJ12bot
Disallow: /

User-agent: DotBot
Disallow: /

User-agent: BLEXBot
Disallow: /`;
};

/**
 * Generate image sitemap referencing only real assets that exist in /public
 */
export const generateImageSitemapXML = (): string => {
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n';
  xml += '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n';

  const baseUrl = 'https://toolsml.com';

  xml += '  <url>\n';
  xml += `    <loc>${baseUrl}/</loc>\n`;
  xml += '    <image:image>\n';
  xml += `      <image:loc>${baseUrl}/og-image.jpg</image:loc>\n`;
  xml += '      <image:title>ToolsML - AI Tools Directory</image:title>\n';
  xml += '      <image:caption>Discover and compare curated AI tools</image:caption>\n';
  xml += '    </image:image>\n';
  xml += '  </url>\n';

  xml += '</urlset>';

  return xml;
};

/**
 * Generate news sitemap for real blog posts with accurate static publish dates
 */
export const generateNewsSitemapXML = (): string => {
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n';
  xml += '        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n';

  const baseUrl = 'https://toolsml.com';

  REAL_BLOG_POSTS.forEach(post => {
    xml += '  <url>\n';
    xml += `    <loc>${baseUrl}/blog/${escapeXml(post.slug)}</loc>\n`;
    xml += '    <news:news>\n';
    xml += '      <news:publication>\n';
    xml += '        <news:name>ToolsML</news:name>\n';
    xml += '        <news:language>en</news:language>\n';
    xml += '      </news:publication>\n';
    xml += `      <news:publication_date>${escapeXml(post.publishDate)}</news:publication_date>\n`;
    xml += `      <news:title>${escapeXml(post.title)}</news:title>\n`;
    xml += '    </news:news>\n';
    xml += '  </url>\n';
  });

  xml += '</urlset>';

  return xml;
};

/**
 * Generate category-specific sitemap for a given category
 */
export const generateCategorySitemapXML = (categoryValue: string): string => {
  const baseUrl = 'https://toolsml.com';
  const currentDate = new Date().toISOString().split('T')[0];

  const categoryTools = tools.filter(tool => tool.category === categoryValue);

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n';
  xml += '        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"\n';
  xml += '        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9\n';
  xml += '        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">\n';

  xml += '  <url>\n';
  xml += `    <loc>${baseUrl}/category/${escapeXml(categoryValue)}</loc>\n`;
  xml += `    <lastmod>${currentDate}</lastmod>\n`;
  xml += '    <changefreq>daily</changefreq>\n';
  xml += '    <priority>0.9</priority>\n';
  xml += '  </url>\n';

  categoryTools.forEach(tool => {
    xml += '  <url>\n';
    xml += `    <loc>${baseUrl}/tool/${escapeXml(tool.id)}</loc>\n`;
    xml += `    <lastmod>${currentDate}</lastmod>\n`;
    xml += '    <changefreq>weekly</changefreq>\n';
    xml += '    <priority>0.8</priority>\n';
    xml += '  </url>\n';
  });

  xml += '</urlset>';

  return xml;
};

/**
 * Generate sitemap index file with valid, deduplicated sitemap references
 */
export const generateSitemapIndex = (): string => {
  const baseUrl = 'https://toolsml.com';
  const currentDate = new Date().toISOString().split('T')[0];

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

  // Main sitemap
  xml += '  <sitemap>\n';
  xml += `    <loc>${baseUrl}/sitemap.xml</loc>\n`;
  xml += `    <lastmod>${currentDate}</lastmod>\n`;
  xml += '  </sitemap>\n';

  // Image sitemap (only real assets)
  xml += '  <sitemap>\n';
  xml += `    <loc>${baseUrl}/sitemap-images.xml</loc>\n`;
  xml += `    <lastmod>${currentDate}</lastmod>\n`;
  xml += '  </sitemap>\n';

  // Category-specific sitemaps (note: sitemap-video.xml is the video category sitemap)
  CATEGORIES.forEach(category => {
    xml += '  <sitemap>\n';
    xml += `    <loc>${baseUrl}/sitemap-${escapeXml(category.value)}.xml</loc>\n`;
    xml += `    <lastmod>${currentDate}</lastmod>\n`;
    xml += '  </sitemap>\n';
  });

  xml += '</sitemapindex>';

  return xml;
};

/**
 * Generate video sitemap for video-related tools
 */
export const generateVideoSitemapXML = (): string => {
  const videoTools = tools.filter(tool => tool.category === 'video');

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n';
  xml += '        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n';

  const baseUrl = 'https://toolsml.com';

  videoTools.forEach(tool => {
    xml += '  <url>\n';
    xml += `    <loc>${baseUrl}/tool/${escapeXml(tool.id)}</loc>\n`;
    xml += '    <video:video>\n';
    xml += `      <video:thumbnail_loc>${baseUrl}/og-image.jpg</video:thumbnail_loc>\n`;
    xml += `      <video:title>${escapeXml(tool.title)} Tutorial and Review</video:title>\n`;
    xml += `      <video:description>${escapeXml(tool.description)}</video:description>\n`;
    xml += '    </video:video>\n';
    xml += '  </url>\n';
  });

  xml += '</urlset>';

  return xml;
};
