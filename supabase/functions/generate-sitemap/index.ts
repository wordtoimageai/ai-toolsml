import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Synced with src/data/tools.ts (35 tools across 13 categories)
const toolsData = [
  { id: 'chatgpt', title: 'ChatGPT', category: 'writing', priority: 0.9 },
  { id: 'midjourney', title: 'Midjourney', category: 'design', priority: 0.9 },
  { id: 'github-copilot', title: 'GitHub Copilot', category: 'coding', priority: 0.9 },
  { id: 'jasper-ai', title: 'Jasper AI', category: 'marketing', priority: 0.9 },
  { id: 'mubert', title: 'Mubert', category: 'audio', priority: 0.8 },
  { id: 'perplexity', title: 'Perplexity', category: 'research', priority: 0.9 },
  { id: 'claude', title: 'Claude', category: 'writing', priority: 0.9 },
  { id: 'stable-diffusion', title: 'Stable Diffusion', category: 'design', priority: 0.9 },
  { id: 'notion-ai', title: 'Notion AI', category: 'productivity', priority: 0.9 },
  { id: 'otter-ai', title: 'Otter.ai', category: 'productivity', priority: 0.8 },
  { id: 'reclaim-ai', title: 'Reclaim AI', category: 'productivity', priority: 0.8 },
  { id: 'clickup-ai', title: 'ClickUp', category: 'productivity', priority: 0.8 },
  { id: 'synthesia', title: 'Synthesia', category: 'video', priority: 0.9 },
  { id: 'runway-ml', title: 'Runway ML', category: 'video', priority: 0.9 },
  { id: 'descript', title: 'Descript', category: 'video', priority: 0.8 },
  { id: 'elevenlabs', title: 'ElevenLabs', category: 'audio', priority: 0.9 },
  { id: 'adobe-firefly', title: 'Adobe Firefly', category: 'design', priority: 0.9 },
  { id: 'hubspot-email-writer', title: 'HubSpot Email Writer', category: 'marketing', priority: 0.8 },
  { id: 'albert-ai', title: 'Albert.ai', category: 'marketing', priority: 0.8 },
  { id: 'sprout-social', title: 'Sprout Social', category: 'social', priority: 0.8 },
  { id: 'reply-io', title: 'Reply.io', category: 'sales', priority: 0.8 },
  { id: 'marketmuse', title: 'MarketMuse', category: 'seo', priority: 0.8 },
  { id: 'zapier', title: 'Zapier', category: 'automation', priority: 0.9 },
  { id: 'wix-adi', title: 'Wix ADI', category: 'automation', priority: 0.8 },
  { id: 'loom', title: 'Loom', category: 'productivity', priority: 0.8 },
  { id: 'figma', title: 'Figma', category: 'design', priority: 0.9 },
  { id: 'google-trends', title: 'Google Trends', category: 'data', priority: 0.8 },
  { id: 'semrush-market-explorer', title: 'Semrush Market Explorer', category: 'data', priority: 0.8 },
  { id: 'fireflies-ai', title: 'Fireflies.ai', category: 'productivity', priority: 0.8 },
  { id: 'surfer-seo', title: 'Surfer SEO', category: 'seo', priority: 0.8 },
  { id: 'codesignal', title: 'CodeSignal', category: 'coding', priority: 0.8 },
  { id: 'codium-ai', title: 'CodiumAI', category: 'coding', priority: 0.8 },
  { id: 'replit-ghostwriter', title: 'Replit Ghostwriter', category: 'coding', priority: 0.8 },
  { id: 'deepseek', title: 'DeepSeek', category: 'coding', priority: 0.8 },
  { id: 'arc-search', title: 'Arc Search', category: 'research', priority: 0.8 },
];

const categories = [
  { id: 'writing', name: 'Writing', priority: 0.8 },
  { id: 'design', name: 'Design', priority: 0.8 },
  { id: 'coding', name: 'Coding', priority: 0.8 },
  { id: 'marketing', name: 'Marketing', priority: 0.8 },
  { id: 'productivity', name: 'Productivity', priority: 0.8 },
  { id: 'audio', name: 'Audio', priority: 0.8 },
  { id: 'video', name: 'Video', priority: 0.8 },
  { id: 'research', name: 'Research', priority: 0.8 },
  { id: 'data', name: 'Data', priority: 0.8 },
  { id: 'automation', name: 'Automation', priority: 0.8 },
  { id: 'sales', name: 'Sales', priority: 0.8 },
  { id: 'social', name: 'Social', priority: 0.8 },
  { id: 'seo', name: 'SEO', priority: 0.8 },
];

const staticPages = [
  { path: '/', priority: 1.0, changefreq: 'daily' },
  { path: '/browse', priority: 0.9, changefreq: 'daily' },
  { path: '/blog', priority: 0.8, changefreq: 'weekly' },
  { path: '/about', priority: 0.8, changefreq: 'monthly' },
  { path: '/other-ai-tools', priority: 0.8, changefreq: 'weekly' },
  { path: '/tutorials', priority: 0.7, changefreq: 'monthly' },
  { path: '/submit', priority: 0.7, changefreq: 'monthly' },
  { path: '/contact', priority: 0.7, changefreq: 'monthly' },
  { path: '/changelog', priority: 0.7, changefreq: 'weekly' },
  { path: '/api-docs', priority: 0.6, changefreq: 'monthly' },
  { path: '/advertise', priority: 0.6, changefreq: 'monthly' },
  { path: '/privacy', priority: 0.6, changefreq: 'yearly' },
  { path: '/terms', priority: 0.6, changefreq: 'yearly' },
  { path: '/site-map', priority: 0.5, changefreq: 'monthly' },
];

const blogPosts = [
  { slug: 'future-ai-tools-2025', lastmod: '2025-01-15' },
  { slug: 'choose-ai-writing-tool', lastmod: '2025-01-10' },
  { slug: 'ai-design-tools-2025', lastmod: '2025-01-05' },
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

function generateMainSitemap(): string {
  const lastMod = getLastMod();
  const baseUrl = 'https://toolsml.com';

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
`;

  for (const page of staticPages) {
    xml += `  <url>
    <loc>${escapeXml(`${baseUrl}${page.path}`)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>${escapeXml(page.changefreq)}</changefreq>
    <priority>${page.priority.toFixed(1)}</priority>
  </url>
`;
  }

  for (const category of categories) {
    xml += `  <url>
    <loc>${baseUrl}/category/${escapeXml(category.id)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>${category.priority.toFixed(1)}</priority>
  </url>
`;
  }

  for (const tool of toolsData) {
    xml += `  <url>
    <loc>${baseUrl}/tool/${escapeXml(tool.id)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${tool.priority.toFixed(1)}</priority>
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

  xml += '</urlset>';
  return xml;
}

function generateSitemapIndex(): string {
  const lastMod = getLastMod();
  const baseUrl = 'https://toolsml.com';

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

  xml += '</sitemapindex>';
  return xml;
}

function generateCategorySitemap(categoryId: string): string {
  const lastMod = getLastMod();
  const baseUrl = 'https://toolsml.com';
  const categoryTools = toolsData.filter(t => t.category === categoryId);

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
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
    <priority>${tool.priority.toFixed(1)}</priority>
  </url>
`;
  }

  xml += '</urlset>';
  return xml;
}

function generateImageSitemap(): string {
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

function generateStats(): object {
  return {
    generated_at: new Date().toISOString(),
    total_urls: staticPages.length + categories.length + toolsData.length + blogPosts.length,
    static_pages: staticPages.length,
    categories: categories.length,
    tools: toolsData.length,
    blog_posts: blogPosts.length,
    last_tool_added: toolsData[toolsData.length - 1]?.id || 'none',
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const type = url.searchParams.get('type') || 'main';
    const format = url.searchParams.get('format') || 'xml';
    const category = url.searchParams.get('category');

    let content: string;
    let contentType = 'application/xml; charset=utf-8';

    switch (type) {
      case 'index':
        content = generateSitemapIndex();
        break;
      case 'images':
        content = generateImageSitemap();
        break;
      case 'category':
        if (!category || !categories.some(c => c.id === category)) {
          return new Response(JSON.stringify({ error: 'Valid category parameter required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
        content = generateCategorySitemap(category);
        break;
      case 'stats':
        content = JSON.stringify(generateStats(), null, 2);
        contentType = 'application/json';
        break;
      case 'main':
      default:
        content = generateMainSitemap();
        break;
    }

    if (format === 'json' && type !== 'stats') {
      return new Response(
        JSON.stringify({
          type,
          generated_at: new Date().toISOString(),
          content_length: content.length,
          xml: content,
        }),
        {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
            'Cache-Control': 'public, max-age=3600',
          },
        }
      );
    }

    return new Response(content, {
      headers: {
        ...corsHeaders,
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600, s-maxage=86400',
        'X-Sitemap-Generated': new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Sitemap generation error:', error);
    return new Response(
      JSON.stringify({
        error: 'Failed to generate sitemap',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
