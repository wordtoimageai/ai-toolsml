import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

interface PrivacyAwareAnalyticsEvent {
  event_type: string;
  event_data?: Record<string, any>;
  tool_id?: string;
}

// Session and User Agent helpers with privacy considerations
const getSessionId = (): string => {
  let sessionId = sessionStorage.getItem('analytics_session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('analytics_session_id', sessionId);
  }
  return sessionId;
};

const getMinimalUserAgent = (): string => {
  const ua = navigator.userAgent;
  // Extract only browser name and major version for minimal fingerprinting
  const match = ua.match(/(Chrome|Firefox|Safari|Edge)\/(\d+)/);
  return match ? `${match[1]}/${match[2]}` : 'Unknown';
};

// Deep sanitize event data to remove PII from nested objects
const sanitizeEventData = (data?: Record<string, any>): Record<string, any> | undefined => {
  if (!data) return undefined;
  
  const piiFields = [
    'email', 'phone', 'address', 'full_name', 'password', 'credit_card',
    'ssn', 'social_security', 'creditCard', 'cardNumber', 'cvv', 'cvc',
    'firstName', 'lastName', 'name', 'phoneNumber', 'zipCode', 'postalCode',
    'dateOfBirth', 'dob', 'ip', 'ipAddress'
  ];
  
  const deepSanitize = (obj: any): any => {
    if (obj === null || obj === undefined) return obj;
    
    // Handle arrays
    if (Array.isArray(obj)) {
      return obj.map(item => deepSanitize(item));
    }
    
    // Handle objects
    if (typeof obj === 'object') {
      const sanitized: Record<string, any> = {};
      
      for (const [key, value] of Object.entries(obj)) {
        // Skip PII fields (case-insensitive check)
        if (piiFields.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
          continue;
        }
        
        // Recursively sanitize nested objects
        sanitized[key] = deepSanitize(value);
      }
      
      return sanitized;
    }
    
    return obj;
  };
  
  return deepSanitize(data);
};

export const usePrivacyAnalytics = () => {
  const { isAuthenticated, profile, user } = useAuth();
  const [privacyPreferences, setPrivacyPreferences] = useState({
    analytics_consent: true,
    marketing_consent: false,
    data_retention_months: 12,
    opt_out_analytics: false
  });

  // Update privacy preferences when profile changes
  useEffect(() => {
    if (profile?.privacy_preferences) {
      setPrivacyPreferences(profile.privacy_preferences);
    }
  }, [profile]);

  // Listen for privacy preference changes
  useEffect(() => {
    const handlePrivacyChange = (event: CustomEvent) => {
      setPrivacyPreferences(event.detail);
    };

    window.addEventListener('privacyPreferencesChanged', handlePrivacyChange as EventListener);
    return () => {
      window.removeEventListener('privacyPreferencesChanged', handlePrivacyChange as EventListener);
    };
  }, []);

  const shouldTrack = useCallback((): boolean => {
    // Check localStorage for anonymous users
    const localConsent = localStorage.getItem('privacy_consent');
    const localOptOut = localStorage.getItem('privacy_opt_out_analytics');
    
    if (!isAuthenticated) {
      return localConsent === 'true' && localOptOut !== 'true';
    }

    // For authenticated users, use profile preferences
    return privacyPreferences.analytics_consent && !privacyPreferences.opt_out_analytics;
  }, [isAuthenticated, privacyPreferences]);

  const trackEvent = useCallback(async ({ event_type, event_data, tool_id }: PrivacyAwareAnalyticsEvent) => {
    // Only track events for authenticated users (RLS policy requires user_id = auth.uid())
    if (!isAuthenticated || !user?.id) {
      if (import.meta.env.DEV) {
        console.log('[Privacy] Analytics tracking skipped: user not authenticated');
      }
      return;
    }

    if (!shouldTrack()) {
      console.log('[Privacy] Analytics tracking blocked by user preferences');
      return;
    }

    // Validate event_type against allowed values (server enforces CHECK constraint)
    const validEventTypes = ['page_view', 'tool_view', 'tool_visit', 'search', 'conversion', 'feature_usage'];
    if (!validEventTypes.includes(event_type)) {
      if (import.meta.env.DEV) {
        console.warn('[Privacy] Invalid event type:', event_type);
      }
      return;
    }

    try {
      // Deep sanitize event data to remove PII from all nested objects
      const sanitizedData = sanitizeEventData(event_data);

      const eventPayload = {
        event_type,
        event_data: sanitizedData,
        tool_id,
        user_id: user.id, // Required: must match auth.uid()
        session_id: getSessionId(),
        user_agent: getMinimalUserAgent(),
        ip_address: null, // We don't collect IP addresses for privacy
        created_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('analytics_events')
        .insert([eventPayload]);

      if (error && import.meta.env.DEV) {
        console.error('Analytics tracking error:', error);
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Failed to track event:', error);
      }
    }
  }, [shouldTrack, isAuthenticated, user?.id]);

  const trackPageView = useCallback((pageName: string, additionalData?: Record<string, any>) => {
    return trackEvent({
      event_type: 'page_view',
      event_data: {
        page: pageName,
        timestamp: Date.now(),
        ...additionalData
      }
    });
  }, [trackEvent]);

  const trackToolView = useCallback((toolId: string, toolName: string, additionalData?: Record<string, any>) => {
    return trackEvent({
      event_type: 'tool_view',
      tool_id: toolId,
      event_data: {
        tool_name: toolName,
        timestamp: Date.now(),
        ...additionalData
      }
    });
  }, [trackEvent]);

  const trackToolVisit = useCallback((toolId: string, toolName: string, url: string) => {
    let destinationDomain = '';
    try {
      destinationDomain = new URL(url).hostname;
    } catch {
      destinationDomain = '';
    }
    return trackEvent({
      event_type: 'tool_visit',
      tool_id: toolId,
      event_data: {
        tool_name: toolName,
        destination_domain: destinationDomain, // Only track domain, not full URL
        timestamp: Date.now()
      }
    });
  }, [trackEvent]);

  const trackSearch = useCallback((query: string, resultCount: number, filters?: Record<string, any>) => {
    return trackEvent({
      event_type: 'search',
      event_data: {
        query_length: query.length, // Track query length instead of actual query for privacy
        result_count: resultCount,
        has_filters: !!filters && Object.keys(filters).length > 0,
        timestamp: Date.now()
      }
    });
  }, [trackEvent]);

  const trackConversion = useCallback((conversionType: string, value?: number, additionalData?: Record<string, any>) => {
    return trackEvent({
      event_type: 'conversion',
      event_data: {
        conversion_type: conversionType,
        value,
        timestamp: Date.now(),
        ...additionalData
      }
    });
  }, [trackEvent]);

  const trackFeatureUsage = useCallback((featureName: string, additionalData?: Record<string, any>) => {
    return trackEvent({
      event_type: 'feature_usage',
      event_data: {
        feature: featureName,
        timestamp: Date.now(),
        ...additionalData
      }
    });
  }, [trackEvent]);

  return {
    trackEvent,
    trackPageView,
    trackToolView,
    trackToolVisit,
    trackSearch,
    trackConversion,
    trackFeatureUsage,
    shouldTrack: shouldTrack(),
    privacyPreferences
  };
};

// Hook for automatic page tracking with privacy respect
export const usePrivacyPageTracking = (pageName: string, additionalData?: Record<string, any>) => {
  const { trackPageView } = usePrivacyAnalytics();

  useEffect(() => {
    trackPageView(pageName, additionalData);
  }, [pageName, trackPageView]);
};