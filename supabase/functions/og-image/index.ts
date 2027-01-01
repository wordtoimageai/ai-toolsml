import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@4";

const ImageQuery = z.object({
  type: z.enum(['tool', 'category', 'home']).default('home'),
  id: z.string().max(100).default('').transform(value =>
    value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')),
  format: z.enum(['png', 'svg', 'json']).default('png'),
});

// Share one initialization across concurrent requests in this isolate.
let wasmReady: Promise<void> | undefined;
let fontReady: Promise<Uint8Array[]> | undefined;
async function fetchBytes(url: string): Promise<Uint8Array> {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Image dependency failed [${response.status}]`);
  return new Uint8Array(await response.arrayBuffer());
}

// Tool data for dynamic OG images - Comprehensive list of all AI tools
const toolsData: Record<string, { title: string; description: string; category: string; icon: string; rating: string }> = {
  // Writing Tools
  'chatgpt': { title: 'ChatGPT', description: 'Advanced conversational AI for writing, coding & analysis', category: 'Writing', icon: '✍️', rating: '4.8' },
  'claude': { title: 'Claude', description: 'Helpful, harmless, and honest AI assistant', category: 'Writing', icon: '🤖', rating: '4.7' },
  'jasper-ai': { title: 'Jasper AI', description: 'AI marketing copywriting platform', category: 'Marketing', icon: '📈', rating: '4.5' },
  'grammarly': { title: 'Grammarly', description: 'AI-powered writing assistant', category: 'Writing', icon: '📖', rating: '4.6' },
  'copy-ai': { title: 'Copy.ai', description: 'AI copywriting for marketing content', category: 'Marketing', icon: '✏️', rating: '4.4' },
  'writesonic': { title: 'Writesonic', description: 'AI writing platform for content creation', category: 'Writing', icon: '📝', rating: '4.3' },
  'rytr': { title: 'Rytr', description: 'AI writing assistant for blogs & emails', category: 'Writing', icon: '✨', rating: '4.2' },
  'wordtune': { title: 'Wordtune', description: 'AI-powered rewriting and editing', category: 'Writing', icon: '🔄', rating: '4.4' },
  'quillbot': { title: 'QuillBot', description: 'AI paraphrasing and summarizing tool', category: 'Writing', icon: '🪶', rating: '4.3' },
  
  // Design Tools
  'midjourney': { title: 'Midjourney', description: 'Create stunning AI-generated images from text', category: 'Design', icon: '🎨', rating: '4.7' },
  'stable-diffusion': { title: 'Stable Diffusion', description: 'Open-source AI image generation', category: 'Design', icon: '🖼️', rating: '4.5' },
  'adobe-firefly': { title: 'Adobe Firefly', description: 'Adobe\'s generative AI for creatives', category: 'Design', icon: '🔥', rating: '4.5' },
  'figma': { title: 'Figma', description: 'Collaborative design with AI features', category: 'Design', icon: '🎨', rating: '4.8' },
  'canva': { title: 'Canva', description: 'AI-powered design platform for everyone', category: 'Design', icon: '🎨', rating: '4.6' },
  'dall-e': { title: 'DALL-E', description: 'OpenAI image generation from text prompts', category: 'Design', icon: '🖼️', rating: '4.6' },
  'remove-bg': { title: 'Remove.bg', description: 'AI background removal in seconds', category: 'Design', icon: '✂️', rating: '4.5' },
  'leonardo-ai': { title: 'Leonardo AI', description: 'AI art generation for game assets', category: 'Design', icon: '🎮', rating: '4.4' },
  
  // Coding Tools
  'github-copilot': { title: 'GitHub Copilot', description: 'AI-powered code completion for developers', category: 'Coding', icon: '💻', rating: '4.6' },
  'deepseek': { title: 'DeepSeek', description: 'Advanced AI for code and reasoning', category: 'Coding', icon: '🧠', rating: '4.5' },
  'tabnine': { title: 'Tabnine', description: 'AI code completion for all IDEs', category: 'Coding', icon: '⌨️', rating: '4.4' },
  'cursor': { title: 'Cursor', description: 'AI-first code editor built for pair programming', category: 'Coding', icon: '🖱️', rating: '4.6' },
  'replit': { title: 'Replit', description: 'Collaborative coding with AI assistant', category: 'Coding', icon: '💡', rating: '4.3' },
  'codewhisperer': { title: 'CodeWhisperer', description: 'Amazon AI coding companion', category: 'Coding', icon: '🔮', rating: '4.3' },
  
  // Video Tools
  'synthesia': { title: 'Synthesia', description: 'Create AI avatar videos in 140+ languages', category: 'Video', icon: '👨‍💼', rating: '4.5' },
  'runway-ml': { title: 'Runway ML', description: 'Creative AI toolkit for video & images', category: 'Video', icon: '🎬', rating: '4.6' },
  'descript': { title: 'Descript', description: 'AI video & podcast editing', category: 'Video', icon: '🎥', rating: '4.5' },
  'heygen': { title: 'HeyGen', description: 'AI video generation with avatars', category: 'Video', icon: '👤', rating: '4.4' },
  'pictory': { title: 'Pictory', description: 'Turn text into engaging videos', category: 'Video', icon: '📹', rating: '4.3' },
  'invideo': { title: 'InVideo', description: 'AI-powered video creation platform', category: 'Video', icon: '🎞️', rating: '4.2' },
  
  // Audio Tools
  'elevenlabs': { title: 'ElevenLabs', description: 'AI voice generation and cloning', category: 'Audio', icon: '🔊', rating: '4.7' },
  'mubert': { title: 'Mubert', description: 'AI music generation', category: 'Audio', icon: '🎵', rating: '4.3' },
  'murf': { title: 'Murf', description: 'AI voiceover and text-to-speech', category: 'Audio', icon: '🎤', rating: '4.4' },
  'speechify': { title: 'Speechify', description: 'Text-to-speech with natural voices', category: 'Audio', icon: '📢', rating: '4.5' },
  'resemble-ai': { title: 'Resemble AI', description: 'Custom AI voice generation', category: 'Audio', icon: '🎙️', rating: '4.3' },
  
  // Productivity Tools
  'notion-ai': { title: 'Notion AI', description: 'AI-powered workspace for productivity', category: 'Productivity', icon: '📝', rating: '4.4' },
  'otter-ai': { title: 'Otter.ai', description: 'AI meeting transcription', category: 'Productivity', icon: '🎙️', rating: '4.5' },
  'zapier': { title: 'Zapier', description: 'Automate workflows with AI assistance', category: 'Automation', icon: '⚡', rating: '4.6' },
  'motion': { title: 'Motion', description: 'AI-powered calendar and task manager', category: 'Productivity', icon: '📅', rating: '4.4' },
  'mem': { title: 'Mem', description: 'AI-powered note-taking app', category: 'Productivity', icon: '🧠', rating: '4.3' },
  'taskade': { title: 'Taskade', description: 'AI-powered project management', category: 'Productivity', icon: '✅', rating: '4.2' },
  
  // Research & Data Tools
  'perplexity': { title: 'Perplexity', description: 'AI research assistant with source citations', category: 'Research', icon: '🔬', rating: '4.6' },
  'consensus': { title: 'Consensus', description: 'AI-powered scientific research', category: 'Research', icon: '📚', rating: '4.4' },
  'elicit': { title: 'Elicit', description: 'AI research assistant for papers', category: 'Research', icon: '📖', rating: '4.3' },
  'julius-ai': { title: 'Julius AI', description: 'AI data analysis and visualization', category: 'Data', icon: '📊', rating: '4.5' },
  
  // Marketing & Sales
  'hubspot-ai': { title: 'HubSpot AI', description: 'AI-powered CRM and marketing', category: 'Marketing', icon: '🎯', rating: '4.5' },
  'surfer-seo': { title: 'Surfer SEO', description: 'AI-powered SEO content optimization', category: 'SEO', icon: '🔍', rating: '4.5' },
  'semrush': { title: 'Semrush', description: 'AI marketing and SEO toolkit', category: 'SEO', icon: '📈', rating: '4.6' },
  'drift': { title: 'Drift', description: 'AI conversational marketing', category: 'Sales', icon: '💬', rating: '4.3' },
  'gong': { title: 'Gong', description: 'AI revenue intelligence platform', category: 'Sales', icon: '📞', rating: '4.5' }
};

const categoryData: Record<string, { title: string; description: string; icon: string; color: string }> = {
  'writing': { title: 'Writing', description: 'AI tools for content creation & copywriting', icon: '✍️', color: '#6366f1' },
  'design': { title: 'Design', description: 'AI image generation & graphic design tools', icon: '🎨', color: '#ec4899' },
  'coding': { title: 'Coding', description: 'AI assistants for developers', icon: '💻', color: '#10b981' },
  'marketing': { title: 'Marketing', description: 'AI tools for marketing & ads', icon: '📈', color: '#f59e0b' },
  'productivity': { title: 'Productivity', description: 'AI for task & time management', icon: '⚡', color: '#3b82f6' },
  'audio': { title: 'Audio', description: 'AI voice & music generation', icon: '🎵', color: '#8b5cf6' },
  'video': { title: 'Video', description: 'AI video creation & editing', icon: '🎬', color: '#ef4444' },
  'research': { title: 'Research', description: 'AI research & analysis tools', icon: '🔬', color: '#06b6d4' },
  'data': { title: 'Data', description: 'AI analytics & visualization', icon: '📊', color: '#84cc16' },
  'automation': { title: 'Automation', description: 'AI workflow automation', icon: '🔄', color: '#f97316' },
  'sales': { title: 'Sales', description: 'AI sales & CRM tools', icon: '💼', color: '#14b8a6' },
  'social': { title: 'Social', description: 'AI social media management', icon: '📱', color: '#a855f7' },
  'seo': { title: 'SEO', description: 'AI SEO & content optimization', icon: '🔍', color: '#22c55e' }
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function generateSVG(type: 'tool' | 'category' | 'home', id?: string): string {
  const width = 1200;
  const height = 630;
  
  if (type === 'tool' && id && toolsData[id]) {
    const tool = toolsData[id];
    return `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#1e1b4b"/>
      <stop offset="50%" style="stop-color:#312e81"/>
      <stop offset="100%" style="stop-color:#4338ca"/>
    </linearGradient>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#818cf8"/>
      <stop offset="100%" style="stop-color:#c084fc"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <rect x="60" y="60" width="500" height="510" rx="24" fill="rgba(255,255,255,0.05)"/>
  <text x="110" y="180" font-family="Arial, sans-serif" font-size="120" fill="white">${escapeXml(tool.icon)}</text>
  <text x="600" y="200" font-family="Arial, sans-serif" font-size="64" font-weight="bold" fill="white">${escapeXml(tool.title)}</text>
  <text x="600" y="280" font-family="Arial, sans-serif" font-size="28" fill="url(#accent)">${escapeXml(tool.category)} AI Tool</text>
  <text x="600" y="360" font-family="Arial, sans-serif" font-size="26" fill="rgba(255,255,255,0.8)" textLength="520" lengthAdjust="spacingAndGlyphs">${escapeXml(tool.description)}</text>
  <rect x="600" y="420" width="140" height="50" rx="25" fill="url(#accent)"/>
  <text x="670" y="455" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="white" text-anchor="middle">⭐ ${escapeXml(tool.rating)}</text>
  <text x="60" y="590" font-family="Arial, sans-serif" font-size="32" font-weight="bold" fill="white">ToolsML</text>
  <text x="240" y="590" font-family="Arial, sans-serif" font-size="24" fill="rgba(255,255,255,0.6)">toolsml.com</text>
</svg>`;
  }
  
  if (type === 'category' && id && categoryData[id]) {
    const cat = categoryData[id];
    return `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0f172a"/>
      <stop offset="100%" style="stop-color:${escapeXml(cat.color)}33"/>
    </linearGradient>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:${escapeXml(cat.color)}"/>
      <stop offset="100%" style="stop-color:${escapeXml(cat.color)}cc"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <circle cx="200" cy="315" r="120" fill="${escapeXml(cat.color)}22" stroke="${escapeXml(cat.color)}" stroke-width="3"/>
  <text x="200" y="350" font-family="Arial, sans-serif" font-size="100" fill="white" text-anchor="middle">${escapeXml(cat.icon)}</text>
  <text x="400" y="260" font-family="Arial, sans-serif" font-size="56" font-weight="bold" fill="white">Best ${escapeXml(cat.title)} AI Tools</text>
  <text x="400" y="330" font-family="Arial, sans-serif" font-size="32" fill="url(#accent)">2026 Complete Guide</text>
  <text x="400" y="400" font-family="Arial, sans-serif" font-size="24" fill="rgba(255,255,255,0.7)">${escapeXml(cat.description)}</text>
  <rect x="400" y="450" width="200" height="50" rx="25" fill="url(#accent)"/>
  <text x="500" y="485" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="white" text-anchor="middle">Compare Tools</text>
  <text x="60" y="590" font-family="Arial, sans-serif" font-size="32" font-weight="bold" fill="white">ToolsML</text>
  <text x="240" y="590" font-family="Arial, sans-serif" font-size="24" fill="rgba(255,255,255,0.6)">toolsml.com/category/${escapeXml(id)}</text>
</svg>`;
  }
  
  // Default home/generic OG image
  return `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#1e1b4b"/>
      <stop offset="50%" style="stop-color:#312e81"/>
      <stop offset="100%" style="stop-color:#4338ca"/>
    </linearGradient>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#818cf8"/>
      <stop offset="100%" style="stop-color:#c084fc"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <text x="600" y="250" font-family="Arial, sans-serif" font-size="72" font-weight="bold" fill="white" text-anchor="middle">ToolsML</text>
  <text x="600" y="320" font-family="Arial, sans-serif" font-size="36" fill="url(#accent)" text-anchor="middle">Discover and Compare Best AI Tools 2026</text>
  <text x="600" y="400" font-family="Arial, sans-serif" font-size="28" fill="rgba(255,255,255,0.8)" text-anchor="middle">Curated AI Tools - 13 Categories - Weekly Updates</text>
  <rect x="450" y="460" width="300" height="60" rx="30" fill="url(#accent)"/>
  <text x="600" y="502" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="white" text-anchor="middle">Explore Now</text>
  <text x="600" y="590" font-family="Arial, sans-serif" font-size="24" fill="rgba(255,255,255,0.6)" text-anchor="middle">toolsml.com</text>
</svg>`;
}

// Initialize WASM before rendering; edge isolates have no system fonts.
async function svgToPng(svg: string): Promise<Uint8Array> {
  const { Resvg, initWasm } = await import("https://esm.sh/@resvg/resvg-wasm@2.6.2");
  wasmReady ??= fetchBytes('https://cdn.jsdelivr.net/npm/@resvg/resvg-wasm@2.6.2/index_bg.wasm')
    .then(bytes => initWasm(bytes))
    .catch(error => { wasmReady = undefined; throw error; });
  fontReady ??= Promise.all([
    fetchBytes('https://cdn.jsdelivr.net/gh/notofonts/noto-fonts@main/hinted/ttf/NotoSans/NotoSans-Regular.ttf'),
    fetchBytes('https://cdn.jsdelivr.net/gh/notofonts/noto-fonts@main/hinted/ttf/NotoSans/NotoSans-Bold.ttf'),
    fetchBytes('https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/notoemoji/NotoEmoji%5Bwght%5D.ttf'),
  ]).catch(error => { fontReady = undefined; throw error; });
  const [, fontBuffers] = await Promise.all([wasmReady, fontReady]);
  const renderer = new Resvg(svg.replaceAll('Arial, sans-serif', 'Noto Sans'), {
    fitTo: { mode: 'width', value: 1200 },
    font: { fontBuffers, defaultFontFamily: 'Noto Sans' },
  });
  try {
    const image = renderer.render();
    try {
      // Copy before freeing the WASM allocation.
      return new Uint8Array(image.asPng());
    } finally {
      image.free();
    }
  } finally {
    renderer.free();
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const parsed = ImageQuery.safeParse(Object.fromEntries(url.searchParams));
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: 'Invalid image parameters' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      });
    }
    const { type, id, format } = parsed.data;
    const svg = generateSVG(type, id);

    if (format === 'json') {
      return new Response(JSON.stringify({
        type,
        id,
        available_tools: Object.keys(toolsData),
        available_categories: Object.keys(categoryData)
      }, null, 2), {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }

    if (format === 'svg') {
      return new Response(svg, {
        headers: {
          ...corsHeaders,
          'Content-Type': 'image/svg+xml',
          'Cache-Control': 'public, max-age=3600, s-maxage=86400',
        },
      });
    }

    // Default: PNG format for social platforms
    const pngData = await svgToPng(svg);
    
    return new Response(pngData as unknown as BodyInit, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=3600, s-maxage=86400',
      },
    });
  } catch (error) {
    console.error('OG image generation error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to generate OG image' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      }
    );
  }
});
