import { Helmet } from 'react-helmet-async';

interface SEOHelmetProps {
  title: string;
  description: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: string;
  structuredData?: Record<string, any>;
  noindex?: boolean;
  nofollow?: boolean;
}

/**
 * Minimal, focused SEO component for basic meta tags
 */
export const SEOHelmet = ({
  title,
  description,
  keywords,
  image = '/og-image.jpg',
  url = '/',
  type = 'website',
  structuredData,
  noindex = false,
  nofollow = false
}: SEOHelmetProps) => {
  const fullTitle = title.includes('ToolsML') ? title : `${title} | ToolsML`;
  const normalizedUrl = url.startsWith('http')
    ? url
    : `https://toolsml.com${url === '/' ? '/' : (url.startsWith('/') ? url.replace(/\/+$/, '') : `/${url.replace(/\/+$/, '')}`)}`;
  const imageUrl = image.startsWith('http') ? image : `https://toolsml.com${image.startsWith('/') ? image : `/${image}`}`;
  const robotsContent = noindex
    ? (nofollow ? 'noindex, nofollow' : 'noindex, follow')
    : 'index, follow, max-image-preview:large';

  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      {!noindex && <link rel="canonical" href={normalizedUrl} />}
      
      {/* Open Graph */}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:url" content={normalizedUrl} />
      <meta property="og:site_name" content="ToolsML" />
      
      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />
      
      {/* Structured Data */}
      {structuredData && (
        <script type="application/ld+json">
          {JSON.stringify(structuredData)}
        </script>
      )}
      
      {/* Additional SEO */}
      <meta name="robots" content={robotsContent} />
      <meta name="author" content="ToolsML Editorial Team" />
    </Helmet>
  );
};

export default SEOHelmet;
