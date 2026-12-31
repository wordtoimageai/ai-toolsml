import { Helmet } from 'react-helmet-async';
import { Tool } from '@/data/tools';
import { 
  generateSEOTitle, 
  generateMetaDescription, 
  generateKeywords,
  generateCanonicalUrl,
  generateOGImage
} from '@/lib/seo-utils';

interface AdvancedSEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  tool?: Tool;
  category?: string;
  pageType?: 'homepage' | 'tool' | 'category' | 'blog';
  noindex?: boolean;
  nofollow?: boolean;
}

/**
 * Advanced SEO component with comprehensive optimization and dynamic meta tag generation
 */
export const AdvancedSEO = ({
  title,
  description,
  keywords,
  image,
  url,
  tool,
  category,
  pageType = 'homepage',
  noindex = false,
  nofollow = false
}: AdvancedSEOProps) => {
  // Generate optimized, dynamic content using SEO utility functions
  const seoTitle = title || (
    tool 
      ? `${tool.title} Review ${new Date().getFullYear()}: Features & Pricing`
      : category 
        ? generateSEOTitle(undefined, category)
        : generateSEOTitle()
  );
  
  const seoDescription = description || (
    tool 
      ? generateMetaDescription(tool.title, tool.category, tool.longDescription)
      : category 
        ? generateMetaDescription(undefined, category)
        : generateMetaDescription()
  );
  
  const baseKeywords = keywords || generateKeywords(tool?.title, tool?.category, tool?.tags);
  const seoKeywords = tool && tool.features.length > 0
    ? `${baseKeywords}, ${tool.features.slice(0, 3).join(', ')}`
    : baseKeywords;
  
  // Generate proper canonical URL - use provided path or derive from tool/category
  // IMPORTANT: Never use window.location for SSR/crawler compatibility
  const getCanonicalPath = (): string => {
    if (url) {
      if (url.includes('http')) {
        try {
          return new URL(url).pathname;
        } catch {
          return url;
        }
      }
      return url;
    }
    if (tool) return `/tool/${tool.id}`;
    if (category) return `/category/${category}`;
    return '/';
  };
  
  const rawPath = getCanonicalPath();
  const normalizedPath = rawPath === '/' ? '/' : (rawPath.startsWith('/') ? rawPath.replace(/\/+$/, '') : `/${rawPath.replace(/\/+$/, '')}`);
  const canonicalUrl = `https://toolsml.com${normalizedPath}`;
  const robotsContent = noindex
    ? (nofollow ? 'noindex, nofollow' : 'noindex, follow')
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  
  // Generate dynamic Open Graph image based on tool data
  const ogImage = image || (tool ? generateOGImage(tool.title, tool.category) : generateOGImage());
  const fullImageUrl = ogImage.startsWith('http') ? ogImage : `https://toolsml.com${ogImage}`;
  // Structured data is intentionally NOT emitted here to avoid duplicate JSON-LD.
  // Single sources of truth per page type:
  //   - Tool pages: ProductSchema (SoftwareApplication)
  //   - Homepage: OrganizationSchema (Organization + WebSite + BreadcrumbList)
  //   - Category pages: CollectionPageSchema
  // This component owns only meta/social tags.

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{seoTitle}</title>
      <meta name="title" content={seoTitle} />
      <meta name="description" content={seoDescription} />
      <meta name="keywords" content={seoKeywords} />
      {!noindex && <link rel="canonical" href={canonicalUrl} />}
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={pageType === 'tool' ? 'article' : 'website'} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={seoTitle} />
      <meta property="og:description" content={seoDescription} />
      <meta property="og:image" content={fullImageUrl} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={`${seoTitle} - AI Tools Directory`} />
      <meta property="og:site_name" content="ToolsML" />
      <meta property="og:locale" content="en_US" />
      
      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={canonicalUrl} />
      <meta name="twitter:title" content={seoTitle} />
      <meta name="twitter:description" content={seoDescription} />
      <meta name="twitter:image" content={fullImageUrl} />
      <meta name="twitter:image:alt" content={`${seoTitle} - AI Tools Directory`} />
      <meta name="twitter:site" content="@toolsml" />
      <meta name="twitter:creator" content="@toolsml" />
      
      {/* Additional Meta Tags */}
      <meta name="robots" content={robotsContent} />
      <meta name="googlebot" content={robotsContent} />
      <meta name="author" content="ToolsML Editorial Team" />
      <meta name="publisher" content="ToolsML" />
      <meta name="format-detection" content="telephone=no" />
      <meta name="theme-color" content="#667eea" />
      
      {/* Structured data is handled by dedicated schema components (ProductSchema,
          OrganizationSchema, CollectionPageSchema) to avoid duplicate JSON-LD. */}

      {/* Additional tool-specific meta tags for rich results */}
      {tool && (
        <>
          <meta property="product:price:amount" content={tool.pricing === 'Free' ? '0' : undefined} />
          <meta property="product:price:currency" content="USD" />
          <meta name="application-name" content={tool.title} />
          <meta property="product:brand" content={tool.company} />
          <meta property="product:category" content={`AI ${tool.category} Tools`} />
          <meta property="product:rating:value" content={tool.rating.toString()} />
          <meta property="product:rating:count" content={tool.reviewCount.toString()} />
        </>
      )}
    </Helmet>
  );
};

export default AdvancedSEO;