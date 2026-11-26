/**
 * Wakefit Customer Analytics & Segment Engagement Tracker
 * Tracks customer session duration, active dwell time, segment usage (Sofas vs Beds, Models, Funnel steps),
 * and captured customer leads.
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface CustomerLeadInfo {
  name?: string;
  phone?: string;
  email?: string;
  city?: string;
  employee_code?: string;
  employee_name?: string;
  employee_location?: string;
}

export type SegmentType = 'category' | 'model' | 'funnel_step' | 'feature';

export interface SegmentDwellRecord {
  type: SegmentType;
  name: string;
  seconds: number;
  interactions: number;
}

export interface CustomerSessionSnapshot {
  sessionId: string;
  visitorId: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  customerCity?: string;
  totalDurationSeconds: number;
  activeDwellSeconds: number;
  primarySegment: 'sofa' | 'bed';
  deviceType: 'mobile' | 'desktop' | 'tablet';
  browser: string;
  os: string;
  referrer: string;
  modelsViewed: string[];
  visualizationsCount: number;
  downloadsCount: number;
  segmentDurations: Record<string, SegmentDwellRecord>;
  startedAt: string;
  lastActiveAt: string;
}

export class AnalyticsTracker {
  private _visitorId: string = '';
  private _sessionId: string = '';
  private _deviceType: 'mobile' | 'desktop' | 'tablet' = 'desktop';
  private _browser: string = 'Unknown';
  private _os: string = 'Unknown';
  private _referrer: string = '';
  private _landingPage: string = '';

  private _customerInfo: CustomerLeadInfo = {};
  private _primarySegment: 'sofa' | 'bed' = 'sofa';
  private _modelsViewed: Set<string> = new Set();
  private _visualizationsCount: number = 0;
  private _downloadsCount: number = 0;

  // Active time tracking
  private _sessionStartTime: number = Date.now();
  private _lastActiveTick: number = Date.now();
  private _totalSeconds: number = 0;
  private _activeDwellSeconds: number = 0;
  private _isTabVisible: boolean = true;

  // Active segment timers
  private _activeCategory: 'sofa' | 'bed' = 'sofa';
  private _activeModel: string = '';
  private _activeFunnelStep: string = 'step_1_room';
  private _isDimensionsActive: boolean = false;

  // Cumulative segment records
  private _segmentDurations: Map<string, SegmentDwellRecord> = new Map();

  private _heartbeatInterval: any = null;
  private _isInitialized: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this._init();
    }
  }

  private _init() {
    if (this._isInitialized) return;
    this._isInitialized = true;

    // 1. Get or generate persistent Visitor ID
    try {
      let vid = localStorage.getItem('wakefit_visitor_id');
      if (!vid) {
        vid = 'wf_vis_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now().toString(36);
        localStorage.setItem('wakefit_visitor_id', vid);
      }
      this._visitorId = vid;

      // 2. Get or generate Session ID (fresh for each browser tab/session)
      let sid = sessionStorage.getItem('wakefit_session_id');
      if (!sid) {
        sid = 'wf_sess_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36);
        sessionStorage.setItem('wakefit_session_id', sid);
      }
      this._sessionId = sid;

      // Load existing saved customer lead info if previously captured
      const savedLead = localStorage.getItem('wakefit_customer_lead');
      const savedPhone = localStorage.getItem('wakefit_auth_phone');
      const savedName = localStorage.getItem('wakefit_auth_name');
      const savedEmpCode = localStorage.getItem('wakefit_auth_emp_code');
      const savedEmpName = localStorage.getItem('wakefit_auth_emp_name');
      const savedEmpLocation = localStorage.getItem('wakefit_auth_emp_location');

      if (savedLead) {
        try {
          this._customerInfo = JSON.parse(savedLead);
        } catch { }
      }
      if (savedPhone && !this._customerInfo.phone) {
        this._customerInfo.phone = savedPhone;
      }
      if (savedName && !this._customerInfo.name) {
        this._customerInfo.name = savedName;
      }
      if (savedEmpCode && !this._customerInfo.employee_code) {
        this._customerInfo.employee_code = savedEmpCode;
      }
      if (savedEmpName && !this._customerInfo.employee_name) {
        this._customerInfo.employee_name = savedEmpName;
      }
      if (savedEmpLocation && !this._customerInfo.employee_location) {
        this._customerInfo.employee_location = savedEmpLocation;
      }
    } catch {
      this._visitorId = 'wf_vis_temp_' + Date.now();
      this._sessionId = 'wf_sess_temp_' + Date.now();
    }

    // 3. Environment detection
    this._detectEnvironment();

    // 4. Listen for visibility changes (tab active/hidden)
    document.addEventListener('visibilitychange', () => {
      this._handleVisibilityChange();
    });

    // 5. Periodic Heartbeat flush (every 20s)
    this._heartbeatInterval = setInterval(() => {
      this._tick(20);
      this._flush();
    }, 20000);

    // 6. Ensure exit flush on page unload
    window.addEventListener('beforeunload', () => {
      this._tick();
      this._flush(true);
    });

    window.addEventListener('pagehide', () => {
      this._tick();
      this._flush(true);
    });

    // Initial registration flush
    this._flush();
  }

  private _detectEnvironment() {
    if (typeof window === 'undefined') return;
    const ua = navigator.userAgent;

    // Device
    if (/tablet|ipad|playbook|silk/i.test(ua)) {
      this._deviceType = 'tablet';
    } else if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) {
      this._deviceType = 'mobile';
    } else {
      this._deviceType = 'desktop';
    }

    // Browser
    if (/edg/i.test(ua)) this._browser = 'Edge';
    else if (/chrome|crios/i.test(ua)) this._browser = 'Chrome';
    else if (/firefox|fxios/i.test(ua)) this._browser = 'Firefox';
    else if (/safari/i.test(ua)) this._browser = 'Safari';
    else this._browser = 'Other Browser';

    // OS
    if (/windows/i.test(ua)) this._os = 'Windows';
    else if (/macintosh|mac os x/i.test(ua)) this._os = 'macOS';
    else if (/android/i.test(ua)) this._os = 'Android';
    else if (/iphone|ipad|ipod/i.test(ua)) this._os = 'iOS';
    else if (/linux/i.test(ua)) this._os = 'Linux';
    else this._os = 'Other OS';

    this._referrer = document.referrer || 'Direct Visit';
    this._landingPage = window.location.href;
  }

  private _handleVisibilityChange() {
    const isVisible = document.visibilityState === 'visible';
    if (this._isTabVisible && !isVisible) {
      // Transitioning from visible to hidden: add dwell time up to now
      this._tick();
      this._isTabVisible = false;
      this._flush(true);
    } else if (!this._isTabVisible && isVisible) {
      // Transitioning from hidden to visible
      this._lastActiveTick = Date.now();
      this._isTabVisible = true;
    }
  }

  /**
   * Ticks elapsed time and attributes it to currently active segments.
   */
  private _tick(forcedSeconds?: number) {
    const now = Date.now();
    const elapsedSeconds = forcedSeconds ?? Math.max(1, Math.round((now - this._lastActiveTick) / 1000));
    this._lastActiveTick = now;

    this._totalSeconds += elapsedSeconds;

    // Only count active dwell if user has tab in foreground
    if (this._isTabVisible) {
      this._activeDwellSeconds += elapsedSeconds;

      // 1. Attribute to Active Category ('sofa' vs 'bed')
      this._addSegmentDuration('category', this._activeCategory, elapsedSeconds);

      // 2. Attribute to Active Model (e.g. 'Amoeba')
      if (this._activeModel) {
        this._addSegmentDuration('model', this._activeModel, elapsedSeconds);
      }

      // 3. Attribute to Funnel Step (e.g. 'step_2_furniture')
      if (this._activeFunnelStep) {
        this._addSegmentDuration('funnel_step', this._activeFunnelStep, elapsedSeconds);
      }

      // 4. Attribute to Dimensions Feature if currently toggled ON
      if (this._isDimensionsActive) {
        this._addSegmentDuration('feature', 'dimensions_overlay', elapsedSeconds);
      }
    }
  }

  private _addSegmentDuration(type: SegmentType, name: string, seconds: number, interactionDelta: number = 0) {
    if (!name) return;
    const key = `${type}:${name}`;
    const existing = this._segmentDurations.get(key) || {
      type,
      name,
      seconds: 0,
      interactions: 0
    };

    existing.seconds += seconds;
    existing.interactions += interactionDelta;
    this._segmentDurations.set(key, existing);
  }

  // =========================================================================
  // PUBLIC TRACKING API
  // =========================================================================

  /**
   * Tracks customer switching between Sofa and Bed studio modes.
   */
  public setCategory(category: 'sofa' | 'bed') {
    this._tick();
    this._activeCategory = category;
    this._primarySegment = category;
    this._addSegmentDuration('category', category, 0, 1);
    this.trackEvent('switch_category', 'category', category);
  }

  /**
   * Tracks customer viewing or selecting a furniture model.
   */
  public setModel(modelName: string) {
    if (!modelName) return;
    this._tick();
    this._activeModel = modelName;
    this._modelsViewed.add(modelName);
    this._addSegmentDuration('model', modelName, 0, 1);
    this.trackEvent('view_model', 'model', modelName);
  }

  /**
   * Tracks customer moving through Visualizer steps (1: Upload, 2: Select, 3: Result).
   */
  public setFunnelStep(step: number | string) {
    this._tick();
    const stepName = typeof step === 'number'
      ? (step === 1 ? 'room_upload' : step === 2 ? 'furniture_selection' : 'result_viewer')
      : step;

    this._activeFunnelStep = stepName;
    this._addSegmentDuration('funnel_step', stepName, 0, 1);
    this.trackEvent('step_navigate', 'funnel_step', stepName);
  }

  /**
   * Tracks architectural dimension toggle state.
   */
  public setDimensionsVisible(visible: boolean) {
    this._tick();
    this._isDimensionsActive = visible;
    if (visible) {
      this._addSegmentDuration('feature', 'dimensions_overlay', 0, 1);
      this.trackEvent('toggle_dimensions_on', 'feature', 'dimensions_overlay');
    }
  }

  /**
   * Tracks visualization generation event.
   */
  public trackVisualizationGenerated(modelName?: string) {
    this._visualizationsCount += 1;
    this.trackEvent('generate_visualization', 'model', modelName || this._activeModel, {
      category: this._activeCategory,
      visualizationsCount: this._visualizationsCount
    });
    this._flush();
  }

  /**
   * Tracks download event (e.g. blueprint or staged image).
   */
  public trackDownload(type: string = 'standard_image') {
    this._downloadsCount += 1;
    this.trackEvent('download_image', 'feature', type, {
      downloadsCount: this._downloadsCount
    });
    this._flush();
  }

  /**
   * Captures customer lead information (Name, WhatsApp/Phone, Email, City).
   * Binds their identity to their active analytics session and dwell time history.
   */
  public identifyCustomer(lead: CustomerLeadInfo) {
    this._customerInfo = {
      ...this._customerInfo,
      ...lead
    };

    try {
      localStorage.setItem('wakefit_customer_lead', JSON.stringify(this._customerInfo));
      if (lead.phone) {
        localStorage.setItem('wakefit_auth_phone', lead.phone);
      }
      if (lead.name) {
        localStorage.setItem('wakefit_auth_name', lead.name);
      }
      if (lead.employee_code) {
        localStorage.setItem('wakefit_auth_emp_code', lead.employee_code);
      }
      if (lead.employee_name) {
        localStorage.setItem('wakefit_auth_emp_name', lead.employee_name);
      }
      if (lead.employee_location) {
        localStorage.setItem('wakefit_auth_emp_location', lead.employee_location);
      }
    } catch { }

    const primaryIdentifier = lead.phone || lead.name || 'Anonymous';
    this.trackEvent('customer_identified', 'customer', primaryIdentifier, lead);

    // Immediate Direct Supabase Upsert
    if (isSupabaseConfigured && supabase) {
      Promise.resolve(
        supabase.from('customer_sessions').upsert({
          session_id: this._sessionId,
          visitor_id: this._visitorId,
          customer_phone: lead.phone || this._customerInfo.phone || null,
          customer_name: lead.name || this._customerInfo.name || 'Wakefit Customer',
          customer_email: lead.email || this._customerInfo.email || null,
          customer_city: lead.city || this._customerInfo.city || null,
          employee_code: lead.employee_code || this._customerInfo.employee_code || null,
          employee_name: lead.employee_name || this._customerInfo.employee_name || null,
          employee_location: lead.employee_location || this._customerInfo.employee_location || null,
          primary_segment: this._primarySegment,
          total_duration_seconds: this._totalSeconds,
          active_dwell_seconds: this._activeDwellSeconds,
          device_type: this._deviceType,
          browser: this._browser,
          os: this._os,
          models_viewed: Array.from(this._modelsViewed),
          visualizations_count: this._visualizationsCount,
          downloads_count: this._downloadsCount,
          last_active_at: new Date().toISOString()
        }, { onConflict: 'session_id' })
      ).catch(() => {});
    }

    this._flush(false);
  }

  public getCustomerPhone(): string | null {
    return this._customerInfo.phone || null;
  }

  public clearCustomerAuth() {
    this._customerInfo = {};
    try {
      localStorage.removeItem('wakefit_customer_lead');
      localStorage.removeItem('wakefit_auth_phone');
      localStorage.removeItem('wakefit_auth_name');
      localStorage.removeItem('wakefit_auth_emp_code');
      localStorage.removeItem('wakefit_auth_emp_name');
      localStorage.removeItem('wakefit_auth_emp_location');
    } catch { }
    this._flush(true);
  }

  /**
   * Logs a discrete customer event.
   */
  public trackEvent(eventName: string, segmentType?: string, segmentName?: string, metadata: Record<string, any> = {}) {
    if (typeof window === 'undefined') return;

    const payload = {
      session_id: this._sessionId,
      visitor_id: this._visitorId,
      event_name: eventName,
      segment_type: segmentType,
      segment_name: segmentName,
      metadata: {
        ...metadata,
        primary_segment: this._primarySegment,
        active_model: this._activeModel,
        time_in_session_sec: this._totalSeconds
      },
      created_at: new Date().toISOString()
    };

    // 1. Direct Supabase Event insert if configured
    if (isSupabaseConfigured && supabase) {
      supabase.from('customer_events').insert([payload]).then(({ error }) => {
        if (error) console.debug('[Analytics] Event insert err:', error.message);
      });
    }

    // 2. Local snapshot storage for offline/testing admin review
    this._recordLocalEvent(eventName, payload);
  }

  /**
   * Flushes current session dwell time and segment records to Supabase / Backend API.
   */
  private async _flush(useBeacon = false) {
    if (typeof window === 'undefined' || !this._sessionId) return;

    const segmentsArray = Array.from(this._segmentDurations.values()).map(s => ({
      type: s.type,
      name: s.name,
      seconds: s.seconds,
      interactions: s.interactions
    }));

    const resolvedPhone = this._customerInfo.phone || (typeof window !== 'undefined' ? localStorage.getItem('wakefit_auth_phone') : null) || null;
    const resolvedName = this._customerInfo.name || (typeof window !== 'undefined' ? localStorage.getItem('wakefit_auth_name') : null) || null;
    const resolvedEmpCode = this._customerInfo.employee_code || (typeof window !== 'undefined' ? localStorage.getItem('wakefit_auth_emp_code') : null) || null;
    const resolvedEmpName = this._customerInfo.employee_name || (typeof window !== 'undefined' ? localStorage.getItem('wakefit_auth_emp_name') : null) || null;
    const resolvedEmpLocation = this._customerInfo.employee_location || (typeof window !== 'undefined' ? localStorage.getItem('wakefit_auth_emp_location') : null) || null;

    const sessionPayload = {
      session_id: this._sessionId,
      visitor_id: this._visitorId,
      customer_name: resolvedName,
      customer_phone: resolvedPhone,
      customer_email: this._customerInfo.email || null,
      customer_city: this._customerInfo.city || null,
      employee_code: resolvedEmpCode,
      employee_name: resolvedEmpName,
      employee_location: resolvedEmpLocation,
      total_duration_seconds: this._totalSeconds,
      active_dwell_seconds: this._activeDwellSeconds,
      primary_segment: this._primarySegment,
      device_type: this._deviceType,
      browser: this._browser,
      os: this._os,
      referrer: this._referrer,
      landing_page: this._landingPage,
      models_viewed: Array.from(this._modelsViewed),
      visualizations_count: this._visualizationsCount,
      downloads_count: this._downloadsCount,
      segments: segmentsArray,
      last_active_at: new Date().toISOString()
    };

    // 1. Save local snapshot so admin panel always has immediate real-time analytics
    this._saveLocalSessionSnapshot(sessionPayload);

    // 2. Persist to server API (/api/analytics) via fetch with keepalive
    if (typeof fetch !== 'undefined') {
      try {
        fetch('/api/analytics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sessionPayload),
          keepalive: true
        }).catch(() => {
          // Silent catch for background telemetry
        });
      } catch { }
    }

    // 3. Send via Beacon on unload for maximum reliability
    if (useBeacon && typeof navigator !== 'undefined' && navigator.sendBeacon) {
      try {
        const blob = new Blob([JSON.stringify(sessionPayload)], { type: 'application/json' });
        navigator.sendBeacon('/api/analytics', blob);
      } catch { }
    }

    // 4. Sync to Supabase directly if configured (with graceful fallback)
    if (isSupabaseConfigured && supabase) {
      try {
        // Upsert session
        Promise.resolve(
          supabase.from('customer_sessions').upsert({
            session_id: sessionPayload.session_id,
            visitor_id: sessionPayload.visitor_id,
            customer_name: sessionPayload.customer_name,
            customer_phone: sessionPayload.customer_phone,
            customer_email: sessionPayload.customer_email,
            customer_city: sessionPayload.customer_city,
            employee_code: sessionPayload.employee_code,
            employee_name: sessionPayload.employee_name,
            employee_location: sessionPayload.employee_location,
            total_duration_seconds: sessionPayload.total_duration_seconds,
            active_dwell_seconds: sessionPayload.active_dwell_seconds,
            primary_segment: sessionPayload.primary_segment,
            device_type: sessionPayload.device_type,
            browser: sessionPayload.browser,
            os: sessionPayload.os,
            referrer: sessionPayload.referrer,
            landing_page: sessionPayload.landing_page,
            models_viewed: sessionPayload.models_viewed,
            visualizations_count: sessionPayload.visualizations_count,
            downloads_count: sessionPayload.downloads_count,
            last_active_at: sessionPayload.last_active_at
          }, { onConflict: 'session_id' })
        ).catch(() => {});

        // Upsert each segment duration
        for (const seg of segmentsArray) {
          Promise.resolve(
            supabase.from('customer_segment_durations').upsert({
              session_id: this._sessionId,
              visitor_id: this._visitorId,
              segment_type: seg.type,
              segment_name: seg.name,
              duration_seconds: seg.seconds,
              interactions_count: seg.interactions,
              last_active_at: new Date().toISOString()
            }, { onConflict: 'session_id,segment_type,segment_name' })
          ).catch(() => {});
        }
      } catch {
        // Graceful fallback when remote tables are not yet migrated
      }
    }
  }

  // =========================================================================
  // LOCAL CACHE & REPORTING HELPERS (Ensures Admin works seamlessly offline/local)
  // =========================================================================

  private _saveLocalSessionSnapshot(session: any) {
    try {
      const existingRaw = localStorage.getItem('wakefit_analytics_sessions');
      let sessions: any[] = existingRaw ? JSON.parse(existingRaw) : [];

      const idx = sessions.findIndex((s) => s.session_id === session.session_id);
      if (idx >= 0) {
        sessions[idx] = session;
      } else {
        sessions.unshift(session);
      }

      // Keep up to 100 recent sessions in localStorage
      if (sessions.length > 100) sessions = sessions.slice(0, 100);
      localStorage.setItem('wakefit_analytics_sessions', JSON.stringify(sessions));
    } catch { }
  }

  private _recordLocalEvent(name: string, payload: any) {
    try {
      const existingRaw = localStorage.getItem('wakefit_analytics_events');
      let events: any[] = existingRaw ? JSON.parse(existingRaw) : [];
      events.unshift(payload);
      if (events.length > 150) events = events.slice(0, 150);
      localStorage.setItem('wakefit_analytics_events', JSON.stringify(events));
    } catch { }
  }

  public getSessionId(): string {
    return this._sessionId;
  }

  public getVisitorId(): string {
    return this._visitorId;
  }

  public getCustomerInfo(): CustomerLeadInfo {
    return this._customerInfo;
  }

  public getTotalSeconds(): number {
    return this._totalSeconds;
  }

  public getActiveDwellSeconds(): number {
    return this._activeDwellSeconds;
  }

  /**
   * Retrieves aggregated analytics snapshot from local cache + live data.
   */
  public static getLocalAnalyticsSummary(): {
    totalSessions: number;
    totalDwellMinutes: number;
    avgSessionSeconds: number;
    sofaTimeSeconds: number;
    bedTimeSeconds: number;
    sofaPct: number;
    bedPct: number;
    topModels: { name: string; type: string; seconds: number; formattedTime: string; percentage: number }[];
    topFunnelSteps: { name: string; type: string; seconds: number; formattedTime: string }[];
    recentSessions: any[];
    leads: any[];
  } {
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem('wakefit_analytics_sessions') : null;
      const sessions: any[] = raw ? JSON.parse(raw) : [];

      let totalSec = 0;
      let sofaSec = 0;
      let bedSec = 0;
      const modelMap = new Map<string, number>();
      const stepMap = new Map<string, number>();
      const leads: any[] = [];

      for (const s of sessions) {
        totalSec += s.total_duration_seconds || 0;

        if (s.customer_name || s.customer_phone || s.customer_email) {
          leads.push(s);
        }

        const segments: any[] = s.segments || [];
        for (const seg of segments) {
          if (seg.type === 'category') {
            if (seg.name === 'sofa') sofaSec += seg.seconds || 0;
            if (seg.name === 'bed') bedSec += seg.seconds || 0;
          } else if (seg.type === 'model') {
            const current = modelMap.get(seg.name) || 0;
            modelMap.set(seg.name, current + (seg.seconds || 0));
          } else if (seg.type === 'funnel_step') {
            const current = stepMap.get(seg.name) || 0;
            stepMap.set(seg.name, current + (seg.seconds || 0));
          }
        }
      }

      const totalCatSec = (sofaSec + bedSec) || 1;
      const sofaPct = Math.round((sofaSec / totalCatSec) * 100);
      const bedPct = 100 - sofaPct;

      const topModels = Array.from(modelMap.entries())
        .map(([name, sec]) => ({
          name,
          type: 'model',
          seconds: sec,
          formattedTime: formatDuration(sec),
          percentage: totalSec > 0 ? Math.round((sec / totalSec) * 100) : 0
        }))
        .sort((a, b) => b.seconds - a.seconds)
        .slice(0, 8);

      const topFunnelSteps = Array.from(stepMap.entries())
        .map(([name, sec]) => ({
          name,
          type: 'funnel_step',
          seconds: sec,
          formattedTime: formatDuration(sec)
        }))
        .sort((a, b) => b.seconds - a.seconds);

      return {
        totalSessions: sessions.length,
        totalDwellMinutes: Math.round(totalSec / 60),
        avgSessionSeconds: sessions.length > 0 ? Math.round(totalSec / sessions.length) : 0,
        sofaTimeSeconds: sofaSec,
        bedTimeSeconds: bedSec,
        sofaPct,
        bedPct,
        topModels,
        topFunnelSteps,
        recentSessions: sessions,
        leads
      };
    } catch {
      return {
        totalSessions: 0,
        totalDwellMinutes: 0,
        avgSessionSeconds: 0,
        sofaTimeSeconds: 0,
        bedTimeSeconds: 0,
        sofaPct: 75,
        bedPct: 25,
        topModels: [],
        topFunnelSteps: [],
        recentSessions: [],
        leads: []
      };
    }
  }
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  if (m < 60) return `${m}m ${s}s`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return `${h}h ${remM}m`;
}

// Global Singleton Export
export const analyticsTracker = new AnalyticsTracker();
