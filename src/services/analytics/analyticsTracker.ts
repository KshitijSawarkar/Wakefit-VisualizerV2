/**
 * Wakefit Customer Analytics & Segment Engagement Tracker
 * Tracks customer session duration, active dwell time, segment usage (Sofas vs Beds, Models, Funnel steps),
 * and captured customer leads.
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface CustomerLeadInfo {
  name?: string;
  phone?: string;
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
  totalTimeFormatted: string;
  primarySegment: 'sofa' | 'bed';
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
  private _isTabVisible: boolean = true;

  // Active segment timers
  private _activeCategory: 'sofa' | 'bed' = 'sofa';
  private _activeModel: string = '';
  private _activeFunnelStep: string = 'step_1_room';
  private _isDimensionsActive: boolean = false;

  // Cumulative segment records
  private _segmentDurations: Map<string, SegmentDwellRecord> = new Map();

  private _pendingEvents: any[] = [];
  private _hasSyncedAuthEvent: boolean = false;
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

      // 2. Get or generate Session ID (v2 ensures old multi-customer tabs rotate cleanly)
      let sid = sessionStorage.getItem('wakefit_session_id');
      const sessionVersion = sessionStorage.getItem('wakefit_session_v');
      const ownerPhone = sessionStorage.getItem('wakefit_session_owner_phone') || '';
      const savedPhone = (localStorage.getItem('wakefit_auth_phone') || '').replace(/\D/g, '').slice(-10);

      let needsFreshSession = !sid || sessionVersion !== '2';
      if (!needsFreshSession && ownerPhone && savedPhone && ownerPhone !== savedPhone) {
        needsFreshSession = true;
      }
      if (!needsFreshSession && ownerPhone && !savedPhone) {
        // Previous customer signed out without rotating sessionStorage
        needsFreshSession = true;
      }

      if (needsFreshSession) {
        sid = 'wf_sess2_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36);
        sessionStorage.setItem('wakefit_session_id', sid);
        sessionStorage.setItem('wakefit_session_v', '2');
        if (savedPhone) {
          sessionStorage.setItem('wakefit_session_owner_phone', savedPhone);
        } else {
          sessionStorage.removeItem('wakefit_session_owner_phone');
        }
      } else if (savedPhone && !ownerPhone) {
        sessionStorage.setItem('wakefit_session_owner_phone', savedPhone);
      }
      this._sessionId = sid || ('wf_sess2_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36));

      // Load existing saved customer lead info if previously captured
      const savedLead = localStorage.getItem('wakefit_customer_lead');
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

    // 4. Listen for visibility changes (tab active/hidden) to pause/resume in-memory dwell clock
    document.addEventListener('visibilitychange', () => {
      this._handleVisibilityChange();
    });

    // Event-based analytics: zero periodic 20s timers or unvisualized backend writes.
    // Session metrics accumulate locally and persist to Supabase only when a visualization occurs.
  }

  private _detectEnvironment() {
    if (typeof window === 'undefined') return;
    this._referrer = document.referrer || 'Direct Visit';
    this._landingPage = window.location.href;
  }

  private _handleVisibilityChange() {
    const isVisible = document.visibilityState === 'visible';
    if (this._isTabVisible && !isVisible) {
      // Transitioning from visible to hidden: record elapsed dwell locally without hitting backend
      this._tick();
      this._isTabVisible = false;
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
   * Tracks customer viewing or selecting a furniture model for dwell timing.
   * Only models actually visualized are added to `models_viewed` inside trackVisualizationGenerated.
   */
  public setModel(modelName: string) {
    if (!modelName) return;
    this._tick();
    this._activeModel = modelName;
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
   * Tracks visualization generation event — records the visualized model and persists to Supabase.
   */
  public trackVisualizationGenerated(modelName?: string) {
    this._tick();
    this._visualizationsCount += 1;
    const visualizedModel = (modelName || this._activeModel || '').trim();
    if (visualizedModel) {
      this._modelsViewed.add(visualizedModel);
    }
    this.trackEvent('generate_visualization', 'model', visualizedModel, {
      category: this._activeCategory,
      visualizationsCount: this._visualizationsCount
    });
    this._flush(true);
  }

  /**
   * Tracks download event (only persists to Supabase if a visualization occurred in this session).
   */
  public trackDownload(type: string = 'standard_image') {
    this._downloadsCount += 1;
    this.trackEvent('download_image', 'feature', type, {
      downloadsCount: this._downloadsCount
    });
    if (this._visualizationsCount > 0) {
      this._flush(true);
    }
  }

  private _startFreshSession() {
    this._totalSeconds = 0;
    this._sessionStartTime = Date.now();
    this._lastActiveTick = Date.now();
    this._visualizationsCount = 0;
    this._downloadsCount = 0;
    this._modelsViewed.clear();
    this._segmentDurations.clear();
    this._pendingEvents = [];
    this._hasSyncedAuthEvent = false;

    try {
      const sid = 'wf_sess2_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36);
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('wakefit_session_id', sid);
        sessionStorage.setItem('wakefit_session_v', '2');
        sessionStorage.removeItem('wakefit_session_owner_phone');
      }
      this._sessionId = sid || ('wf_sess2_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36));
    } catch {
      this._sessionId = 'wf_sess2_temp_' + Date.now();
    }
  }

  /**
   * Ensures a brand-new session_id is active whenever the incoming mobile number
   * belongs to a different customer than the active session's owner.
   */
  public ensureCustomerSession(phone?: string) {
    const normalizePhone = (p?: string | null) => (p ? String(p).replace(/\D/g, '').slice(-10) : '');
    const incomingPhone = normalizePhone(phone);
    if (!incomingPhone) return;

    const ownerPhone = normalizePhone(
      (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('wakefit_session_owner_phone') : '') ||
      this._customerInfo.phone ||
      (typeof localStorage !== 'undefined' ? localStorage.getItem('wakefit_auth_phone') : '')
    );

    if (ownerPhone && ownerPhone !== incomingPhone) {
      this._startFreshSession();
      this._customerInfo = {};
    }

    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('wakefit_session_owner_phone', incomingPhone);
      }
    } catch { }
  }

  /**
   * Captures customer lead information (Name, WhatsApp/Phone).
   * Rotates to a fresh session_id whenever switching to a different customer mobile number
   * so two customers on the same device/tab are never merged into one analytics row.
   */
  public identifyCustomer(lead: CustomerLeadInfo) {
    this.ensureCustomerSession(lead.phone);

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

    // Only persist to Supabase if a visualization has already occurred in this session
    if (this._visualizationsCount > 0) {
      this._flush(true);
    }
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
    // Rotate session immediately so the next customer gets an isolated session_id
    this._startFreshSession();
  }

  /**
   * Logs a discrete customer event locally and buffers it for persistence upon visualization.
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

    // Buffer event in memory (persisted to Supabase when a visualization happens)
    this._pendingEvents.push(payload);
    if (this._pendingEvents.length > 30) {
      this._pendingEvents = this._pendingEvents.slice(-30);
    }

    // Local snapshot storage for offline/testing admin review
    this._recordLocalEvent(eventName, payload);

    // If a visualization has already happened, persist high-value post-visualization events immediately
    const postVisEvents = new Set([
      'satisfaction_feedback',
      'lead_form_submitted',
      'whatsapp_image_sent',
      'whatsapp_share_native'
    ]);
    if (this._visualizationsCount > 0 && postVisEvents.has(eventName)) {
      this._flush(true);
    }
  }

  /**
   * Persists current session dwell time, segment records, and buffered events to Supabase
   * ONLY when a visualization has occurred (single write path — zero duplicate writes).
   */
  private async _flush(allowPersist = false) {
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

    const eventsToPersist = this._pendingEvents.splice(0, this._pendingEvents.length);
    const shouldIncludeAuthEvent = Boolean(resolvedEmpCode && !this._hasSyncedAuthEvent);

    const sessionPayload = {
      session_id: this._sessionId,
      visitor_id: this._visitorId,
      customer_name: resolvedName,
      customer_phone: resolvedPhone,
      employee_code: resolvedEmpCode,
      employee_name: resolvedEmpName,
      employee_location: resolvedEmpLocation,
      total_time_formatted: formatDuration(this._totalSeconds),
      primary_segment: this._primarySegment,
      referrer: this._referrer,
      landing_page: this._landingPage,
      models_viewed: Array.from(this._modelsViewed),
      visualizations_count: this._visualizationsCount,
      downloads_count: this._downloadsCount,
      segments: segmentsArray,
      events: eventsToPersist,
      includeAuthEvent: shouldIncludeAuthEvent,
      last_active_at: new Date().toISOString()
    };

    // Gate ALL persistence (localStorage + backend + Supabase) strictly to sessions where visualization happened
    if (!allowPersist || this._visualizationsCount < 1) {
      if (eventsToPersist.length > 0) {
        this._pendingEvents = [...eventsToPersist, ...this._pendingEvents].slice(-30);
      }
      return;
    }

    // Keep local snapshot updated for instant local inspection (only for visualized sessions)
    this._saveLocalSessionSnapshot(sessionPayload);

    let apiPersisted = false;

    // 1. Primary single write path: Server API (/api/analytics)
    if (typeof fetch !== 'undefined') {
      try {
        const res = await fetch('/api/analytics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sessionPayload),
          keepalive: true
        });
        if (res.ok) {
          apiPersisted = true;
          if (shouldIncludeAuthEvent) {
            this._hasSyncedAuthEvent = true;
          }
        }
      } catch {
        // Fallback to direct Supabase below (e.g., local npm run dev without Pages Functions)
      }
    }

    // 2. Fallback ONLY if /api/analytics is unavailable (prevents double-writing to Supabase)
    if (!apiPersisted && isSupabaseConfigured && supabase) {
      try {
        const directRow: Record<string, any> = {
          session_id: sessionPayload.session_id,
          visitor_id: sessionPayload.visitor_id,
          customer_name: sessionPayload.customer_name,
          customer_phone: sessionPayload.customer_phone,
          employee_code: sessionPayload.employee_code,
          employee_name: sessionPayload.employee_name,
          employee_location: sessionPayload.employee_location,
          total_time_formatted: sessionPayload.total_time_formatted,
          primary_segment: sessionPayload.primary_segment,
          referrer: sessionPayload.referrer,
          landing_page: sessionPayload.landing_page,
          models_viewed: sessionPayload.models_viewed,
          visualizations_count: sessionPayload.visualizations_count,
          downloads_count: sessionPayload.downloads_count,
          last_active_at: sessionPayload.last_active_at
        };

        let currentRow: Record<string, any> = { ...directRow };
        for (let attempt = 0; attempt < 8; attempt++) {
          const { error: upsertErr } = await supabase
            .from('customer_sessions')
            .upsert(currentRow, { onConflict: 'session_id' });

          if (!upsertErr) break;

          if (upsertErr.code === 'PGRST204') {
            const msg = String(upsertErr.message || '');
            const match = msg.match(/Could not find the '([^']+)' column/i);
            if (match && match[1]) {
              const col = match[1];
              if (col === 'total_time_formatted') {
                delete currentRow.total_time_formatted;
                currentRow.total_duration_seconds = this._totalSeconds;
              } else if (col in currentRow) {
                delete currentRow[col];
              } else {
                break;
              }
            } else {
              delete currentRow.total_time_formatted;
              currentRow.total_duration_seconds = this._totalSeconds;
              delete currentRow.employee_code;
              delete currentRow.employee_name;
              delete currentRow.employee_location;
            }
          } else {
            break;
          }
        }

        if (segmentsArray.length > 0) {
          const segmentRows = segmentsArray.map(seg => ({
            session_id: this._sessionId,
            visitor_id: this._visitorId,
            segment_type: seg.type,
            segment_name: seg.name,
            duration_seconds: seg.seconds,
            interactions_count: seg.interactions,
            last_active_at: sessionPayload.last_active_at
          }));
          await supabase
            .from('customer_segment_durations')
            .upsert(segmentRows, { onConflict: 'session_id,segment_type,segment_name' });
        }

        if (eventsToPersist.length > 0) {
          await supabase.from('customer_events').insert(eventsToPersist);
        }
        if (shouldIncludeAuthEvent) {
          this._hasSyncedAuthEvent = true;
        }
      } catch {
        // Graceful fallback when remote tables are unavailable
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
      const rawSessions: any[] = raw ? JSON.parse(raw) : [];
      const sessions: any[] = rawSessions.filter((s) => (s?.visualizations_count || 0) >= 1);

      let totalSec = 0;
      let sofaSec = 0;
      let bedSec = 0;
      const modelMap = new Map<string, number>();
      const stepMap = new Map<string, number>();
      const leads: any[] = [];

      for (const s of sessions) {
        totalSec += parseDurationToSeconds(s.total_time_formatted ?? s.total_duration_seconds);

        if (s.customer_name || s.customer_phone) {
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

/**
 * Parses a formatted duration string (e.g. "3m 21s", "1h 18m") or numeric seconds into seconds.
 */
export function parseDurationToSeconds(value?: string | number | null): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.round(value));
  }
  if (typeof value !== 'string' || !value.trim()) return 0;

  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);

  let total = 0;
  const hMatch = trimmed.match(/(\d+)\s*h/i);
  const mMatch = trimmed.match(/(\d+)\s*m/i);
  const sMatch = trimmed.match(/(\d+)\s*s/i);
  if (hMatch) total += Number(hMatch[1]) * 3600;
  if (mMatch) total += Number(mMatch[1]) * 60;
  if (sMatch) total += Number(sMatch[1]);
  return total;
}

// Global Singleton Export
export const analyticsTracker = new AnalyticsTracker();
