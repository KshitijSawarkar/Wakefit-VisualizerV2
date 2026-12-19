'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { analyticsTracker, AnalyticsTracker, formatDuration, parseDurationToSeconds } from '@/services/analytics/analyticsTracker';
import { employeeService } from '@/services/employee/employeeService';
import {
  Clock,
  Users,
  BarChart3,
  Smartphone,
  Download,
  RefreshCw,
  Search,
  Filter,
  CheckCircle,
  Sparkles,
  Phone,
  MapPin,
  Calendar,
  Layers,
  TrendingUp,
  HelpCircle,
  KeyRound,
  UserCheck,
  BadgeCheck,
  Eye,
  X,
  ExternalLink,
  Copy,
  Check,
  Star,
  MessageSquare,
  AlertTriangle
} from 'lucide-react';

interface FeedbackRow {
  id?: string;
  session_id: string;
  visitor_id?: string;
  customer_name?: string;
  customer_phone?: string;
  employee_code?: string;
  mode?: string;
  product_name?: string;
  product_sku?: string;
  satisfied?: boolean | null;
  color_rating?: number | null;
  fit_rating?: number | null;
  image_rating?: number | null;
  staff_rating?: number | null;
  experience_rating?: number | null;
  color_liked_tags?: string[];
  color_disliked_tags?: string[];
  fit_liked_tags?: string[];
  fit_disliked_tags?: string[];
  liked_tags?: string[];
  issue_tags?: string[];
  problem_description?: string | null;
  expected_features?: string[];
  feature_request_note?: string | null;
  helped_decision?: 'yes' | 'somewhat' | 'somewhere' | 'no' | null;
  staff_assisted?: boolean | null;
  review_text?: string | null;
  created_at?: string;
}

interface SegmentStat {
  name: string;
  type: string;
  seconds: number;
  formattedTime: string;
  percentage: number;
  interactions?: number;
}

interface SessionRow {
  session_id: string;
  visitor_id: string;
  customer_name?: string;
  customer_phone?: string;
  employee_code?: string;
  employee_name?: string;
  employee_location?: string;
  referrer?: string;
  landing_page?: string;
  total_time_formatted?: string;
  total_duration_seconds?: number;
  primary_segment: string;
  models_viewed?: string[];
  visualizations_count?: number;
  downloads_count?: number;
  r2_images_count?: number;
  split_by_phone?: boolean;
  created_at?: string;
  last_active_at?: string;
  segments?: { type: string; name: string; seconds: number; interactions: number }[];
}

const getSessionSeconds = (s: SessionRow): number =>
  parseDurationToSeconds(s.total_time_formatted ?? s.total_duration_seconds);

const getSessionTimeLabel = (s: SessionRow): string =>
  s.total_time_formatted || formatDuration(s.total_duration_seconds || 0);

const formatSessionDateTime = (ts?: string): { dateStr: string; timeStr: string } => {
  if (!ts) return { dateStr: '', timeStr: '' };
  const d = new Date(ts);
  if (isNaN(d.getTime())) return { dateStr: '', timeStr: '' };
  return {
    dateStr: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    timeStr: d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
  };
};

export const CustomerAnalyticsView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [segments, setSegments] = useState<SegmentStat[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<'all' | 'sofa' | 'bed' | 'leads' | 'mobile' | 'staff'>('all');
  const [selectedStaffCode, setSelectedStaffCode] = useState<string>('all');
  const [selectedSessionForDetail, setSelectedSessionForDetail] = useState<SessionRow | null>(null);
  const [sessionVisualizations, setSessionVisualizations] = useState<any[]>([]);
  const [loadingVisualizations, setLoadingVisualizations] = useState(false);
  const [r2Configured, setR2Configured] = useState<boolean | null>(null);
  const [feedbackRows, setFeedbackRows] = useState<FeedbackRow[]>([]);
  const [copiedSql, setCopiedSql] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [supabaseTableReady, setSupabaseTableReady] = useState<boolean | null>(null);

  useEffect(() => {
    if (!selectedSessionForDetail?.session_id) {
      setSessionVisualizations([]);
      return;
    }
    let cancelled = false;
    setLoadingVisualizations(true);
    const phoneParam = selectedSessionForDetail.customer_phone
      ? `&customer_phone=${encodeURIComponent(selectedSessionForDetail.customer_phone)}`
      : '';
    fetch(`/api/visualizations?session_id=${encodeURIComponent(selectedSessionForDetail.session_id)}${phoneParam}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json) return;
        setR2Configured(Boolean(json.r2Configured));
        setSessionVisualizations(Array.isArray(json.visualizations) ? json.visualizations : []);
      })
      .catch(() => {
        if (!cancelled) setSessionVisualizations([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingVisualizations(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSessionForDetail?.session_id, selectedSessionForDetail?.customer_phone]);

  // Fetch analytics from Server API, Supabase, with automatic fallback to client local cache
  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      let combinedSessions: SessionRow[] = [];
      let mappedSegments: SegmentStat[] = [];
      const visualizedModelsMap = new Map<string, Set<string>>();

      const addVisualizedModel = (sessionId?: string, model?: string) => {
        const cleanModel = (model || '').trim();
        if (!sessionId || !cleanModel) return;
        if (!visualizedModelsMap.has(sessionId)) {
          visualizedModelsMap.set(sessionId, new Set());
        }
        visualizedModelsMap.get(sessionId)!.add(cleanModel);
      };

      // 1. Fetch from Server Persistence API (/api/analytics)
      try {
        const apiRes = await fetch('/api/analytics?limit=200');
        if (apiRes.ok) {
          const apiJson = await apiRes.json();
          if (apiJson.supabaseTableReady !== undefined) {
            setSupabaseTableReady(apiJson.supabaseTableReady);
          }
          if (apiJson.success && Array.isArray(apiJson.sessions)) {
            combinedSessions = apiJson.sessions;

            if (apiJson.metrics?.topModels && Array.isArray(apiJson.metrics.topModels)) {
              const totalSec = apiJson.metrics.totalSeconds || 1;
              mappedSegments = apiJson.metrics.topModels.map((m: any) => ({
                name: m.name,
                type: m.type || 'model',
                seconds: m.seconds,
                formattedTime: formatDuration(m.seconds),
                percentage: m.percentage || (totalSec > 0 ? Math.round((m.seconds / totalSec) * 100) : 0),
                interactions: m.interactions || 0
              }));
            }
          }
        }
      } catch (apiErr) {
        console.debug('[AnalyticsView] Server API fetch notice:', apiErr);
      }

      // 2. Fetch from Supabase if configured (and merge if present)
      if (isSupabaseConfigured && supabase) {
        try {
          const [sessRes, segRes, staffEvtRes, visEvtRes] = await Promise.all([
            supabase
              .from('customer_sessions')
              .select('*')
              .gte('visualizations_count', 1)
              .order('last_active_at', { ascending: false })
              .limit(100),
            supabase
              .from('customer_segment_durations')
              .select('*')
              .order('duration_seconds', { ascending: false })
              .limit(100),
            supabase
              .from('customer_events')
              .select('*')
              .eq('event_name', 'auth_employee_verified')
              .order('created_at', { ascending: false })
              .limit(200),
            supabase
              .from('customer_events')
              .select('session_id, segment_name, metadata')
              .eq('event_name', 'generate_visualization')
              .order('created_at', { ascending: false })
              .limit(500)
          ]);

          // Map strictly visualized models per session
          for (const ev of (visEvtRes?.data || []) as any[]) {
            addVisualizedModel(ev.session_id, ev.segment_name || ev.metadata?.active_model);
          }

          // Map employee codes from auth_employee_verified events
          const staffEvents = (staffEvtRes?.data || []) as any[];
          const sessionStaffMap = new Map<string, { code: string; name?: string; location?: string; phone?: string; customer_name?: string }>();
          const phoneStaffMap = new Map<string, { code: string; name?: string; location?: string; phone?: string; customer_name?: string }>();

          for (const ev of staffEvents) {
            const meta = ev.metadata || {};
            const empCode = ev.segment_name || meta.employee_code;
            const empName = meta.employee_name;
            const empLoc = meta.employee_location;
            const phone = meta.customer_phone;
            const cName = meta.customer_name;

            if (ev.session_id && !sessionStaffMap.has(ev.session_id)) {
              sessionStaffMap.set(ev.session_id, {
                code: empCode,
                name: empName,
                location: empLoc,
                phone: phone ? String(phone) : undefined,
                customer_name: cName
              });
            }

            if (phone) {
              const cleanP = String(phone).replace(/\D/g, '').slice(-10);
              if (cleanP && !phoneStaffMap.has(cleanP)) {
                phoneStaffMap.set(cleanP, {
                  code: empCode,
                  name: empName,
                  location: empLoc,
                  phone: cleanP,
                  customer_name: cName
                });
              }
            }
          }

          if (sessRes.error && sessRes.error.code === 'PGRST205') {
            setSupabaseTableReady(false);
          } else if (sessRes.data) {
            setSupabaseTableReady(true);
            if (sessRes.data.length > 0) {
              const splitSessionIds = new Set(
                combinedSessions.filter((x) => x.split_by_phone).map((x) => x.session_id)
              );
              const rowMapKey = (row: SessionRow) =>
                splitSessionIds.has(row.session_id) && row.customer_phone
                  ? `${row.session_id}__${String(row.customer_phone).replace(/\D/g, '').slice(-10)}`
                  : row.session_id;

              const sessionMap = new Map<string, SessionRow>();
              for (const s of combinedSessions) {
                sessionMap.set(rowMapKey(s), s);
              }
              for (const s of sessRes.data) {
                const k = rowMapKey(s);
                const existing = sessionMap.get(k);
                if (existing?.split_by_phone) {
                  // Preserve split per-phone visualization counts, models, and R2 count from /api/analytics
                  sessionMap.set(k, {
                    ...s,
                    ...existing,
                    customer_name: existing.customer_name || s.customer_name
                  });
                } else {
                  sessionMap.set(k, {
                    ...existing,
                    ...s,
                    r2_images_count: s.r2_images_count ?? existing?.r2_images_count,
                    employee_code: s.employee_code || existing?.employee_code,
                    employee_name: s.employee_name || existing?.employee_name,
                    employee_location: s.employee_location || existing?.employee_location,
                    customer_phone: s.customer_phone || existing?.customer_phone,
                    customer_name: s.customer_name || existing?.customer_name
                  });
                }
              }

              // Apply staff events map to all sessions
              for (const row of sessionMap.values()) {
                const cleanPhone = row.customer_phone ? String(row.customer_phone).replace(/\D/g, '').slice(-10) : '';
                const staff = cleanPhone
                  ? (phoneStaffMap.get(cleanPhone) || (!row.split_by_phone ? sessionStaffMap.get(row.session_id) : null))
                  : sessionStaffMap.get(row.session_id);
                if (staff) {
                  if (!row.employee_code && staff.code) row.employee_code = staff.code;
                  if (!row.employee_name && staff.name) row.employee_name = staff.name;
                  if (!row.employee_location && staff.location) row.employee_location = staff.location;
                  if (!row.customer_phone && staff.phone) row.customer_phone = staff.phone;
                  if (!row.customer_name && staff.customer_name && (!staff.phone || staff.phone === cleanPhone)) {
                    row.customer_name = staff.customer_name;
                  }
                }
              }

              combinedSessions = Array.from(sessionMap.values()).sort((a, b) => {
                const tA = new Date(a.last_active_at || a.created_at || 0).getTime();
                const tB = new Date(b.last_active_at || b.created_at || 0).getTime();
                return tB - tA;
              });
            }
          }

          if (segRes.data && segRes.data.length > 0 && mappedSegments.length === 0) {
            const map = new Map<string, { type: string; seconds: number; interactions: number }>();
            for (const s of segRes.data) {
              const cur = map.get(s.segment_name) || { type: s.segment_type, seconds: 0, interactions: 0 };
              cur.seconds += s.duration_seconds || 0;
              cur.interactions += s.interactions_count || 0;
              map.set(s.segment_name, cur);
            }

            const totalTime = Array.from(map.values()).reduce((sum, v) => sum + v.seconds, 0) || 1;
            mappedSegments = Array.from(map.entries())
              .map(([name, data]) => ({
                name,
                type: data.type,
                seconds: data.seconds,
                formattedTime: formatDuration(data.seconds),
                percentage: Math.round((data.seconds / totalTime) * 100),
                interactions: data.interactions
              }))
              .sort((a, b) => b.seconds - a.seconds);
          }
        } catch {
          // Silent fallback if remote table is not yet created
        }
      }

      // 3. Fallback / Merge with client localStorage analytics
      const summary = AnalyticsTracker.getLocalAnalyticsSummary();
      if (summary.recentSessions && summary.recentSessions.length > 0) {
        const splitSessionIds = new Set(
          combinedSessions.filter((x) => x.split_by_phone).map((x) => x.session_id)
        );
        const rowMapKey = (row: SessionRow) =>
          splitSessionIds.has(row.session_id) && row.customer_phone
            ? `${row.session_id}__${String(row.customer_phone).replace(/\D/g, '').slice(-10)}`
            : row.session_id;

        const sessionMap = new Map<string, SessionRow>();
        for (const s of combinedSessions) {
          sessionMap.set(rowMapKey(s), s);
        }
        for (const s of summary.recentSessions) {
          const k = rowMapKey(s);
          const existing = sessionMap.get(k);
          if (!existing) {
            if (!splitSessionIds.has(s.session_id)) {
              sessionMap.set(k, s);
            }
          } else {
            sessionMap.set(k, {
              ...existing,
              employee_code: existing.employee_code || s.employee_code,
              employee_name: existing.employee_name || s.employee_name,
              employee_location: existing.employee_location || s.employee_location,
              customer_phone: existing.customer_phone || s.customer_phone,
              customer_name: existing.customer_name || s.customer_name
            });
          }
        }
        combinedSessions = Array.from(sessionMap.values()).sort((a, b) => {
          const tA = new Date(a.last_active_at || a.created_at || 0).getTime();
          const tB = new Date(b.last_active_at || b.created_at || 0).getTime();
          return tB - tA;
        });
      }

      if (mappedSegments.length === 0 && summary.topModels && summary.topModels.length > 0) {
        mappedSegments = summary.topModels;
      }

      // Also incorporate local generate_visualization events
      try {
        const rawLocalEvents = typeof window !== 'undefined' ? localStorage.getItem('wakefit_analytics_events') : null;
        const localEvents: any[] = rawLocalEvents ? JSON.parse(rawLocalEvents) : [];
        for (const ev of localEvents) {
          if (ev?.event_name === 'generate_visualization') {
            addVisualizedModel(ev.session_id, ev.segment_name || ev.metadata?.active_model);
          }
        }
      } catch { }

      // 4. Universal Final Resolution: extract from referrer / landing_page or active storage
      const activeStoredPhone = typeof window !== 'undefined' ? localStorage.getItem('wakefit_auth_phone') : null;
      const activeStoredEmpCode = typeof window !== 'undefined' ? localStorage.getItem('wakefit_auth_emp_code') : null;
      const activeStoredEmpName = typeof window !== 'undefined' ? localStorage.getItem('wakefit_auth_emp_name') : null;
      const activeStoredEmpLoc = typeof window !== 'undefined' ? localStorage.getItem('wakefit_auth_emp_location') : null;

      for (const s of combinedSessions) {
        if (!s.visualizations_count || s.visualizations_count < 1) {
          s.models_viewed = [];
        } else if (!s.split_by_phone && visualizedModelsMap.has(s.session_id)) {
          s.models_viewed = Array.from(visualizedModelsMap.get(s.session_id)!);
        }
        if (!s.employee_code) {
          if (s.landing_page && s.landing_page.includes('wf_emp=')) {
            const m = s.landing_page.match(/wf_emp=([a-zA-Z0-9_-]+)/);
            if (m) s.employee_code = m[1];
          } else if (s.referrer && s.referrer.includes('[Staff:')) {
            const m = s.referrer.match(/\[Staff:([a-zA-Z0-9_-]+):?([^:\]]*):?([^:\]]*)\]/);
            if (m) {
              s.employee_code = m[1];
              if (m[2] && !s.employee_name) s.employee_name = m[2];
              if (m[3] && !s.employee_location) s.employee_location = m[3];
            }
          } else if (activeStoredEmpCode && activeStoredPhone && s.customer_phone === activeStoredPhone) {
            s.employee_code = activeStoredEmpCode;
            s.employee_name = activeStoredEmpName || undefined;
            s.employee_location = activeStoredEmpLoc || undefined;
          }
        }

        // If employee_code is present, always ensure name and location are resolved from employee roster
        if (s.employee_code) {
          const resolved = employeeService.getEmployeeByCodeSync(s.employee_code);
          if (resolved) {
            if (!s.employee_name) s.employee_name = resolved.name;
            if (!s.employee_location) s.employee_location = resolved.location;
          }
        }
      }

      // Strictly retain only customers who generated at least 1 visualization
      combinedSessions = combinedSessions.filter((s) => (s?.visualizations_count || 0) >= 1);

      // Load customer ratings, reported problems, expected features, and decision feedback
      let collectedFeedback: FeedbackRow[] = [];
      try {
        const fbRes = await fetch('/api/feedback?limit=200');
        if (fbRes.ok) {
          const fbJson = await fbRes.json();
          if (fbJson.success && Array.isArray(fbJson.feedback)) {
            collectedFeedback = fbJson.feedback;
          }
        }
      } catch { }

      if (collectedFeedback.length === 0 && isSupabaseConfigured && supabase) {
        try {
          const [fbRes, evRes] = await Promise.all([
            supabase
              .from('customer_feedback')
              .select('*')
              .order('created_at', { ascending: false })
              .limit(200),
            supabase
              .from('customer_events')
              .select('*')
              .eq('event_name', 'customer_review_submitted')
              .order('created_at', { ascending: false })
              .limit(200)
          ]);

          const fbData = !fbRes.error && Array.isArray(fbRes.data) ? (fbRes.data as FeedbackRow[]) : [];
          const evRows = !evRes.error && Array.isArray(evRes.data) ? evRes.data : [];

          if (fbData.length > 0 && evRows.length > 0) {
            const evBySession = new Map<string, any[]>();
            for (const ev of evRows) {
              if (!ev.session_id) continue;
              if (!evBySession.has(ev.session_id)) evBySession.set(ev.session_id, []);
              evBySession.get(ev.session_id)!.push(ev);
            }
            const usedEventIds = new Set<string>();
            collectedFeedback = fbData.map((fb) => {
              const candidates = evBySession.get(fb.session_id) || [];
              if (candidates.length === 0) return fb;
              const fbTime = fb.created_at ? new Date(fb.created_at).getTime() : 0;
              let bestEv: any = null;
              let bestScore = -1;
              for (const ev of candidates) {
                if (ev.id && usedEventIds.has(ev.id)) continue;
                const m = ev.metadata || {};
                let score = 0;
                if ((m.review_text || null) === (fb.review_text || null)) score += 4;
                if ((m.problem_description || null) === (fb.problem_description || null)) score += 4;
                if ((m.image_rating ?? null) === (fb.image_rating ?? null)) score += 2;
                if ((m.experience_rating ?? null) === (fb.experience_rating ?? null)) score += 2;
                const evTime = ev.created_at ? new Date(ev.created_at).getTime() : 0;
                if (Math.abs(fbTime - evTime) <= 120_000) score += 3;
                if (score > bestScore) {
                  bestScore = score;
                  bestEv = ev;
                }
              }
              if (!bestEv || bestScore < 4) return fb;
              if (bestEv.id) usedEventIds.add(bestEv.id);
              const m = bestEv.metadata || {};
              return {
                ...fb,
                color_rating: fb.color_rating ?? m.color_rating ?? null,
                fit_rating: fb.fit_rating ?? m.fit_rating ?? null,
                staff_rating: fb.staff_rating ?? m.staff_rating ?? null,
                color_liked_tags:
                  Array.isArray(fb.color_liked_tags) && fb.color_liked_tags.length > 0
                    ? fb.color_liked_tags
                    : m.color_liked_tags || [],
                color_disliked_tags:
                  Array.isArray(fb.color_disliked_tags) && fb.color_disliked_tags.length > 0
                    ? fb.color_disliked_tags
                    : m.color_disliked_tags || [],
                fit_liked_tags:
                  Array.isArray(fb.fit_liked_tags) && fb.fit_liked_tags.length > 0
                    ? fb.fit_liked_tags
                    : m.fit_liked_tags || [],
                fit_disliked_tags:
                  Array.isArray(fb.fit_disliked_tags) && fb.fit_disliked_tags.length > 0
                    ? fb.fit_disliked_tags
                    : m.fit_disliked_tags || [],
                liked_tags:
                  Array.isArray(fb.liked_tags) && fb.liked_tags.length > 0
                    ? fb.liked_tags
                    : m.liked_tags || [],
                staff_assisted:
                  typeof fb.staff_assisted === 'boolean'
                    ? fb.staff_assisted
                    : typeof m.staff_assisted === 'boolean'
                      ? m.staff_assisted
                      : null,
                expected_features:
                  Array.isArray(fb.expected_features) && fb.expected_features.length > 0
                    ? fb.expected_features
                    : m.expected_features || [],
                feature_request_note: fb.feature_request_note || m.feature_request_note || null,
                helped_decision: fb.helped_decision || m.helped_decision || null
              };
            });
          } else if (fbData.length > 0) {
            collectedFeedback = fbData;
          } else if (evRows.length > 0) {
            collectedFeedback = evRows.map((ev: any) => ({
              id: ev.id,
              created_at: ev.created_at,
              ...(ev.metadata || {}),
              session_id: ev.session_id,
              visitor_id: ev.visitor_id
            }));
          }
        } catch { }
      }

      const isSameFeedbackSubmission = (a: FeedbackRow, b: FeedbackRow) => {
        if (a.id && b.id && a.id === b.id) return true;
        if (a.session_id !== b.session_id) return false;
        const tA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tB = b.created_at ? new Date(b.created_at).getTime() : 0;
        if (tA && tB && Math.abs(tA - tB) > 120_000) return false;
        return (
          (a.color_rating ?? null) === (b.color_rating ?? null) &&
          (a.fit_rating ?? null) === (b.fit_rating ?? null) &&
          (a.image_rating ?? null) === (b.image_rating ?? null) &&
          (a.staff_rating ?? null) === (b.staff_rating ?? null) &&
          (a.experience_rating ?? null) === (b.experience_rating ?? null) &&
          (a.problem_description || null) === (b.problem_description || null) &&
          (a.feature_request_note || null) === (b.feature_request_note || null) &&
          (a.review_text || null) === (b.review_text || null) &&
          (a.product_name || null) === (b.product_name || null)
        );
      };

      try {
        const rawLocalFb = typeof window !== 'undefined' ? localStorage.getItem('wakefit_customer_feedback') : null;
        if (rawLocalFb) {
          const localFb: FeedbackRow[] = JSON.parse(rawLocalFb);
          for (const lf of localFb) {
            const matchIdx = collectedFeedback.findIndex((rf) => isSameFeedbackSubmission(rf, lf));
            if (matchIdx === -1) {
              collectedFeedback.push(lf);
            } else {
              const rf = collectedFeedback[matchIdx];
              collectedFeedback[matchIdx] = {
                ...rf,
                color_rating: rf.color_rating ?? lf.color_rating ?? null,
                fit_rating: rf.fit_rating ?? lf.fit_rating ?? null,
                staff_rating: rf.staff_rating ?? lf.staff_rating ?? null,
                color_liked_tags:
                  Array.isArray(rf.color_liked_tags) && rf.color_liked_tags.length > 0
                    ? rf.color_liked_tags
                    : lf.color_liked_tags || [],
                color_disliked_tags:
                  Array.isArray(rf.color_disliked_tags) && rf.color_disliked_tags.length > 0
                    ? rf.color_disliked_tags
                    : lf.color_disliked_tags || [],
                fit_liked_tags:
                  Array.isArray(rf.fit_liked_tags) && rf.fit_liked_tags.length > 0
                    ? rf.fit_liked_tags
                    : lf.fit_liked_tags || [],
                fit_disliked_tags:
                  Array.isArray(rf.fit_disliked_tags) && rf.fit_disliked_tags.length > 0
                    ? rf.fit_disliked_tags
                    : lf.fit_disliked_tags || [],
                liked_tags:
                  Array.isArray(rf.liked_tags) && rf.liked_tags.length > 0
                    ? rf.liked_tags
                    : lf.liked_tags || [],
                staff_assisted:
                  typeof rf.staff_assisted === 'boolean'
                    ? rf.staff_assisted
                    : typeof lf.staff_assisted === 'boolean'
                      ? lf.staff_assisted
                      : null,
                expected_features:
                  Array.isArray(rf.expected_features) && rf.expected_features.length > 0
                    ? rf.expected_features
                    : lf.expected_features || [],
                feature_request_note: rf.feature_request_note || lf.feature_request_note || null,
                helped_decision: rf.helped_decision || lf.helped_decision || null
              };
            }
          }
        }
      } catch { }

      setFeedbackRows(collectedFeedback);
      setSessions(combinedSessions);
      setSegments(mappedSegments);
    } catch (err) {
      console.warn('[AnalyticsView] Using fallback analytics summary:', err);
      const summary = AnalyticsTracker.getLocalAnalyticsSummary();
      setSessions((summary.recentSessions || []).filter((s: any) => (s?.visualizations_count || 0) >= 1));
      setSegments(summary.topModels || []);
    } finally {
      setLoading(false);
      setLastRefreshed(new Date());
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  // Compute Core Metrics
  const metrics = useMemo(() => {
    let totalSec = 0;
    let sofaSec = 0;
    let bedSec = 0;
    let leadsCount = 0;
    let totalVisualizations = 0;

    const modelMap = new Map<string, number>();
    const funnelMap = new Map<string, number>();

    for (const s of sessions) {
      const sessionSec = getSessionSeconds(s);
      totalSec += sessionSec;
      totalVisualizations += s.visualizations_count || 0;

      if (s.customer_name || s.customer_phone) {
        leadsCount++;
      }

      const segs = s.segments || [];
      for (const seg of segs) {
        if (seg.type === 'category') {
          if (seg.name === 'sofa') sofaSec += seg.seconds || 0;
          if (seg.name === 'bed') bedSec += seg.seconds || 0;
        } else if (seg.type === 'model') {
          modelMap.set(seg.name, (modelMap.get(seg.name) || 0) + (seg.seconds || 0));
        } else if (seg.type === 'funnel_step') {
          funnelMap.set(seg.name, (funnelMap.get(seg.name) || 0) + (seg.seconds || 0));
        }
      }

      // Fallback if segments array not present
      if (segs.length === 0) {
        if (s.primary_segment === 'bed') bedSec += sessionSec;
        else sofaSec += sessionSec;
      }
    }

    const totalCatSec = (sofaSec + bedSec) || 1;
    const sofaPct = Math.min(100, Math.max(0, Math.round((sofaSec / totalCatSec) * 100)));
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

    const funnelSteps = Array.from(funnelMap.entries())
      .map(([name, sec]) => ({
        name,
        type: 'funnel_step',
        seconds: sec,
        formattedTime: formatDuration(sec),
        percentage: totalSec > 0 ? Math.round((sec / totalSec) * 100) : 0
      }))
      .sort((a, b) => b.seconds - a.seconds);

    const verifiedMobileCount = sessions.filter((s) => Boolean(s.customer_phone)).length;
    const verifiedWithStaffCount = sessions.filter((s) => Boolean(s.employee_code)).length;

    return {
      totalSessions: sessions.length,
      totalDurationFormatted: formatDuration(totalSec),
      avgDurationFormatted: sessions.length > 0 ? formatDuration(Math.round(totalSec / sessions.length)) : '0s',
      sofaSec,
      bedSec,
      sofaPct,
      bedPct,
      sofaFormatted: formatDuration(sofaSec),
      bedFormatted: formatDuration(bedSec),
      leadsCount,
      verifiedMobileCount,
      verifiedWithStaffCount,
      totalVisualizations,
      topModels,
      funnelSteps
    };
  }, [sessions]);

  // Unique list of attending staff from recorded sessions
  const uniqueStaffList = useMemo(() => {
    const map = new Map<string, { code: string; name: string; location?: string; count: number }>();
    for (const s of sessions) {
      if (s.employee_code) {
        const resolved = employeeService.getEmployeeByCodeSync(s.employee_code);
        const empName = s.employee_name || resolved?.name || `Staff #${s.employee_code}`;
        const empLoc = s.employee_location || resolved?.location || 'Store Staff';
        const existing = map.get(s.employee_code) || {
          code: s.employee_code,
          name: empName,
          location: empLoc,
          count: 0
        };
        existing.count++;
        map.set(s.employee_code, existing);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [sessions]);

  // Filtered Sessions
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        s.session_id.toLowerCase().includes(q) ||
        (s.customer_name && s.customer_name.toLowerCase().includes(q)) ||
        (s.customer_phone && s.customer_phone.includes(q)) ||
        (s.employee_code && s.employee_code.toLowerCase().includes(q)) ||
        (s.employee_name && s.employee_name.toLowerCase().includes(q)) ||
        (s.employee_location && s.employee_location.toLowerCase().includes(q));

      if (segmentFilter === 'sofa' && s.primary_segment !== 'sofa') return false;
      if (segmentFilter === 'bed' && s.primary_segment !== 'bed') return false;
      if (segmentFilter === 'leads' && (!s.customer_name && !s.customer_phone)) return false;
      if (segmentFilter === 'mobile' && !s.customer_phone) return false;
      if (segmentFilter === 'staff' && !s.employee_code) return false;

      if (selectedStaffCode !== 'all' && s.employee_code !== selectedStaffCode) {
        return false;
      }

      return matchesSearch;
    });
  }, [sessions, searchQuery, segmentFilter, selectedStaffCode]);

  // Map feedback by session_id + aggregate ratings, liked/disliked factors, and staff assistance
  const { feedbackBySession, feedbackStats } = useMemo(() => {
    const bySession = new Map<string, FeedbackRow[]>();
    let colorSum = 0;
    let colorCount = 0;
    let fitSum = 0;
    let fitCount = 0;
    let imgSum = 0;
    let imgCount = 0;
    let staffSum = 0;
    let staffCount = 0;
    let expSum = 0;
    let expCount = 0;
    let likedYes = 0;
    let likedNo = 0;
    let staffAssistedYes = 0;
    let staffAssistedNo = 0;
    let decisionYes = 0;
    let decisionSomewhat = 0;
    let decisionNo = 0;
    const likedFactorMap = new Map<string, number>();
    const issueMap = new Map<string, number>();
    const featureMap = new Map<string, number>();

    for (const f of feedbackRows) {
      if (f.session_id) {
        const list = bySession.get(f.session_id) || [];
        list.push(f);
        bySession.set(f.session_id, list);
      }
      if (f.satisfied === true || (typeof f.image_rating === 'number' && f.image_rating >= 4)) likedYes++;
      else if (f.satisfied === false || (typeof f.image_rating === 'number' && f.image_rating <= 3 && f.image_rating >= 1)) likedNo++;

      if (f.staff_assisted === true || (typeof f.staff_rating === 'number' && f.staff_rating >= 4)) staffAssistedYes++;
      else if (f.staff_assisted === false || (typeof f.staff_rating === 'number' && f.staff_rating <= 3 && f.staff_rating >= 1)) staffAssistedNo++;

      if (f.helped_decision === 'yes') decisionYes++;
      else if (f.helped_decision === 'somewhat' || f.helped_decision === 'somewhere') decisionSomewhat++;
      else if (f.helped_decision === 'no') decisionNo++;

      if (typeof f.color_rating === 'number' && f.color_rating >= 1) {
        colorSum += f.color_rating;
        colorCount++;
      }
      if (typeof f.fit_rating === 'number' && f.fit_rating >= 1) {
        fitSum += f.fit_rating;
        fitCount++;
      }
      if (typeof f.image_rating === 'number' && f.image_rating >= 1) {
        imgSum += f.image_rating;
        imgCount++;
      }
      if (typeof f.staff_rating === 'number' && f.staff_rating >= 1) {
        staffSum += f.staff_rating;
        staffCount++;
      }
      if (typeof f.experience_rating === 'number' && f.experience_rating >= 1) {
        expSum += f.experience_rating;
        expCount++;
      }
      if (Array.isArray(f.liked_tags)) {
        for (const t of f.liked_tags) {
          const clean = String(t).trim();
          if (clean) likedFactorMap.set(clean, (likedFactorMap.get(clean) || 0) + 1);
        }
      }
      if (Array.isArray(f.issue_tags)) {
        for (const t of f.issue_tags) {
          const clean = String(t).trim();
          if (clean) issueMap.set(clean, (issueMap.get(clean) || 0) + 1);
        }
      }
      if (Array.isArray(f.expected_features)) {
        for (const feat of f.expected_features) {
          const clean = String(feat).trim();
          if (clean) featureMap.set(clean, (featureMap.get(clean) || 0) + 1);
        }
      }
    }

    const topLikedFactors = Array.from(likedFactorMap.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);

    const topIssues = Array.from(issueMap.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);

    const topExpectedFeatures = Array.from(featureMap.entries())
      .map(([feature, count]) => ({ feature, count }))
      .sort((a, b) => b.count - a.count);

    const totalLikedVotes = likedYes + likedNo;
    const totalStaffVotes = staffAssistedYes + staffAssistedNo;
    const totalDecisionVotes = decisionYes + decisionSomewhat + decisionNo;

    return {
      feedbackBySession: bySession,
      feedbackStats: {
        totalReviews: feedbackRows.length,
        avgColorRating: colorCount > 0 ? (colorSum / colorCount).toFixed(1) : '—',
        avgFitRating: fitCount > 0 ? (fitSum / fitCount).toFixed(1) : '—',
        avgImageRating: imgCount > 0 ? (imgSum / imgCount).toFixed(1) : '—',
        avgStaffRating: staffCount > 0 ? (staffSum / staffCount).toFixed(1) : '—',
        avgExperienceRating: expCount > 0 ? (expSum / expCount).toFixed(1) : '—',
        colorRatingsCount: colorCount,
        fitRatingsCount: fitCount,
        imageRatingsCount: imgCount,
        staffRatingsCount: staffCount,
        experienceRatingsCount: expCount,
        likedYes,
        likedNo,
        likedPct: totalLikedVotes > 0 ? `${Math.round((likedYes / totalLikedVotes) * 100)}%` : '—',
        staffAssistedYes,
        staffAssistedNo,
        staffAssistedPct: totalStaffVotes > 0 ? `${Math.round((staffAssistedYes / totalStaffVotes) * 100)}%` : '—',
        decisionYes,
        decisionSomewhat,
        decisionNo,
        decisionYesPct: totalDecisionVotes > 0 ? `${Math.round((decisionYes / totalDecisionVotes) * 100)}%` : '—',
        topLikedFactors,
        topIssues,
        topExpectedFeatures
      }
    };
  }, [feedbackRows]);

  // Export Analytics CSV
  const exportAnalyticsCsv = () => {
    if (sessions.length === 0) return;

    const headers = [
      'Date',
      'Time',
      'Session ID',
      'Visitor ID',
      'Customer Mobile (+91)',
      'Customer Name',
      'Attended by (Employee Code)',
      'Attending Staff Name',
      'Store Location',
      'Total Time (formatted)',
      'Primary Segment',
      'Models Explored',
      'Visualizations',
      'Downloads',
      'Color Accuracy (1-5)',
      'Requirement Fit (1-5)',
      'Overall Visualization (1-5)',
      'Staff Assistance (1-5)',
      'What They Liked (4-5★)',
      'What They Didn\'t Like (1-3★)',
      'Expectations / Issues'
    ];

    const rows = sessions.map((s) => {
      const resolved = s.employee_code ? employeeService.getEmployeeByCodeSync(s.employee_code) : null;
      const empCode = s.employee_code || '';
      const empName = s.employee_name || resolved?.name || (empCode ? `Staff #${empCode}` : '');
      const empLoc = s.employee_location || resolved?.location || '';
      const { dateStr, timeStr } = formatSessionDateTime(s.last_active_at || s.created_at);
      const sessPhone = s.customer_phone ? String(s.customer_phone).replace(/\D/g, '').slice(-10) : '';
      const sessFb = (feedbackBySession.get(s.session_id) || []).filter((f) => {
        if (!sessPhone || !f.customer_phone) return true;
        return String(f.customer_phone).replace(/\D/g, '').slice(-10) === sessPhone;
      });
      const latestFb = sessFb[0];
      const likedCombined = Array.from(
        new Set(
          sessFb.flatMap((f) => (Array.isArray(f.liked_tags) ? f.liked_tags : []))
        )
      ).join(' | ').replace(/"/g, '""');
      const issuesCombined = Array.from(
        new Set(
          sessFb.flatMap((f) => [
            ...(Array.isArray(f.issue_tags) ? f.issue_tags : []),
            ...(f.problem_description ? [f.problem_description] : [])
          ])
        )
      ).join(' | ').replace(/"/g, '""');
      const reviewsCombined = sessFb
        .map((f) => f.feature_request_note || f.review_text)
        .filter(Boolean)
        .join(' | ')
        .replace(/"/g, '""');

      return [
        `"${dateStr}"`,
        `"${timeStr}"`,
        `"${s.session_id}"`,
        `"${s.visitor_id}"`,
        `"${s.customer_phone ? '+91 ' + s.customer_phone : ''}"`,
        `"${s.customer_name || ''}"`,
        `"${empCode}"`,
        `"${empName}"`,
        `"${empLoc}"`,
        `"${getSessionTimeLabel(s)}"`,
        `"${s.primary_segment || 'sofa'}"`,
        `"${(s.models_viewed || []).join(', ')}"`,
        s.visualizations_count || 0,
        s.downloads_count || 0,
        latestFb?.color_rating ?? '',
        latestFb?.fit_rating ?? '',
        latestFb?.image_rating ?? '',
        latestFb?.staff_rating ?? (typeof latestFb?.staff_assisted === 'boolean' ? (latestFb.staff_assisted ? '5' : '2') : ''),
        `"${likedCombined}"`,
        `"${issuesCombined}"`,
        `"${reviewsCombined}"`
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wakefit_customer_analytics_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const copyMigrationSql = () => {
    const sql = `ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_code VARCHAR(50);
ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_name VARCHAR(150);
ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS employee_location VARCHAR(100);
CREATE INDEX IF NOT EXISTS idx_customer_sessions_employee_code ON customer_sessions(employee_code);`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(sql);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#fafafa] p-4 rounded-xl border border-[#ebebeb]">
        <div>
          <h2 className="text-base font-bold text-[#171717] tracking-tight flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-amber-600" />
            <span>Customer Data & Segment Engagement Analytics</span>
          </h2>
          <p className="text-xs text-[#8f8f8f] mt-0.5">
            Tracks total customer website dwell time, popular furniture segments, and captured consultation leads
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto flex-wrap">
          <span className="text-[11px] text-[#8f8f8f] font-mono hidden md:inline-flex items-center gap-1 mr-1">
            <Clock className="w-3 h-3 text-[#8f8f8f]" />
            <span>Updated: {lastRefreshed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}, {lastRefreshed.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
          </span>

          <button
            type="button"
            onClick={fetchAnalytics}
            disabled={loading}
            className="px-3 py-1.5 text-xs font-semibold text-[#171717] bg-white border border-[#ebebeb] hover:border-[#171717] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title="Refresh analytics from database"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-600' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={exportAnalyticsCsv}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#171717] hover:bg-black rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
            title="Download complete customer tracking dataset (CSV)"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Analytics CSV</span>
          </button>
        </div>
      </div>

      {/* Cloud Migration Notification Banner */}
      {supabaseTableReady === false && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs text-amber-900 animate-in fade-in">
          <div className="flex items-start gap-2.5">
            <HelpCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <p className="font-bold text-[#171717]">Supabase Cloud Sync: Tables Pending Execution</p>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Customer mobile numbers & dwell times are currently saving safely in local browser cache. To enable permanent cloud synchronization across all devices and team members, run the schema SQL script in your Supabase SQL editor.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-stretch md:self-auto shrink-0">
            <a
              href="https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg bg-[#171717] hover:bg-black text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Open Supabase SQL Editor</span>
            </a>
          </div>
        </div>
      )}

      {/* 2. Executive KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {/* Total Time Used */}
        <div className="bg-white border border-[#ebebeb] p-3.5 rounded-xl shadow-2xs">
          <span className="text-[11px] font-bold text-[#8f8f8f] uppercase tracking-wider block mb-1">
            Total Website Usage
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-bold text-[#171717] tracking-tight">
              {metrics.totalDurationFormatted}
            </span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <span className="text-[10px] text-[#8f8f8f] block mt-1">Across all visitor sessions</span>
        </div>

        {/* Avg Dwell Time */}
        <div className="bg-white border border-[#ebebeb] p-3.5 rounded-xl shadow-2xs">
          <span className="text-[11px] font-bold text-[#8f8f8f] uppercase tracking-wider block mb-1">
            Avg Customer Time
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-bold text-[#171717] tracking-tight">
              {metrics.avgDurationFormatted}
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <span className="text-[10px] text-[#8f8f8f] block mt-1">Active attention per visit</span>
        </div>

        {/* Total Sessions */}
        <div className="bg-white border border-[#ebebeb] p-3.5 rounded-xl shadow-2xs">
          <span className="text-[11px] font-bold text-[#8f8f8f] uppercase tracking-wider block mb-1">
            Customer Sessions
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-bold text-[#171717] tracking-tight">
              {metrics.totalSessions}
            </span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <span className="text-[10px] text-[#8f8f8f] block mt-1">Total visits recorded</span>
        </div>

        {/* Top Segment */}
        <div className="bg-white border border-[#ebebeb] p-3.5 rounded-xl shadow-2xs">
          <span className="text-[11px] font-bold text-[#8f8f8f] uppercase tracking-wider block mb-1">
            Top Segment
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-bold text-amber-600 tracking-tight">
              {metrics.sofaPct >= 50 ? '🛋️ Sofas' : '🛏️ Beds'}
            </span>
            <span className="text-xs font-mono font-bold text-[#171717]">
              {Math.max(metrics.sofaPct, metrics.bedPct)}%
            </span>
          </div>
          <span className="text-[10px] text-[#8f8f8f] block mt-1">Most engaged category</span>
        </div>

        {/* Visualizations Generated */}
        <div className="bg-white border border-[#ebebeb] p-3.5 rounded-xl shadow-2xs">
          <span className="text-[11px] font-bold text-[#8f8f8f] uppercase tracking-wider block mb-1">
            Visualizations
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-bold text-[#171717] tracking-tight">
              {metrics.totalVisualizations}
            </span>
            <Sparkles className="w-4 h-4 text-purple-500" />
          </div>
          <span className="text-[10px] text-[#8f8f8f] block mt-1">Rooms staged with AI</span>
        </div>

        {/* Leads Captured & Verified Users */}
        <div className="bg-white border border-[#ebebeb] p-3.5 rounded-xl shadow-2xs">
          <span className="text-[11px] font-bold text-[#8f8f8f] uppercase tracking-wider block mb-1">
            Verified & Staff
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-bold text-emerald-600 tracking-tight">
              {metrics.verifiedMobileCount}
            </span>
            <Smartphone className="w-4 h-4 text-emerald-500" />
          </div>
          <span className="text-[10px] text-[#8f8f8f] block mt-1">
            {metrics.verifiedWithStaffCount} assisted by store staff
          </span>
        </div>
      </div>

      {/* 3. SEGMENT ENGAGEMENT DEEP DIVE: "Which segment customers spend most time on?" */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Card A: Sofa vs Bed Dwell Time Comparison */}
        <div className="bg-white border border-[#ebebeb] rounded-xl p-4 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#ebebeb] pb-3">
            <div>
              <h3 className="text-xs font-bold text-[#171717] uppercase tracking-wider flex items-center gap-1.5">
                <span>Category Dwell Time</span>
                <span className="text-[#8f8f8f] font-normal">(Sofas vs Beds)</span>
              </h3>
              <p className="text-[11px] text-[#8f8f8f]">
                Percentage of total browsing & visualizer time spent on each product category
              </p>
            </div>
          </div>

          {/* Dual Progress Bar */}
          <div className="space-y-2">
            <div className="w-full h-4 bg-[#f2f2f2] rounded-full overflow-hidden flex shadow-inner">
              <div
                className="h-full bg-amber-500 transition-all duration-500 relative"
                style={{ width: `${metrics.sofaPct}%` }}
                title={`Sofa Time: ${metrics.sofaFormatted} (${metrics.sofaPct}%)`}
              />
              <div
                className="h-full bg-[#502880] transition-all duration-500 relative"
                style={{ width: `${metrics.bedPct}%` }}
                title={`Bed Time: ${metrics.bedFormatted} (${metrics.bedPct}%)`}
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span className="font-semibold text-[#171717]">🛋️ Sofa Segment:</span>
                <span className="font-mono font-bold text-amber-600">{metrics.sofaPct}%</span>
                <span className="text-[10px] text-[#8f8f8f] font-mono">({metrics.sofaFormatted})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#502880]" />
                <span className="font-semibold text-[#171717]">🛏️ Bed Segment:</span>
                <span className="font-mono font-bold text-[#502880]">{metrics.bedPct}%</span>
                <span className="text-[10px] text-[#8f8f8f] font-mono">({metrics.bedFormatted})</span>
              </div>
            </div>
          </div>

          <div className="p-3 bg-[#fafafa] rounded-lg border border-[#ebebeb] text-[11px] text-[#4d4d4d] leading-relaxed">
            <strong>Key Insight:</strong> Customers currently spend{' '}
            <strong className="text-amber-700">{metrics.sofaPct}% of all website engagement</strong> exploring Sofas{' '}
            and <strong className="text-[#502880]">{metrics.bedPct}%</strong> exploring Beds.
          </div>
        </div>

        {/* Card B: Top Furniture Models by Time Spent */}
        <div className="bg-white border border-[#ebebeb] rounded-xl p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#ebebeb] pb-2">
            <div>
              <h3 className="text-xs font-bold text-[#171717] uppercase tracking-wider flex items-center gap-1.5">
                <span>Top Furniture Models by Dwell Time</span>
              </h3>
              <p className="text-[11px] text-[#8f8f8f]">
                Individual models where customers spend the most viewing and customizing time
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {metrics.topModels.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#8f8f8f]">
                Browse the visualizer studio to record customer model dwell times.
              </div>
            ) : (
              metrics.topModels.map((m, idx) => (
                <div key={m.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#171717] flex items-center gap-1.5">
                      <span className="w-4 text-[10px] font-mono text-[#8f8f8f]">#{idx + 1}</span>
                      <span>{m.name}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#171717] font-semibold">
                      {m.formattedTime}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#f2f2f2] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#171717] rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(8, (m.seconds / (metrics.topModels[0]?.seconds || 1)) * 100))}%`
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 3B. CUSTOMER RATINGS, REPORTED PROBLEMS & REVIEWS */}
      <div className="bg-white border border-[#E6DFF2] rounded-xl p-4 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EFEAF7] pb-3">
          <div>
            <h3 className="text-xs font-bold text-[#241B4C] uppercase tracking-wider flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span>Customer Ratings, Problems &amp; Reviews</span>
            </h3>
            <p className="text-[11px] text-[#6B6287]">
              Direct customer scores on Visualized Image Realism, Application Helpfulness, and reported issues
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 inline-flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              <span>Color: {feedbackStats.avgColorRating} / 5</span>
              <span className="text-[10px] font-mono opacity-75">({feedbackStats.colorRatingsCount})</span>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#F5F1FA] border border-[#DCD2EE] text-xs font-semibold text-[#433487] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#433487]" />
              <span>Adjust: {feedbackStats.avgFitRating} / 5</span>
              <span className="text-[10px] font-mono opacity-75">({feedbackStats.fitRatingsCount})</span>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 inline-flex items-center gap-1.5">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>Overall: {feedbackStats.avgImageRating} / 5</span>
              <span className="text-[10px] font-mono opacity-75">({feedbackStats.imageRatingsCount})</span>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-900 inline-flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-blue-700" />
              <span>Staff: {feedbackStats.avgStaffRating} / 5</span>
              <span className="text-[10px] font-mono opacity-75">({feedbackStats.staffRatingsCount})</span>
            </span>
          </div>
        </div>

        {feedbackStats.topLikedFactors.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-emerald-50/70 border border-emerald-200 rounded-lg px-3 py-2">
            <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider inline-flex items-center gap-1">
              <CheckCircle className="w-3 h-3" />
              What Customers Liked (4–5★):
            </span>
            {feedbackStats.topLikedFactors.map((it) => (
              <span
                key={it.tag}
                className="text-[11px] bg-white border border-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full font-medium"
              >
                {it.tag} <strong className="font-mono">({it.count})</strong>
              </span>
            ))}
          </div>
        )}

        {feedbackStats.topIssues.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-[#FFF8F6] border border-[#F8CEC6] rounded-lg px-3 py-2">
            <span className="text-[10px] font-bold text-[#B93D2D] uppercase tracking-wider inline-flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              What Customers Didn&apos;t Like (1–3★):
            </span>
            {feedbackStats.topIssues.map((it) => (
              <span
                key={it.tag}
                className="text-[11px] bg-white border border-[#F8CEC6] text-[#8F1D2C] px-2 py-0.5 rounded-full font-medium"
              >
                {it.tag} <strong className="font-mono">({it.count})</strong>
              </span>
            ))}
          </div>
        )}

        {feedbackStats.topExpectedFeatures.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-[#F5F1FA] border border-[#DCD2EE] rounded-lg px-3 py-2">
            <span className="text-[10px] font-bold text-[#433487] uppercase tracking-wider inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Features Customers Expect:
            </span>
            {feedbackStats.topExpectedFeatures.map((ft) => (
              <span
                key={ft.feature}
                className="text-[11px] bg-white border border-[#DCD2EE] text-[#241B4C] px-2 py-0.5 rounded-full font-medium"
              >
                {ft.feature} <strong className="font-mono">({ft.count})</strong>
              </span>
            ))}
          </div>
        )}

        {feedbackRows.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#6B6287]">
            No customer ratings or feedback submitted yet. When customers rate their visualized image or application helpfulness, their ratings and answers will appear here.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {feedbackRows.slice(0, 6).map((fb, idx) => {
              const { dateStr, timeStr } = formatSessionDateTime(fb.created_at);
              return (
                <div
                  key={fb.id || idx}
                  className="bg-[#FAF8F5] border border-[#E6DFF2] rounded-xl p-3 space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#241B4C] truncate">
                        {fb.customer_name || (fb.customer_phone ? `+91 ${fb.customer_phone}` : 'Wakefit Customer')}
                      </span>
                      <span className="text-[10px] font-mono text-[#6B6287] shrink-0">
                        {dateStr}{timeStr ? ` • ${timeStr}` : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                      {fb.product_name && (
                        <span className="bg-white border border-[#E6DFF2] px-1.5 py-0.5 rounded text-[#433487] font-medium">
                          {fb.product_name}
                        </span>
                      )}
                      {fb.color_rating ? (
                        <span className="bg-amber-50 border border-amber-200 text-amber-900 px-1.5 py-0.5 rounded font-mono font-bold">
                          Color: {fb.color_rating}★
                        </span>
                      ) : null}
                      {fb.fit_rating ? (
                        <span className="bg-[#F5F1FA] border border-[#DCD2EE] text-[#433487] px-1.5 py-0.5 rounded font-mono font-bold">
                          Adjust: {fb.fit_rating}★
                        </span>
                      ) : null}
                      {fb.image_rating ? (
                        <span className={`px-1.5 py-0.5 rounded font-mono font-bold border ${
                          fb.image_rating >= 4
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}>
                          Overall: {fb.image_rating}★
                        </span>
                      ) : null}
                      {fb.staff_rating ? (
                        <span className="bg-blue-50 border border-blue-200 text-blue-800 px-1.5 py-0.5 rounded font-mono font-bold">
                          Staff: {fb.staff_rating}★
                        </span>
                      ) : typeof fb.staff_assisted === 'boolean' ? (
                        <span className={`px-1.5 py-0.5 rounded font-mono font-bold border ${
                          fb.staff_assisted
                            ? 'bg-[#F5F1FA] border-[#DCD2EE] text-[#433487]'
                            : 'bg-rose-50 border-rose-200 text-rose-800'
                        }`}>
                          Staff: {fb.staff_assisted ? 'Yes' : 'No'}
                        </span>
                      ) : null}
                    </div>

                    {Array.isArray(fb.liked_tags) && fb.liked_tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {fb.liked_tags.map((t) => (
                          <span key={t} className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.2 rounded">
                            ✓ {t}
                          </span>
                        ))}
                      </div>
                    )}

                    {Array.isArray(fb.issue_tags) && fb.issue_tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {fb.issue_tags.map((t) => (
                          <span key={t} className="text-[10px] bg-rose-50 text-rose-800 border border-rose-200 px-1.5 py-0.2 rounded">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}

                    {fb.problem_description && (
                      <p className="text-[11px] text-[#8F1D2C] bg-white/80 border border-rose-100 rounded p-1.5">
                        <strong>Problem:</strong> {fb.problem_description}
                      </p>
                    )}

                    {Array.isArray(fb.expected_features) && fb.expected_features.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {fb.expected_features.map((feat) => (
                          <span key={feat} className="text-[10px] bg-[#F5F1FA] text-[#433487] border border-[#DCD2EE] px-1.5 py-0.2 rounded">
                            + {feat}
                          </span>
                        ))}
                      </div>
                    )}

                    {fb.feature_request_note && (
                      <p className="text-[11px] text-[#433487] bg-white/80 border border-[#DCD2EE] rounded p-1.5">
                        <strong>Expected Feature:</strong> {fb.feature_request_note}
                      </p>
                    )}

                    {fb.review_text && (
                      <p className="text-[11px] text-[#241B4C] italic bg-white border border-[#E6DFF2] rounded p-1.5">
                        &ldquo;{fb.review_text}&rdquo;
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. CUSTOMER SESSIONS & LEADS LOG */}
      <div className="bg-white border border-[#ebebeb] rounded-xl shadow-2xs overflow-hidden">
        {/* Table Controls */}
        <div className="p-4 border-b border-[#ebebeb] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-[#fafafa]">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#171717] uppercase tracking-wider">
              Customer Sessions ({filteredSessions.length})
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Filter Pills */}
            <div className="flex items-center bg-white border border-[#ebebeb] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setSegmentFilter('all')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${segmentFilter === 'all' ? 'bg-[#171717] text-white' : 'text-[#4d4d4d] hover:text-[#171717]'
                  }`}
              >
                All Visits
              </button>
              <button
                type="button"
                onClick={() => setSegmentFilter('sofa')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${segmentFilter === 'sofa' ? 'bg-amber-600 text-white' : 'text-[#4d4d4d] hover:text-[#171717]'
                  }`}
              >
                🛋️ Sofas
              </button>
              <button
                type="button"
                onClick={() => setSegmentFilter('bed')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${segmentFilter === 'bed' ? 'bg-[#502880] text-white' : 'text-[#4d4d4d] hover:text-[#171717]'
                  }`}
              >
                🛏️ Beds
              </button>
              <button
                type="button"
                onClick={() => setSegmentFilter('mobile')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${segmentFilter === 'mobile' ? 'bg-[#171717] text-white shadow-xs' : 'text-[#4d4d4d] hover:text-[#171717]'
                  }`}
                title="Filter customers who authenticated with their mobile number"
              >
                <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                <span>Verified Mobile ({metrics.verifiedMobileCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setSegmentFilter('staff')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${segmentFilter === 'staff' ? 'bg-[#502880] text-white shadow-xs' : 'text-[#4d4d4d] hover:text-[#171717]'
                  }`}
                title="Filter customer sessions assisted by store staff"
              >
                <UserCheck className="w-3.5 h-3.5 text-purple-200" />
                <span>Staff Assisted ({metrics.verifiedWithStaffCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setSegmentFilter('leads')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${segmentFilter === 'leads' ? 'bg-emerald-600 text-white' : 'text-[#4d4d4d] hover:text-[#171717]'
                  }`}
              >
                ⭐ Captured Leads ({metrics.leadsCount})
              </button>
            </div>

            {/* Staff Member Selector Dropdown */}
            {uniqueStaffList.length > 0 && (
              <select
                value={selectedStaffCode}
                onChange={(e) => setSelectedStaffCode(e.target.value)}
                className="px-2.5 py-1 text-xs font-semibold bg-white border border-[#ebebeb] rounded-lg text-[#171717] focus:outline-none focus:border-[#171717] cursor-pointer"
                aria-label="Filter by Attending Staff"
              >
                <option value="all">All Staff Members ({uniqueStaffList.length})</option>
                {uniqueStaffList.map((st) => (
                  <option key={st.code} value={st.code}>
                    #{st.code} - {st.name} ({st.count})
                  </option>
                ))}
              </select>
            )}

            {/* Search Input */}
            <div className="relative min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-[#8f8f8f] absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search mobile, staff code (#2540), name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#171717]"
              />
            </div>
          </div>
        </div>

        {/* Attending Staff Roster Quick Bar */}
        {uniqueStaffList.length > 0 && (
          <div className="px-4 py-2.5 bg-[#fbf9fe] border-b border-purple-100 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-[#502880] uppercase tracking-wider flex items-center gap-1 mr-1">
                <UserCheck className="w-3.5 h-3.5 text-[#502880]" />
                <span>Attending Staff ({uniqueStaffList.length}):</span>
              </span>
              <button
                type="button"
                onClick={() => { setSelectedStaffCode('all'); setSegmentFilter('all'); }}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${selectedStaffCode === 'all' && segmentFilter !== 'staff'
                  ? 'bg-[#502880] text-white shadow-2xs'
                  : 'bg-white text-[#502880] border border-purple-200 hover:bg-purple-50'
                  }`}
              >
                All Staff ({sessions.length})
              </button>
              {uniqueStaffList.map((st) => (
                <button
                  key={st.code}
                  type="button"
                  onClick={() => { setSelectedStaffCode(st.code); }}
                  className={`px-2.5 py-1 rounded text-xs transition-all cursor-pointer flex items-center gap-1.5 ${selectedStaffCode === st.code
                    ? 'bg-[#502880] text-white font-bold shadow-2xs ring-2 ring-purple-400/40'
                    : 'bg-white text-[#4d4d4d] border border-purple-200 hover:text-[#502880] hover:bg-purple-50'
                    }`}
                  title={`Show sessions attended by ${st.name} (${st.location || 'Store'})`}
                >
                  <span className="font-mono font-bold text-[#502880] bg-purple-100/60 px-1 py-0.2 rounded text-[10px]">
                    #{st.code}
                  </span>
                  <span className="font-medium">{st.name}</span>
                  <span className="text-[10px] font-mono opacity-80">({st.count})</span>
                </button>
              ))}
            </div>

            <div className="text-[11px] text-purple-900 font-medium hidden lg:flex items-center gap-1">
              <span>{metrics.verifiedWithStaffCount} customer consultations attended by store staff</span>
            </div>
          </div>
        )}

        {/* Table View */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#ebebeb] bg-[#fdfdfd] text-[#8f8f8f] font-mono text-[11px] uppercase tracking-wider">
                <th className="py-2.5 px-4 font-semibold">Date</th>
                <th className="py-2.5 px-4 font-semibold">Time</th>
                <th className="py-2.5 px-4 font-semibold">Customer (Mobile Number)</th>
                <th className="py-2.5 px-4 font-semibold text-[#502880] bg-purple-50/70 border-x border-purple-100">Attended by</th>
                <th className="py-2.5 px-4 font-semibold">Contact & Channel</th>
                <th className="py-2.5 px-4 font-semibold">Time Used</th>
                <th className="py-2.5 px-4 font-semibold">Primary Segment</th>
                <th className="py-2.5 px-4 font-semibold">Models Explored</th>
                <th className="py-2.5 px-4 font-semibold text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ebebeb]">
              {filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-xs text-[#8f8f8f]">
                    No customer activity matching this filter.
                  </td>
                </tr>
              ) : (
                filteredSessions.map((s) => {
                  const hasPhone = Boolean(s.customer_phone);
                  const hasLead = Boolean(s.customer_name || s.customer_phone);
                  const resolvedStaff = s.employee_code ? employeeService.getEmployeeByCodeSync(s.employee_code) : null;
                  const empCode = s.employee_code;
                  const empName = s.employee_name || resolvedStaff?.name || (empCode ? `Staff #${empCode}` : null);
                  const empLocation = s.employee_location || resolvedStaff?.location;
                  const { dateStr, timeStr } = formatSessionDateTime(s.last_active_at || s.created_at);

                  return (
                    <tr key={`${s.session_id}__${s.customer_phone || ''}`} className="hover:bg-[#fafafa] transition-colors">
                      {/* 1. Date */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {dateStr ? (
                          <span className="text-xs font-semibold text-[#171717] inline-flex items-center gap-1.5 font-sans">
                            <Calendar className="w-3 h-3 text-[#502880] shrink-0" />
                            <span>{dateStr}</span>
                          </span>
                        ) : (
                          <span className="text-[11px] font-mono text-[#8f8f8f]">—</span>
                        )}
                      </td>

                      {/* 2. Time */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {timeStr ? (
                          <span className="text-[11px] text-[#4d4d4d] font-mono inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#8f8f8f] shrink-0" />
                            <span>{timeStr}</span>
                          </span>
                        ) : (
                          <span className="text-[11px] font-mono text-[#8f8f8f]">Just now</span>
                        )}
                      </td>

                      {/* 3. Customer / Mobile Number */}
                      <td className="py-3 px-4">
                        {hasPhone ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono font-bold text-xs text-[#171717]">
                                +91 {s.customer_phone}
                              </span>
                              <span className="text-[9px] font-mono bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-bold inline-flex items-center gap-0.5">
                                <Smartphone className="w-2.5 h-2.5" />
                                VERIFIED
                              </span>
                            </div>
                            <span className="text-[11px] text-[#4d4d4d] block font-medium">
                              {s.customer_name || 'Wakefit Customer'}
                            </span>
                            {empCode ? (
                              <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#502880] bg-purple-50 border border-purple-200/80 px-1.5 py-0.5 rounded">
                                <UserCheck className="w-2.5 h-2.5 text-[#502880]" />
                                <span>Attended by: Code {empCode}</span>
                              </div>
                            ) : (
                              <span className="text-[9px] font-mono text-[#8f8f8f] bg-[#f5f5f5] px-1 py-0.2 rounded inline-block">
                                Self-service
                              </span>
                            )}
                            <span className="text-[10px] text-[#8f8f8f] block font-mono">
                              ID: {s.session_id.slice(0, 10)}...
                            </span>
                          </div>
                        ) : hasLead ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[#171717]">{s.customer_name}</span>
                              <span className="text-[9px] font-mono bg-blue-100 text-blue-800 px-1 py-0.2 rounded font-bold">
                                LEAD
                              </span>
                            </div>
                            {empCode && (
                              <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#502880] bg-purple-50 border border-purple-200/80 px-1.5 py-0.5 rounded">
                                <UserCheck className="w-2.5 h-2.5 text-[#502880]" />
                                <span>Attended by: Code {empCode}</span>
                              </div>
                            )}
                            <span className="text-[10px] text-[#8f8f8f] block font-mono">
                              ID: {s.session_id.slice(0, 10)}...
                            </span>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <div className="font-mono text-[#4d4d4d] text-[11px]">
                              {s.visitor_id.slice(0, 14)}...
                            </div>
                            <span className="text-[10px] text-[#8f8f8f] block">
                              Unverified Visitor
                            </span>
                            <span className="text-[10px] text-[#8f8f8f] block font-mono">
                              ID: {s.session_id.slice(0, 10)}...
                            </span>
                          </div>
                        )}
                      </td>

                      {/* 2. Attended by Column (Employee Code & Store Staff) */}
                      <td className="py-3 px-4 bg-purple-50/20 border-x border-purple-100/40">
                        {empCode ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono font-bold text-xs text-[#502880] bg-purple-100 border border-purple-300 px-2 py-0.5 rounded-md inline-flex items-center gap-1 shadow-2xs">
                                <UserCheck className="w-3.5 h-3.5 text-[#502880]" />
                                <span>Code: {empCode}</span>
                              </span>
                              <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-1.5 py-0.2 rounded border border-emerald-200">
                                ATTENDED
                              </span>
                            </div>
                            <span className="text-xs font-bold text-[#171717] block">
                              {empName}
                            </span>
                            {empLocation && (
                              <span className="text-[10px] text-[#4d4d4d] flex items-center gap-1 font-medium">
                                <MapPin className="w-2.5 h-2.5 text-[#8f8f8f] shrink-0" />
                                <span>{empLocation}</span>
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] text-[#8f8f8f] bg-[#f5f5f5] border border-[#ebebeb] font-mono">
                              <span>No Employee Code</span>
                            </span>
                            <span className="text-[9px] text-[#a3a3a3] block font-mono">Self-service direct</span>
                          </div>
                        )}
                      </td>

                      {/* 3. Contact Info & WhatsApp Link */}
                      <td className="py-3 px-4">
                        {hasPhone ? (
                          <div className="space-y-1">
                            <a
                              href={`https://wa.me/91${s.customer_phone?.replace(/\D/g, '')}?text=Hi%20${encodeURIComponent(s.customer_name || 'there')}%2C%20this%20is%20${encodeURIComponent(empName || 'Wakefit Team')}%20from%20Wakefit%20${encodeURIComponent(empLocation || 'Studio')}.%20Thank%20you%20for%20designing%20with%20us!`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-mono text-[10px] font-semibold transition-colors"
                              title="Message verified customer directly on WhatsApp"
                            >
                              <Phone className="w-2.5 h-2.5 text-emerald-600" />
                              <span>Chat WhatsApp</span>
                            </a>
                          </div>
                        ) : hasLead ? (
                          <span className="text-[#4d4d4d] text-[11px] font-medium">Lead Captured</span>
                        ) : (
                          <span className="text-[#8f8f8f] text-[11px] italic">Anonymous Visitor</span>
                        )}
                      </td>

                      {/* 4. Time Used */}
                      <td className="py-3 px-4 font-mono">
                        <span className="font-bold text-[#171717]">
                          {getSessionTimeLabel(s)}
                        </span>
                      </td>

                      {/* Primary Segment */}
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${s.primary_segment === 'bed'
                            ? 'bg-purple-100 text-[#502880]'
                            : 'bg-amber-100 text-amber-800'
                            }`}
                        >
                          <span>{s.primary_segment === 'bed' ? '🛏️' : '🛋️'}</span>
                          <span className="capitalize">{s.primary_segment || 'Sofa'}</span>
                        </span>
                      </td>

                      {/* Models Explored */}
                      <td className="py-3 px-4">
                        {s.models_viewed && s.models_viewed.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {s.models_viewed.map((m) => (
                              <span
                                key={m}
                                className="bg-[#f0f0f0] text-[#171717] px-1.5 py-0.2 rounded text-[10px] font-medium"
                              >
                                {m}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[#8f8f8f] text-[11px]">—</span>
                        )}
                      </td>

                      {/* Action / View Details */}
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedSessionForDetail(s)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#171717] bg-white border border-[#ebebeb] hover:border-[#502880] hover:text-[#502880] hover:bg-purple-50/50 rounded-lg transition-all shadow-2xs cursor-pointer active:scale-95 whitespace-nowrap"
                          title="View complete customer details, R2 photos & reviews"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#502880]" />
                          <span>View</span>
                          {(s.r2_images_count || 0) > 0 && (
                            <span className="text-[10px] font-mono bg-[#F5F1FA] text-[#433487] border border-[#DCD2EE] px-1.5 py-0.2 rounded-full">
                              {s.r2_images_count} img
                            </span>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Comprehensive Session & Attending Staff Dossier Modal */}
      {selectedSessionForDetail && (() => {
        const s = selectedSessionForDetail;
        const resolved = s.employee_code ? employeeService.getEmployeeByCodeSync(s.employee_code) : null;
        const empCode = s.employee_code;
        const empName = s.employee_name || resolved?.name || (empCode ? `Staff #${empCode}` : null);
        const empLoc = s.employee_location || resolved?.location || 'Wakefit Store';
        const hasPhone = Boolean(s.customer_phone);

        return (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          >
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#ebebeb] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              {/* Modal Header */}
              <div className="p-4 border-b border-[#ebebeb] flex items-center justify-between bg-[#fafafa]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center text-[#502880] shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#171717] tracking-tight">
                      Customer & Staff Consultation Details
                    </h3>
                    <p className="text-[11px] font-mono text-[#8f8f8f]">
                      Session ID: {s.session_id}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSessionForDetail(null)}
                  className="p-1.5 text-[#8f8f8f] hover:text-[#171717] hover:bg-[#f2f2f2] rounded-lg transition-colors cursor-pointer"
                  aria-label="Close details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 space-y-4 overflow-y-auto">
                {/* Section 1: Attending Employee Details (Large Highlight Card) */}
                <div className="p-4 rounded-xl border border-purple-200 bg-gradient-to-br from-purple-50/70 to-white shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-[#502880] uppercase tracking-wider font-mono flex items-center gap-1">
                      <BadgeCheck className="w-3.5 h-3.5 text-[#502880]" />
                      <span>Attending Store Staff Details</span>
                    </span>
                    {empCode ? (
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-purple-200/80 text-[#502880]">
                        Code #{empCode}
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-gray-100 text-[#8f8f8f]">
                        No Staff Code
                      </span>
                    )}
                  </div>

                  {empCode ? (
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between">
                        <span className="text-base font-bold text-[#171717]">
                          {empName}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded font-bold">
                          VERIFIED ATTENDANT
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#4d4d4d] pt-1">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#502880]" />
                          <span>Store Branch: <strong>{empLoc}</strong></span>
                        </span>
                        <span className="text-[#8f8f8f]">•</span>
                        <span className="flex items-center gap-1 font-mono text-[11px]">
                          <Clock className="w-3 h-3 text-[#8f8f8f]" />
                          <span>Attended Time: {getSessionTimeLabel(s)}</span>
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="py-2 text-xs text-[#8f8f8f] italic leading-relaxed">
                      This customer session was a self-service online visit. No store employee code was entered during this session.
                    </div>
                  )}
                </div>

                {/* Section 2: Customer Lead Info & WhatsApp Action */}
                <div className="p-4 rounded-xl border border-[#ebebeb] bg-white shadow-2xs space-y-3">
                  <span className="text-[10px] font-bold text-[#8f8f8f] uppercase tracking-wider font-mono block">
                    Customer Lead Information
                  </span>

                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold text-[#171717] block">
                        {s.customer_name || 'Wakefit Customer'}
                      </span>
                      <span className="text-xs font-mono font-semibold text-[#171717]">
                        {hasPhone ? `+91 ${s.customer_phone}` : 'No mobile number linked'}
                      </span>
                    </div>

                    {hasPhone && (
                      <a
                        href={`https://wa.me/91${s.customer_phone?.replace(/\D/g, '')}?text=Hi%20${encodeURIComponent(s.customer_name || 'there')}%2C%20this%20is%20${encodeURIComponent(empName || 'Wakefit Team')}%20from%20Wakefit%20${encodeURIComponent(empLoc || 'Studio')}.%20Thank%20you%20for%20designing%20with%20us!`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Chat WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Section 3: Furniture & Studio Activity */}
                <div className="p-4 rounded-xl border border-[#ebebeb] bg-[#fafafa] space-y-3">
                  <span className="text-[10px] font-bold text-[#8f8f8f] uppercase tracking-wider font-mono block">
                    Furniture Engagement & Activity
                  </span>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white p-2 rounded-lg border border-[#ebebeb]">
                      <span className="text-[10px] text-[#8f8f8f] block">Category</span>
                      <span className="text-xs font-bold text-[#171717] capitalize">
                        {s.primary_segment === 'bed' ? '🛏️ Bed' : '🛋️ Sofa'}
                      </span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-[#ebebeb]">
                      <span className="text-[10px] text-[#8f8f8f] block">Visualizations</span>
                      <span className="text-xs font-bold text-purple-600 font-mono">
                        {s.visualizations_count || 0}
                      </span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-[#ebebeb]">
                      <span className="text-[10px] text-[#8f8f8f] block">Time Spent</span>
                      <span className="text-xs font-bold text-[#171717] font-mono">
                        {getSessionTimeLabel(s)}
                      </span>
                    </div>
                  </div>

                  {s.models_viewed && s.models_viewed.length > 0 && (
                    <div>
                      <span className="text-[11px] text-[#4d4d4d] font-semibold block mb-1">
                        Models Explored:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {s.models_viewed.map((m) => (
                          <span
                            key={m}
                            className="px-2 py-0.5 rounded text-[11px] bg-white border border-[#ebebeb] text-[#171717] font-medium"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Section 3B: Customer Room & AI Generated Images (Cloudflare R2) */}
                <div className="p-4 rounded-xl border border-[#E6DFF2] bg-[#FAF8F5] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-[#433487] uppercase tracking-wider font-mono flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#D24B39]" />
                      <span>Stored Room &amp; Generated Images (Cloudflare R2)</span>
                    </span>
                    {sessionVisualizations.length > 0 && (
                      <span className="text-[10px] font-mono bg-[#433487] text-white px-2 py-0.5 rounded-full">
                        {sessionVisualizations.length} saved
                      </span>
                    )}
                  </div>

                  {loadingVisualizations ? (
                    <div className="py-4 text-center text-xs text-[#6B6287] flex items-center justify-center gap-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#433487]" />
                      <span>Loading R2 images...</span>
                    </div>
                  ) : sessionVisualizations.length > 0 ? (
                    <div className="space-y-3">
                      {sessionVisualizations.map((viz, idx) => (
                        <div key={viz.id || idx} className="bg-white rounded-xl border border-[#E6DFF2] p-2.5 space-y-2">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-[#241B4C]">
                              {viz.product_name || 'Staged Furniture'}
                              {viz.product_sku ? ` (${viz.product_sku})` : ''}
                            </span>
                            <span className="font-mono text-[10px] text-[#6B6287] capitalize">
                              {viz.mode || 'sofa'} • {viz.alignment || 'center'}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <span className="text-[10px] font-mono text-[#6B6287] block">Customer Room</span>
                              {viz.roomImageUrl ? (
                                <a href={viz.roomImageUrl} target="_blank" rel="noreferrer" className="block relative group rounded-lg overflow-hidden border border-[#E6DFF2] aspect-video bg-[#FAF8F5]">
                                  <img src={viz.roomImageUrl} alt="Customer room" className="w-full h-full object-cover" />
                                  <span className="absolute bottom-1 right-1 bg-black/65 text-white text-[9px] px-1.5 py-0.5 rounded flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                    Open <ExternalLink className="w-2.5 h-2.5" />
                                  </span>
                                </a>
                              ) : (
                                <div className="rounded-lg border border-dashed border-[#E6DFF2] aspect-video flex items-center justify-center text-[10px] text-[#8E84AD]">
                                  R2 Key Only
                                </div>
                              )}
                            </div>
                            <div className="space-y-1">
                              <span className="text-[10px] font-mono text-[#433487] font-semibold block">AI Generated</span>
                              {viz.generatedImageUrl ? (
                                <a href={viz.generatedImageUrl} target="_blank" rel="noreferrer" className="block relative group rounded-lg overflow-hidden border border-[#E6DFF2] aspect-video bg-[#FAF8F5]">
                                  <img src={viz.generatedImageUrl} alt="AI Generated visualization" className="w-full h-full object-cover" />
                                  <span className="absolute bottom-1 right-1 bg-[#433487]/85 text-white text-[9px] px-1.5 py-0.5 rounded flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                    Open <ExternalLink className="w-2.5 h-2.5" />
                                  </span>
                                </a>
                              ) : (
                                <div className="rounded-lg border border-dashed border-[#E6DFF2] aspect-video flex items-center justify-center text-[10px] text-[#8E84AD]">
                                  R2 Key Only
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#6B6287]">
                      {r2Configured === false
                        ? 'Cloudflare R2 bucket is not bound yet. Enable R2 in Cloudflare Dashboard and add the VISUALIZATIONS_R2 binding in wrangler.jsonc to store room & generated photos.'
                        : 'No R2 visualization images recorded for this session yet.'}
                    </p>
                  )}
                </div>

                {/* Section 3C: Customer Feedback (4 Core Questions & Ratings) for this Session */}
                {(() => {
                  const sessPhone = s.customer_phone ? String(s.customer_phone).replace(/\D/g, '').slice(-10) : '';
                  const sessFeedback = (feedbackBySession.get(s.session_id) || []).filter((fb) => {
                    if (!sessPhone || !fb.customer_phone) return true;
                    return String(fb.customer_phone).replace(/\D/g, '').slice(-10) === sessPhone;
                  });
                  if (sessFeedback.length === 0) return null;
                  return (
                    <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 space-y-2.5">
                      <span className="text-[10px] font-bold text-amber-900 uppercase tracking-wider font-mono flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5 text-amber-600" />
                        <span>Customer Feedback &amp; Ratings ({sessFeedback.length})</span>
                      </span>
                      {sessFeedback.map((fb, idx) => (
                        <div key={fb.id || idx} className="bg-white rounded-lg border border-amber-200/80 p-2.5 space-y-1.5 text-xs">
                          <div className="flex items-center gap-2 flex-wrap">
                            {fb.color_rating ? (
                              <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-mono text-[11px] font-bold">
                                Color: {fb.color_rating}★ / 5
                              </span>
                            ) : null}
                            {fb.fit_rating ? (
                              <span className="px-2 py-0.5 rounded bg-[#F5F1FA] border border-[#DCD2EE] text-[#433487] font-mono text-[11px] font-bold">
                                Adjust: {fb.fit_rating}★ / 5
                              </span>
                            ) : null}
                            {fb.image_rating ? (
                              <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold border ${
                                fb.image_rating >= 4
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : 'bg-amber-50 border-amber-200 text-amber-900'
                              }`}>
                                Overall: {fb.image_rating}★ / 5
                              </span>
                            ) : null}
                            {fb.staff_rating ? (
                              <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-800 font-mono text-[11px] font-bold">
                                Staff: {fb.staff_rating}★ / 5
                              </span>
                            ) : typeof fb.staff_assisted === 'boolean' ? (
                              <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold border ${
                                fb.staff_assisted
                                  ? 'bg-[#F5F1FA] border-[#DCD2EE] text-[#433487]'
                                  : 'bg-rose-50 border-rose-200 text-rose-800'
                              }`}>
                                Staff Assisted: {fb.staff_assisted ? 'Yes' : 'No'}
                              </span>
                            ) : null}
                          </div>
                          {Array.isArray(fb.liked_tags) && fb.liked_tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {fb.liked_tags.map((t) => (
                                <span key={t} className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded">
                                  ✓ {t}
                                </span>
                              ))}
                            </div>
                          )}
                          {Array.isArray(fb.issue_tags) && fb.issue_tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {fb.issue_tags.map((t) => (
                                <span key={t} className="text-[10px] bg-rose-50 text-rose-800 border border-rose-200 px-1.5 py-0.5 rounded">
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                          {fb.problem_description && (
                            <p className="text-[11px] text-[#8F1D2C]">
                              <strong>Problem Noticed:</strong> {fb.problem_description}
                            </p>
                          )}
                          {Array.isArray(fb.expected_features) && fb.expected_features.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {fb.expected_features.map((feat) => (
                                <span key={feat} className="text-[10px] bg-[#F5F1FA] text-[#433487] border border-[#DCD2EE] px-1.5 py-0.5 rounded">
                                  + {feat}
                                </span>
                              ))}
                            </div>
                          )}
                          {fb.feature_request_note && (
                            <p className="text-[11px] text-[#433487]">
                              <strong>Expected Feature:</strong> {fb.feature_request_note}
                            </p>
                          )}
                          {fb.review_text && (
                            <p className="text-[11px] text-[#241B4C] italic">
                              &ldquo;{fb.review_text}&rdquo;
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })()}

                {/* Section 4: Session Reference Details */}
                <div className="p-3 bg-white rounded-lg border border-[#ebebeb] text-[11px] text-[#8f8f8f] space-y-1.5 font-mono">
                  <div className="flex items-center justify-between">
                    <span>Visitor ID:</span>
                    <span className="truncate max-w-[200px] text-[#171717]">{s.visitor_id}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Date:</span>
                    <span className="text-[#171717] font-sans font-semibold flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#502880]" />
                      <span>
                        {s.last_active_at || s.created_at ? (
                          (() => {
                            const d = new Date(s.last_active_at || s.created_at!);
                            return isNaN(d.getTime())
                              ? 'Just now'
                              : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                          })()
                        ) : 'Just now'}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Time:</span>
                    <span className="text-[#171717] font-sans font-semibold flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#502880]" />
                      <span>
                        {s.last_active_at || s.created_at ? (
                          (() => {
                            const d = new Date(s.last_active_at || s.created_at!);
                            return isNaN(d.getTime())
                              ? 'Just now'
                              : d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
                          })()
                        ) : 'Just now'}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-[#ebebeb] bg-[#fafafa] flex items-center justify-between">
                {empCode ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStaffCode(empCode);
                      setSelectedSessionForDetail(null);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-purple-100 hover:bg-purple-200 text-[#502880] transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Filter Sessions Attended by {empName?.split(' ')[0]}</span>
                  </button>
                ) : <div />}

                <button
                  type="button"
                  onClick={() => setSelectedSessionForDetail(null)}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#171717] hover:bg-black text-white transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
