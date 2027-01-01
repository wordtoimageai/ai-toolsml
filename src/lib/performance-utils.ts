/**
 * Performance optimization utilities for Core Web Vitals improvement
 * Optimizes LCP, CLS, and FID through lazy loading, image optimization, and code splitting
 */

// Track CLS value across session
let clsValue = 0;
let clsEntries: PerformanceEntry[] = [];

/**
 * Preload critical resources for faster LCP
 * Note: Fonts and analytics preconnects are handled in index.html
 */
export const preloadCriticalResources = () => {};

/**
 * Lazy load images with Intersection Observer for better LCP
 */
export const setupLazyLoading = () => {
  if (!('IntersectionObserver' in window)) return;

  const imageObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target as HTMLImageElement;
          
          // Load the actual image
          if (img.dataset.src) {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
          }
          
          // Load srcset if available
          if (img.dataset.srcset) {
            img.srcset = img.dataset.srcset;
            img.removeAttribute('data-srcset');
          }
          
          img.classList.remove('lazy');
          img.classList.add('loaded');
          observer.unobserve(img);
        }
      });
    },
    {
      rootMargin: '50px 0px', // Start loading 50px before entering viewport
      threshold: 0.01
    }
  );

  // Observe all lazy images
  document.querySelectorAll('img[data-src], img.lazy').forEach(img => {
    imageObserver.observe(img);
  });

  return imageObserver;
};

/**
 * Reduce CLS by reserving space for dynamic content
 */
export const preventLayoutShift = () => {
  // Add aspect ratio boxes for images without dimensions
  document.querySelectorAll('img:not([width]):not([height])').forEach(img => {
    const imgElement = img as HTMLImageElement;
    if (imgElement.naturalWidth && imgElement.naturalHeight) {
      const aspectRatio = imgElement.naturalWidth / imgElement.naturalHeight;
      imgElement.style.aspectRatio = String(aspectRatio);
    }
  });

  // Ensure fonts don't cause layout shift
  if ('fonts' in document) {
    document.fonts.ready.then(() => {
      document.body.classList.add('fonts-loaded');
    });
  }
};

/**
 * Measure and report Core Web Vitals
 */
export const measureCoreWebVitals = () => {
  // Only measure in production
  if (typeof window === 'undefined') return;

  if (!('PerformanceObserver' in window)) return;

  // LCP (Largest Contentful Paint)
  try {
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1] as PerformanceEntry & { startTime: number };
      
      const lcpValue = Math.round(lastEntry.startTime);
      
      // Report to analytics if available
      reportWebVital('LCP', lcpValue);
    });
    
    lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
  } catch (e) {
    // LCP not supported
  }

  // FID (First Input Delay) - Now using INP (Interaction to Next Paint)
  try {
    const fidObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach((entry: PerformanceEntry & { processingStart?: number; startTime: number }) => {
        if (entry.processingStart) {
          const fidValue = Math.round(entry.processingStart - entry.startTime);
          reportWebVital('FID', fidValue);
        }
      });
    });
    
    fidObserver.observe({ type: 'first-input', buffered: true });
  } catch (e) {
    // FID not supported
  }

  // CLS (Cumulative Layout Shift)
  try {
    const clsObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach((entry: PerformanceEntry & { hadRecentInput?: boolean; value?: number }) => {
        if (!entry.hadRecentInput && entry.value) {
          clsValue += entry.value;
          clsEntries.push(entry);
        }
      });

      // Report final CLS value
      reportWebVital('CLS', Math.round(clsValue * 1000));
    });
    
    clsObserver.observe({ type: 'layout-shift', buffered: true });
  } catch (e) {
    // CLS not supported
  }

  // INP (Interaction to Next Paint) - New metric replacing FID
  try {
    const inpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach((entry: PerformanceEntry & { duration?: number }) => {
        if (entry.duration) {
          reportWebVital('INP', Math.round(entry.duration));
        }
      });
    });
    
    inpObserver.observe({ type: 'event', buffered: true });
  } catch (e) {
    // INP not supported
  }

  // TTFB (Time to First Byte)
  try {
    const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    if (navEntry) {
      const ttfb = Math.round(navEntry.responseStart - navEntry.requestStart);
      reportWebVital('TTFB', ttfb);
    }
  } catch (e) {
    // TTFB not available
  }
};

/**
 * Report web vital metric
 */
const reportWebVital = (name: string, value: number) => {
  // Log for debugging
  if (typeof window !== 'undefined' && (window as typeof window & { __DEV__?: boolean }).__DEV__) {
    console.log(`[Web Vital] ${name}: ${value}`);
  }

  // Send to analytics if available
  if (typeof window !== 'undefined' && (window as typeof window & { gtag?: (event: string, name: string, data: Record<string, unknown>) => void }).gtag) {
    (window as typeof window & { gtag: (event: string, name: string, data: Record<string, unknown>) => void }).gtag('event', name, {
      event_category: 'Web Vitals',
      event_label: name,
      value: value,
      non_interaction: true,
    });
  }
};

/**
 * Bundle preloading is handled by Vite's build-time modulepreload tags.
 */
export const optimizeBundleLoading = () => {};

/**
 * Service worker registration is handled once in index.html.
 */
export const setupServiceWorker = async () => {};

/**
 * Critical CSS is inlined directly in index.html.
 */
export const injectCriticalCSS = () => {};

/**
 * Optimize images for different screen sizes
 */
export const setupResponsiveImages = () => {
  const images = document.querySelectorAll('img[data-sizes]');
  
  images.forEach(img => {
    const imgElement = img as HTMLImageElement;
    const sizes = imgElement.dataset.sizes;
    
    if (sizes) {
      imgElement.sizes = sizes;
    }
  });
};

/**
 * Defer non-critical resources
 */
export const deferNonCriticalResources = () => {
  // Defer non-critical scripts
  document.querySelectorAll('script[data-defer]').forEach(script => {
    const scriptElement = script as HTMLScriptElement;
    scriptElement.defer = true;
  });

  // Load non-critical CSS asynchronously
  document.querySelectorAll('link[data-async]').forEach(link => {
    const linkElement = link as HTMLLinkElement;
    linkElement.media = 'print';
    linkElement.onload = () => {
      linkElement.media = 'all';
    };
  });
};

/**
 * Initialize all performance optimizations
 */
export const initPerformanceOptimizations = () => {
  const onDomReady = () => {
    setupLazyLoading();
    preventLayoutShift();
    setupResponsiveImages();
    deferNonCriticalResources();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onDomReady);
  } else {
    onDomReady();
  }

  if (document.readyState === 'complete') {
    measureCoreWebVitals();
  } else {
    window.addEventListener('load', () => {
      measureCoreWebVitals();
    });
  }
};

/**
 * Debounce function for scroll/resize events
 */
export const debounce = <T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: ReturnType<typeof setTimeout>;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

/**
 * Throttle function for high-frequency events
 */
export const throttle = <T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

/**
 * Request Idle Callback polyfill for non-critical tasks
 */
export const requestIdleCallback = (
  callback: () => void,
  options?: { timeout: number }
): number => {
  const win = window as Window & typeof globalThis & { requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number };
  if (win.requestIdleCallback) {
    return win.requestIdleCallback(callback, options);
  }
  
  // Fallback for browsers that don't support requestIdleCallback
  return setTimeout(callback, options?.timeout || 1) as unknown as number;
};

/**
 * Preload route for faster navigation
 */
export const preloadRoute = (path: string) => {
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = path;
  document.head.appendChild(link);
};
