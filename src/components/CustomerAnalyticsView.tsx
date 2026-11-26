'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { analyticsTracker, AnalyticsTracker, formatDuration } from '@/services/analytics/analyticsTracker';
import {
  Clock,
  Users,
  BarChart3,
  Smartphone,
  Laptop,
  Download,
  RefreshCw,
  Search,
  Filter,
  CheckCircle,
  Sparkles,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Layers,
  TrendingUp,
  HelpCircle,
  KeyRound,
  UserCheck,
  BadgeCheck
} from 'lucide-react';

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
  customer_email?: string;
  customer_city?: string;
  employee_code?: string;
  employee_name?: string;
  employee_location?: string;
  total_duration_seconds: number;
  active_dwell_seconds: number;
  primary_segment: string;
  device_type: string;
  browser: string;
  os: string;
  models_viewed?: string[];
  visualizations_count?: number;
  downloads_count?: number;
  created_at?: string;
  last_active_at?: string;
  segments?: { type: string; name: string; seconds: number; interactions: number }[];
}

export const CustomerAnalyticsView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [segments, setSegments] = useState<SegmentStat[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<'all' | 'sofa' | 'bed' | 'leads' | 'mobile' | 'staff'>('all');
  const [selectedStaffCode, setSelectedStaffCode] = useState<string>('all');
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [supabaseTableReady, setSupabaseTableReady] = useState<boolean | null>(null);

  // Fetch analytics from Server API, Supabase, with automatic fallback to client local cache
  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      let combinedSessions: SessionRow[] = [];
      let mappedSegments: SegmentStat[] = [];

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
          const [sessRes, segRes] = await Promise.all([
            supabase
              .from('customer_sessions')
              .select('*')
              .order('last_active_at', { ascending: false })
              .limit(100),
            supabase
              .from('customer_segment_durations')
              .select('*')
              .order('duration_seconds', { ascending: false })
              .limit(100)
          ]);

          if (sessRes.error && sessRes.error.code === 'PGRST205') {
            setSupabaseTableReady(false);
          } else if (sessRes.data) {
            setSupabaseTableReady(true);
            if (sessRes.data.length > 0) {
              const sessionMap = new Map<string, SessionRow>();
              for (const s of combinedSessions) {
                sessionMap.set(s.session_id, s);
              }
              for (const s of sessRes.data) {
                sessionMap.set(s.session_id, s);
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
        const sessionMap = new Map<string, SessionRow>();
        for (const s of combinedSessions) {
          sessionMap.set(s.session_id, s);
        }
        for (const s of summary.recentSessions) {
          if (!sessionMap.has(s.session_id)) {
            sessionMap.set(s.session_id, s);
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

      setSessions(combinedSessions);
      setSegments(mappedSegments);
    } catch (err) {
      console.warn('[AnalyticsView] Using fallback analytics summary:', err);
      const summary = AnalyticsTracker.getLocalAnalyticsSummary();
      setSessions(summary.recentSessions || []);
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
      totalSec += s.total_duration_seconds || 0;
      totalVisualizations += s.visualizations_count || 0;

      if (s.customer_name || s.customer_phone || s.customer_email) {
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
        if (s.primary_segment === 'bed') bedSec += s.total_duration_seconds;
        else sofaSec += s.total_duration_seconds;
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
    const map = new Map<string, { code: string; name: string; count: number }>();
    for (const s of sessions) {
      if (s.employee_code) {
        const existing = map.get(s.employee_code) || {
          code: s.employee_code,
          name: s.employee_name || `Staff #${s.employee_code}`,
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
        (s.customer_city && s.customer_city.toLowerCase().includes(q)) ||
        (s.customer_email && s.customer_email.toLowerCase().includes(q)) ||
        (s.employee_code && s.employee_code.toLowerCase().includes(q)) ||
        (s.employee_name && s.employee_name.toLowerCase().includes(q)) ||
        (s.employee_location && s.employee_location.toLowerCase().includes(q));

      if (segmentFilter === 'sofa' && s.primary_segment !== 'sofa') return false;
      if (segmentFilter === 'bed' && s.primary_segment !== 'bed') return false;
      if (segmentFilter === 'leads' && (!s.customer_name && !s.customer_phone && !s.customer_email)) return false;
      if (segmentFilter === 'mobile' && !s.customer_phone) return false;
      if (segmentFilter === 'staff' && !s.employee_code) return false;

      if (selectedStaffCode !== 'all' && s.employee_code !== selectedStaffCode) {
        return false;
      }

      return matchesSearch;
    });
  }, [sessions, searchQuery, segmentFilter, selectedStaffCode]);

  // Export Analytics CSV
  const exportAnalyticsCsv = () => {
    if (sessions.length === 0) return;

    const headers = [
      'Session ID',
      'Visitor ID',
      'Customer Mobile (+91)',
      'Customer Name',
      'Email',
      'City',
      'Attending Employee Code',
      'Attending Employee Name',
      'Store Location',
      'Total Time (seconds)',
      'Total Time (formatted)',
      'Primary Segment',
      'Device',
      'Browser',
      'OS',
      'Models Explored',
      'Visualizations',
      'Downloads',
      'Created At'
    ];

    const rows = sessions.map((s) => [
      `"${s.session_id}"`,
      `"${s.visitor_id}"`,
      `"${s.customer_phone ? '+91 ' + s.customer_phone : ''}"`,
      `"${s.customer_name || ''}"`,
      `"${s.customer_email || ''}"`,
      `"${s.customer_city || ''}"`,
      `"${s.employee_code || ''}"`,
      `"${s.employee_name || ''}"`,
      `"${s.employee_location || ''}"`,
      s.total_duration_seconds || 0,
      `"${formatDuration(s.total_duration_seconds || 0)}"`,
      `"${s.primary_segment || 'sofa'}"`,
      `"${s.device_type || 'desktop'}"`,
      `"${s.browser || ''}"`,
      `"${s.os || ''}"`,
      `"${(s.models_viewed || []).join(', ')}"`,
      s.visualizations_count || 0,
      s.downloads_count || 0,
      `"${s.created_at || s.last_active_at || ''}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wakefit_customer_analytics_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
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

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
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
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  segmentFilter === 'all' ? 'bg-[#171717] text-white' : 'text-[#4d4d4d] hover:text-[#171717]'
                }`}
              >
                All Visits
              </button>
              <button
                type="button"
                onClick={() => setSegmentFilter('sofa')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  segmentFilter === 'sofa' ? 'bg-amber-600 text-white' : 'text-[#4d4d4d] hover:text-[#171717]'
                }`}
              >
                🛋️ Sofas
              </button>
              <button
                type="button"
                onClick={() => setSegmentFilter('bed')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  segmentFilter === 'bed' ? 'bg-[#502880] text-white' : 'text-[#4d4d4d] hover:text-[#171717]'
                }`}
              >
                🛏️ Beds
              </button>
              <button
                type="button"
                onClick={() => setSegmentFilter('mobile')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${
                  segmentFilter === 'mobile' ? 'bg-[#171717] text-white shadow-xs' : 'text-[#4d4d4d] hover:text-[#171717]'
                }`}
                title="Filter customers who authenticated with their mobile number"
              >
                <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                <span>Verified Mobile ({metrics.verifiedMobileCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setSegmentFilter('staff')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${
                  segmentFilter === 'staff' ? 'bg-[#502880] text-white shadow-xs' : 'text-[#4d4d4d] hover:text-[#171717]'
                }`}
                title="Filter customer sessions assisted by store staff"
              >
                <UserCheck className="w-3.5 h-3.5 text-purple-200" />
                <span>Staff Assisted ({metrics.verifiedWithStaffCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setSegmentFilter('leads')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  segmentFilter === 'leads' ? 'bg-emerald-600 text-white' : 'text-[#4d4d4d] hover:text-[#171717]'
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

        {/* Table View */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#ebebeb] bg-[#fdfdfd] text-[#8f8f8f] font-mono text-[11px] uppercase tracking-wider">
                <th className="py-2.5 px-4 font-semibold">Customer (Mobile Number)</th>
                <th className="py-2.5 px-4 font-semibold">Contact & Channel</th>
                <th className="py-2.5 px-4 font-semibold">Attending Staff</th>
                <th className="py-2.5 px-4 font-semibold">Time Used</th>
                <th className="py-2.5 px-4 font-semibold">Primary Segment</th>
                <th className="py-2.5 px-4 font-semibold">Models Explored</th>
                <th className="py-2.5 px-4 font-semibold">Device</th>
                <th className="py-2.5 px-4 font-semibold text-right">Last Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ebebeb]">
              {filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-[#8f8f8f]">
                    No customer activity matching this filter.
                  </td>
                </tr>
              ) : (
                filteredSessions.map((s) => {
                  const hasPhone = Boolean(s.customer_phone);
                  const hasLead = Boolean(s.customer_name || s.customer_phone || s.customer_email);
                  return (
                    <tr key={s.session_id} className="hover:bg-[#fafafa] transition-colors">
                      {/* Customer / Mobile Number */}
                      <td className="py-3 px-4">
                        {hasPhone ? (
                          <div className="space-y-0.5">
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
                            <span className="text-[10px] text-[#8f8f8f] block font-mono">
                              ID: {s.session_id.slice(0, 10)}...
                            </span>
                          </div>
                        ) : hasLead ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[#171717]">{s.customer_name}</span>
                              <span className="text-[9px] font-mono bg-blue-100 text-blue-800 px-1 py-0.2 rounded font-bold">
                                LEAD
                              </span>
                            </div>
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

                      {/* Contact Info & WhatsApp Link */}
                      <td className="py-3 px-4">
                        {hasPhone ? (
                          <div className="space-y-1">
                            <a
                              href={`https://wa.me/91${s.customer_phone?.replace(/\D/g, '')}?text=Hi%20${encodeURIComponent(s.customer_name || 'there')}%2C%20thank%20you%20for%20designing%20with%20Wakefit%20Studio!`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-mono text-[10px] font-semibold transition-colors"
                              title="Message verified customer directly on WhatsApp"
                            >
                              <Phone className="w-2.5 h-2.5 text-emerald-600" />
                              <span>Chat WhatsApp</span>
                            </a>
                            {s.customer_email && (
                              <div className="flex items-center gap-1 text-[10px] text-[#8f8f8f]">
                                <Mail className="w-3 h-3" />
                                <span>{s.customer_email}</span>
                              </div>
                            )}
                            {s.customer_city && (
                              <div className="flex items-center gap-1 text-[10px] text-[#8f8f8f]">
                                <MapPin className="w-3 h-3" />
                                <span>{s.customer_city}</span>
                              </div>
                            )}
                          </div>
                        ) : hasLead ? (
                          <div className="space-y-0.5">
                            {s.customer_email && (
                              <div className="flex items-center gap-1 text-[11px] text-[#8f8f8f]">
                                <Mail className="w-3 h-3" />
                                <span>{s.customer_email}</span>
                              </div>
                            )}
                            {s.customer_city && (
                              <div className="flex items-center gap-1 text-[10px] text-[#8f8f8f]">
                                <MapPin className="w-3 h-3" />
                                <span>{s.customer_city}</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#8f8f8f] text-[11px] italic">Anonymous Visitor</span>
                        )}
                      </td>

                      {/* Attending Staff */}
                      <td className="py-3 px-4">
                        {s.employee_code ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono font-bold text-xs text-[#502880] bg-purple-50 border border-purple-200 px-1.5 py-0.5 rounded inline-flex items-center gap-1">
                                <UserCheck className="w-2.5 h-2.5 text-[#502880]" />
                                <span>#{s.employee_code}</span>
                              </span>
                            </div>
                            <span className="text-[11px] font-semibold text-[#171717] block">
                              {s.employee_name || 'Store Staff'}
                            </span>
                            {s.employee_location && (
                              <span className="text-[10px] text-[#8f8f8f] block flex items-center gap-1">
                                <MapPin className="w-2.5 h-2.5 shrink-0" />
                                <span>{s.employee_location}</span>
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#8f8f8f] italic">
                            Self-service
                          </span>
                        )}
                      </td>

                      {/* Time Used */}
                      <td className="py-3 px-4 font-mono">
                        <span className="font-bold text-[#171717]">
                          {formatDuration(s.total_duration_seconds || 0)}
                        </span>
                        {s.active_dwell_seconds > 0 && s.active_dwell_seconds !== s.total_duration_seconds && (
                          <span className="text-[10px] text-[#8f8f8f] block">
                            Active: {formatDuration(s.active_dwell_seconds)}
                          </span>
                        )}
                      </td>

                      {/* Primary Segment */}
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                            s.primary_segment === 'bed'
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

                      {/* Device */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 text-[11px] text-[#4d4d4d]">
                          {s.device_type === 'mobile' ? (
                            <Smartphone className="w-3.5 h-3.5 text-[#8f8f8f]" />
                          ) : (
                            <Laptop className="w-3.5 h-3.5 text-[#8f8f8f]" />
                          )}
                          <span className="capitalize">{s.device_type || 'Desktop'}</span>
                        </div>
                        <span className="text-[10px] text-[#8f8f8f] block">
                          {s.browser} • {s.os}
                        </span>
                      </td>

                      {/* Last Active */}
                      <td className="py-3 px-4 text-right text-[11px] font-mono text-[#8f8f8f]">
                        {s.last_active_at || s.created_at
                          ? new Date(s.last_active_at || s.created_at!).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : 'Just now'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
