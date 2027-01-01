import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

// Synced with src/data/tools.ts (35 tools across 13 categories)
const toolsData = [
  { id: 'chatgpt', title: 'ChatGPT', category: 'writing', priority: '0.9', image: '/og-image.jpg' },
  { id: 'midjourney', title: 'Midjourney', category: 'design', priority: '0.9', image: '/og-image.jpg' },
  { id: 'github-copilot', title: 'GitHub Copilot', category: 'coding', priority: '0.9', image: '/og-image.jpg' },
  { id: 'jasper-ai', title: 'Jasper AI', category: 'marketing', priority: '0.9', image: '/og-image.jpg' },
  { id: 'mubert', title: 'Mubert', category: 'audio', priority: '0.8', image: '/og-image.jpg' },
  { id: 'perplexity', title: 'Perplexity', category: 'research', priority: '0.9', image: '/og-image.jpg' },
  { id: 'claude', title: 'Claude', category: 'writing', priority: '0.9', image: '/og-image.jpg' },
  { id: 'stable-diffusion', title: 'Stable Diffusion', category: 'design', priority: '0.9', image: '/og-image.jpg' },
  { id: 'notion-ai', title: 'Notion AI', category: 'productivity', priority: '0.9', image: '/og-image.jpg' },
  { id: 'otter-ai', title: 'Otter.ai', category: 'productivity', priority: '0.8', image: '/og-image.jpg' },
  { id: 'reclaim-ai', title: 'Reclaim AI', category: 'productivity', priority: '0.8', image: '/og-image.jpg' },
  { id: 'clickup-ai', title: 'ClickUp', category: 'productivity', priority: '0.8', image: '/og-image.jpg' },
  { id: 'synthesia', title: 'Synthesia', category: 'video', priority: '0.9', image: '/og-image.jpg' },
  { id: 'runway-ml', title: 'Runway ML', category: 'video', priority: '0.9', image: '/og-image.jpg' },
  { id: 'descript', title: 'Descript', category: 'video', priority: '0.8', image: '/og-image.jpg' },
  { id: 'elevenlabs', title: 'ElevenLabs', category: 'audio', priority: '0.9', image: '/og-image.jpg' },
  { id: 'adobe-firefly', title: 'Adobe Firefly', category: 'design', priority: '0.9', image: '/og-image.jpg' },
  { id: 'hubspot-email-writer', title: 'HubSpot Email Writer', category: 'marketing', priority: '0.8', image: '/og-image.jpg' },
  { id: 'albert-ai', title: 'Albert.ai', category: 'marketing', priority: '0.8', image: '/og-image.jpg' },
  { id: 'sprout-social', title: 'Sprout Social', category: 'social', priority: '0.8', image: '/og-image.jpg' },
  { id: 'reply-io', title: 'Reply.io', category: 'sales', priority: '0.8', image: '/og-image.jpg' },
  { id: 'marketmuse', title: 'MarketMuse', category: 'seo', priority: '0.8', image: '/og-image.jpg' },
  { id: 'zapier', title: 'Zapier', category: 'automation', priority: '0.9', image: '/og-image.jpg' },
  { id: 'wix-adi', title: 'Wix ADI', category: 'automation', priority: '0.8', image: '/og-image.jpg' },
  { id: 'loom', title: 'Loom', category: 'productivity', priority: '0.8', image: '/og-image.jpg' },
  { id: 'figma', title: 'Figma', category: 'design', priority: '0.9', image: '/og-image.jpg' },
  { id: 'google-trends', title: 'Google Trends', category: 'data', priority: '0.8', image: '/og-image.jpg' },
  { id: 'semrush-market-explorer', title: 'Semrush Market Explorer', category: 'data', priority: '0.8', image: '/og-image.jpg' },
  { id: 'fireflies-ai', title: 'Fireflies.ai', category: 'productivity', priority: '0.8', image: '/og-image.jpg' },
  { id: 'surfer-seo', title: 'Surfer SEO', category: 'seo', priority: '0.8', image: '/og-image.jpg' },
  { id: 'codesignal', title: 'CodeSignal', category: 'coding', priority: '0.8', image: '/og-image.jpg' },
  { id: 'codium-ai', title: 'CodiumAI', category: 'coding', priority: '0.8', image: '/og-image.jpg' },
  { id: 'replit-ghostwriter', title: 'Replit Ghostwriter', category: 'coding', priority: '0.8', image: '/og-image.jpg' },
  { id: 'deepseek', title: 'DeepSeek', category: 'coding', priority: '0.8', image: '/og-image.jpg' },
  { id: 'arc-search', title: 'Arc Search', category: 'research', priority: '0.8', image: '/og-image.jpg' },
];

const categories = [
  { id: 'writing', name: 'Writing', description: 'AI-powered writing assistants and content generators' },
  { id: 'design', name: 'Design', description: 'Creative AI tools for graphics and visual content' },
  { id: 'coding', name: 'Coding', description: 'AI code assistants and development tools' },
  { id: 'marketing', name: 'Marketing', description: 'AI marketing automation and analytics tools' },
  { id: 'productivity', name: 'Productivity', description: 'AI tools to boost work efficiency' },
  { id: 'audio', name: 'Audio', description: 'AI audio generation and editing tools' },
  { id: 'video', name: 'Video', description: 'AI video creation and editing tools' },
  { id: 'research', name: 'Research', description: 'AI research and data analysis tools' },
  { id: 'data', name: 'Data', description: 'AI data processing and analytics tools' },
  { id: 'automation', name: 'Automation', description: 'AI workflow automation tools' },
  { id: 'sales', name: 'Sales', description: 'AI sales and CRM tools' },
  { id: 'social', name: 'Social', description: 'AI social media management tools' },
  { id: 'seo', name: 'SEO', description: 'AI SEO optimization and content tools' },
];

const currentYear = new Date().getFullYear();

// Indexable static pages (excludes /favorites, /compare, and /tools)
const staticPages = [
  { path: '/', priority: '1.0', changefreq: 'daily', title: `ToolsML - Discover Best AI Tools ${currentYear}` },
  { path: '/browse', priority: '0.9', changefreq: 'daily', title: 'Browse All AI Tools' },
  { path: '/about', priority: '0.8', changefreq: 'monthly', title: 'About ToolsML' },
  { path: '/blog', priority: '0.8', changefreq: 'weekly', title: 'AI Tools Blog' },
  { path: '/other-ai-tools', priority: '0.8', changefreq: 'weekly', title: 'Other AI Tools' },
  { path: '/tutorials', priority: '0.7', changefreq: 'monthly', title: 'AI Tool Tutorials' },
  { path: '/contact', priority: '0.7', changefreq: 'monthly', title: 'Contact Us' },
  { path: '/submit', priority: '0.7', changefreq: 'monthly', title: 'Submit Your AI Tool' },
  { path: '/changelog', priority: '0.7', changefreq: 'weekly', title: 'Changelog' },
  { path: '/api-docs', priority: '0.6', changefreq: 'monthly', title: 'API Documentation' },
  { path: '/advertise', priority: '0.6', changefreq: 'monthly', title: 'Advertise with ToolsML' },
  { path: '/privacy', priority: '0.6', changefreq: 'yearly', title: 'Privacy Policy' },
  { path: '/terms', priority: '0.6', changefreq: 'yearly', title: 'Terms of Service' },
  { path: '/site-map', priority: '0.5', changefreq: 'monthly', title: 'Site Map' },
];

// Real blog posts matching src/pages/BlogPost.tsx
const blogPosts = [
  {
    slug: 'future-ai-tools-2025',
    title: 'Future of AI Tools in 2025: Trends and Predictions',
    lastmod: '2025-01-15',
    publishDate: '2025-01-15T00:00:00.000Z',
    keywords: ['AI trends', 'AI tools', 'machine learning'],
  },
  {
    slug: 'choose-ai-writing-tool',
    title: 'How to Choose the Best AI Writing Tool for Your Needs',
    lastmod: '2025-01-10',
    publishDate: '2025-01-10T00:00:00.000Z',
    keywords: ['AI writing', 'content creation', 'copywriting'],
  },
  {
    slug: 'ai-design-tools-2025',
    title: 'Top AI Design Tools Compared: Complete Guide',
    lastmod: '2025-01-05',
    publishDate: '2025-01-05T00:00:00.000Z',
    keywords: ['AI design', 'image generation', 'creative AI'],
  },
];

function getLastMod(): string {
  return new Date().toISOString().split('T')[0];
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function generateSitemapXml(): string {
  const baseUrl = 'https://toolsml.com';
  const lastMod = getLastMod();

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
`;

  for (const page of staticPages) {
    xml += `  <url>
    <loc>${escapeXml(`${baseUrl}${page.path}`)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>${escapeXml(page.changefreq)}</changefreq>
    <priority>${escapeXml(page.priority)}</priority>
  </url>
`;
  }

  for (const category of categories) {
    xml += `  <url>
    <loc>${baseUrl}/category/${escapeXml(category.id)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>
`;
  }

  for (const tool of toolsData) {
    xml += `  <url>
    <loc>${baseUrl}/tool/${escapeXml(tool.id)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${escapeXml(tool.priority)}</priority>
  </url>
`;
  }

  for (const post of blogPosts) {
    xml += `  <url>
    <loc>${baseUrl}/blog/${escapeXml(post.slug)}</loc>
    <lastmod>${escapeXml(post.lastmod)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
`;
  }

  xml += `</urlset>`;
  return xml;
}

function generateImageSitemapXml(): string {
  const baseUrl = 'https://toolsml.com';

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${baseUrl}/</loc>
    <image:image>
      <image:loc>${baseUrl}/og-image.jpg</image:loc>
      <image:title>ToolsML - AI Tools Directory</image:title>
      <image:caption>Discover and compare curated AI tools</image:caption>
    </image:image>
  </url>
</urlset>`;
}

function generateNewsSitemapXml(): string {
  const baseUrl = 'https://toolsml.com';

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
`;

  for (const post of blogPosts) {
    xml += `  <url>
    <loc>${baseUrl}/blog/${escapeXml(post.slug)}</loc>
    <news:news>
      <news:publication>
        <news:name>ToolsML</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${escapeXml(post.publishDate)}</news:publication_date>
      <news:title>${escapeXml(post.title)}</news:title>
      <news:keywords>${escapeXml(post.keywords.join(', '))}</news:keywords>
    </news:news>
  </url>
`;
  }

  xml += `</urlset>`;
  return xml;
}

function generateCategorySitemapXml(categoryId: string): string {
  const baseUrl = 'https://toolsml.com';
  const lastMod = getLastMod();
  const categoryTools = toolsData.filter(t => t.category === categoryId);

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/category/${escapeXml(categoryId)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
`;

  for (const tool of categoryTools) {
    xml += `  <url>
    <loc>${baseUrl}/tool/${escapeXml(tool.id)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${escapeXml(tool.priority)}</priority>
  </url>
`;
  }

  xml += `</urlset>`;
  return xml;
}

function generateSitemapIndex(): string {
  const baseUrl = 'https://toolsml.com';
  const lastMod = getLastMod();

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${baseUrl}/sitemap.xml</loc>
    <lastmod>${lastMod}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${baseUrl}/sitemap-images.xml</loc>
    <lastmod>${lastMod}</lastmod>
  </sitemap>
`;

  for (const category of categories) {
    xml += `  <sitemap>
    <loc>${baseUrl}/sitemap-${escapeXml(category.id)}.xml</loc>
    <lastmod>${lastMod}</lastmod>
  </sitemap>
`;
  }

  xml += `</sitemapindex>`;
  return xml;
}

function generateVideoSitemapXml(): string {
  const baseUrl = 'https://toolsml.com';
  const videoTools = toolsData.filter(t => t.category === 'video');

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
`;

  for (const tool of videoTools) {
    xml += `  <url>
    <loc>${baseUrl}/tool/${escapeXml(tool.id)}</loc>
    <video:video>
      <video:thumbnail_loc>${baseUrl}${escapeXml(tool.image)}</video:thumbnail_loc>
      <video:title>${escapeXml(tool.title)} Tutorial</video:title>
      <video:description>Learn how to use ${escapeXml(tool.title)} for AI video creation</video:description>
    </video:video>
  </url>
`;
  }

  xml += `</urlset>`;
  return xml;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const format = url.searchParams.get('format') || 'xml';
    const type = url.searchParams.get('type') || 'main';
    const category = url.searchParams.get('category');

    console.log(`Sitemap request: format=${format}, type=${type}, category=${category}`);

    let responseContent: string;
    let contentType: string;

    switch (type) {
      case 'index':
        responseContent = generateSitemapIndex();
        contentType = 'application/xml';
        break;

      case 'images':
        responseContent = generateImageSitemapXml();
        contentType = 'application/xml';
        break;

      case 'news':
        responseContent = generateNewsSitemapXml();
        contentType = 'application/xml';
        break;

      case 'video':
        responseContent = generateVideoSitemapXml();
        contentType = 'application/xml';
        break;

      case 'category':
        if (category && categories.some(c => c.id === category)) {
          responseContent = generateCategorySitemapXml(category);
          contentType = 'application/xml';
        } else {
          return new Response(JSON.stringify({ error: 'Invalid or missing category' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
        break;

      case 'json': {
        const data = {
          generated: getLastMod(),
          baseUrl: 'https://toolsml.com',
          counts: {
            staticPages: staticPages.length,
            categories: categories.length,
            tools: toolsData.length,
            blogPosts: blogPosts.length,
            total: staticPages.length + categories.length + toolsData.length + blogPosts.length,
          },
          pages: {
            static: staticPages,
            categories,
            tools: toolsData,
            blogPosts,
          },
          sitemaps: [
            'sitemap.xml',
            'sitemap-images.xml',
            ...categories.map(c => `sitemap-${c.id}.xml`),
          ],
        };
        responseContent = JSON.stringify(data, null, 2);
        contentType = 'application/json';
        break;
      }

      default:
        responseContent = generateSitemapXml();
        contentType = 'application/xml';
    }

    return new Response(responseContent, {
      headers: {
        ...corsHeaders,
        'Content-Type': `${contentType}; charset=utf-8`,
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        'X-Sitemap-Generated': new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Sitemap generation error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to generate sitemap' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
