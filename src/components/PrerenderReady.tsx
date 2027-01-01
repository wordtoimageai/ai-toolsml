import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { markPageReady, isBotUserAgent, ensureCriticalContent } from '@/lib/prerender-utils';

/**
 * Component to signal when page is ready for prerendering
 * Re-signals on route changes and cleans up timers properly.
 */
export const PrerenderReady = () => {
  const location = useLocation();

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const handleLoad = () => {
      ensureCriticalContent();
      timeout = setTimeout(() => {
        markPageReady();
        if (isBotUserAgent() && import.meta.env.DEV) {
          console.log('Bot detected - page marked as ready for crawling');
        }
      }, 300);
    };

    if (document.readyState === 'complete') {
      handleLoad();
    } else {
      window.addEventListener('load', handleLoad);
    }

    return () => {
      if (timeout) clearTimeout(timeout);
      window.removeEventListener('load', handleLoad);
    };
  }, [location.pathname]);

  return null;
};

export default PrerenderReady;
