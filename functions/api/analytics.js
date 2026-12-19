// @ts-nocheck
// Cloudflare Pages Function: Customer & Segment Analytics API
// Endpoint: /api/analytics (GET, POST, OPTIONS)

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  });
}

function formatDuration(seconds) {
  if (!seconds || seconds <= 0) return '0s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  if (m < 60) return `${m}m ${s}s`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return `${h}h ${remM}m`;
}

function parseDurationToSeconds(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.round(value));
  if (typeof value !== 'string' || !value.trim()) return 0;
  const hMatch = value.match(/(\d+)\s*h/i);
  const mMatch = value.match(/(\d+)\s*m/i);
  const sMatch = value.match(/(\d+)\s*s/i);
  return (hMatch ? Number(hMatch[1]) * 3600 : 0) + (mMatch ? Number(mMatch[1]) * 60 : 0) + (sMatch ? Number(sMatch[1]) : 0);
}

export async function onRequestPost(context) {
  try {
    const payload = await context.request.json();
    const env = context.env || {};
    const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || 'https://azdbeijixoihiswcjozq.supabase.co';
    const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6ZGJlaWppeG9paGlzd2Nqb3pxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0MTk2NzEsImV4cCI6MjEwODk5NTY3MX0.NAKCFUaH_0VMz0VD1TiNfZyl11CD-GMq8ycysW0bs-8';

    if (!payload.session_id) {
      return json({ success: false, error: 'session_id is required' }, 400);
    }

    // Event-based gate: only persist to Supabase when at least one visualization has occurred
    if (!payload.visualizations_count || payload.visualizations_count < 1) {
      return json({
        success: true,
        skipped: 'awaiting_visualization',
        sessionId: payload.session_id
      });
    }

    const totalTimeFormatted =
      payload.total_time_formatted ||
      formatDuration(Number(payload.total_duration_seconds) || 0);

    // 1. Prepare clean Customer Session record (without Email, City, Seconds, Device, Browser, OS)
    const sessionBody = {
      session_id: payload.session_id,
      visitor_id: payload.visitor_id || 'unknown',
      total_time_formatted: totalTimeFormatted,
      primary_segment: payload.primary_segment || 'sofa',
      referrer: payload.referrer || null,
      landing_page: payload.landing_page || null,
      models_viewed: payload.models_viewed || [],
      visualizations_count: payload.visualizations_count || 0,
      downloads_count: payload.downloads_count || 0,
      last_active_at: new Date().toISOString()
    };

    // Only set customer/staff details if non-empty, preventing overwriting with null
    if (payload.customer_phone) sessionBody.customer_phone = String(payload.customer_phone).replace(/\D/g, '').slice(-10);
    if (payload.customer_name) sessionBody.customer_name = String(payload.customer_name).trim();
    if (payload.employee_code) sessionBody.employee_code = String(payload.employee_code).trim();
    if (payload.employee_name) sessionBody.employee_name = String(payload.employee_name).trim();
    if (payload.employee_location) sessionBody.employee_location = String(payload.employee_location).trim();

    // Redundant encoding in text fields so employee code is never lost even if remote columns do not exist
    if (sessionBody.employee_code) {
      const staffTag = `[Staff:${sessionBody.employee_code}:${sessionBody.employee_name || ''}:${sessionBody.employee_location || ''}]`;
      if (!sessionBody.referrer || !sessionBody.referrer.includes('[Staff:')) {
        sessionBody.referrer = (sessionBody.referrer || 'Direct Visit') + ' ' + staffTag;
      }
      if (!sessionBody.landing_page || !sessionBody.landing_page.includes('wf_emp=')) {
        const base = sessionBody.landing_page || 'https://wakefit-visualizer.pages.dev/';
        sessionBody.landing_page = base + (base.includes('?') ? '&' : '?') + `wf_emp=${sessionBody.employee_code}`;
      }
    }

    // Persist buffered session events in a single batch insert (avoids stacking duplicate auth rows)
    const incomingEvents = Array.isArray(payload.events) ? payload.events : [];
    const hasAuthEventInBatch = incomingEvents.some(e => e && e.event_name === 'auth_employee_verified');
    if (sessionBody.employee_code && payload.includeAuthEvent && !hasAuthEventInBatch) {
      incomingEvents.push({
        session_id: payload.session_id,
        visitor_id: payload.visitor_id || 'unknown',
        event_name: 'auth_employee_verified',
        segment_type: 'auth',
        segment_name: sessionBody.employee_code,
        metadata: {
          employee_code: sessionBody.employee_code,
          employee_name: sessionBody.employee_name,
          employee_location: sessionBody.employee_location,
          customer_phone: sessionBody.customer_phone,
          customer_name: sessionBody.customer_name
        }
      });
    }

    if (incomingEvents.length > 0) {
      try {
        await fetch(`${supabaseUrl}/rest/v1/customer_events`, {
          method: 'POST',
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(incomingEvents)
        });
      } catch {}
    }

    // 1. Upsert Customer Session record to Supabase REST with iterative PGRST204 column compatibility
    let sessionResStatus = null;
    try {
      let currentBody = { ...sessionBody };
      let sessionRes = null;

      for (let attempt = 0; attempt < 8; attempt++) {
        sessionRes = await fetch(`${supabaseUrl}/rest/v1/customer_sessions?on_conflict=session_id`, {
          method: 'POST',
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates'
          },
          body: JSON.stringify(currentBody)
        });
        sessionResStatus = sessionRes.status;

        if (sessionRes.ok || sessionRes.status !== 400) {
          break;
        }

        const errText = await sessionRes.text().catch(() => '');
        const match = errText.match(/Could not find the '([^']+)' column/i);
        if (match && match[1]) {
          const missingCol = match[1];
          if (missingCol === 'total_time_formatted') {
            delete currentBody.total_time_formatted;
            currentBody.total_duration_seconds = parseDurationToSeconds(totalTimeFormatted);
          } else if (missingCol in currentBody) {
            delete currentBody[missingCol];
          } else {
            break;
          }
        } else {
          // Generic fallback if PostgREST error message format differs
          delete currentBody.total_time_formatted;
          currentBody.total_duration_seconds = parseDurationToSeconds(totalTimeFormatted);
          delete currentBody.employee_code;
          delete currentBody.employee_name;
          delete currentBody.employee_location;
        }
      }
    } catch (supaErr) {
      console.warn('[Analytics Function] Supabase session sync note:', supaErr);
    }

    // 2. Upsert Segments if provided
    const segments = payload.segments || [];
    if (Array.isArray(segments) && segments.length > 0) {
      try {
        const segmentRows = segments.map(s => ({
          session_id: payload.session_id,
          visitor_id: payload.visitor_id || 'unknown',
          segment_type: s.type,
          segment_name: s.name,
          duration_seconds: s.seconds || 0,
          interactions_count: s.interactions || 0,
          last_active_at: new Date().toISOString()
        }));

        await fetch(`${supabaseUrl}/rest/v1/customer_segment_durations?on_conflict=session_id,segment_type,segment_name`, {
          method: 'POST',
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates'
          },
          body: JSON.stringify(segmentRows)
        });
      } catch (segErr) {
        console.warn('[Analytics Function] Segments sync note:', segErr);
      }
    }

    // 3. Fallback to Cloudflare KV if bound in project
    const kv = env.ANALYTICS_KV || env.WAKEFIT_KV || env.KV;
    if (kv && typeof kv.put === 'function') {
      try {
        await kv.put(`sess:${payload.session_id}`, JSON.stringify(sessionBody), {
          expirationTtl: 60 * 60 * 24 * 60 // 60 days
        });
        if (payload.customer_phone) {
          await kv.put(`lead:${payload.customer_phone}`, JSON.stringify({
            phone: payload.customer_phone,
            name: payload.customer_name || 'Wakefit Customer',
            sessionId: payload.session_id,
            lastActive: new Date().toISOString()
          }), {
            expirationTtl: 60 * 60 * 24 * 180 // 180 days
          });
        }
      } catch (kvErr) {
        console.warn('[Analytics Function] KV sync note:', kvErr);
      }
    }

    return json({
      success: true,
      sessionId: payload.session_id,
      sessionStatus: sessionResStatus
    });

  } catch (err) {
    return json({ success: false, error: err.message }, 500);
  }
}

export async function onRequestGet(context) {
  try {
    const env = context.env || {};
    const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || 'https://azdbeijixoihiswcjozq.supabase.co';
    const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6ZGJlaWppeG9paGlzd2Nqb3pxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0MTk2NzEsImV4cCI6MjEwODk5NTY3MX0.NAKCFUaH_0VMz0VD1TiNfZyl11CD-GMq8ycysW0bs-8';

    // Query top segments and recent customer sessions
    let segments = [];
    let sessions = [];
    let supabaseTableReady = false;

    try {
      const [segmentsRes, sessionsRes, staffEventsRes, visEventsRes, r2VizRes] = await Promise.all([
        fetch(`${supabaseUrl}/rest/v1/customer_segment_durations?select=*&order=duration_seconds.desc&limit=50`, {
          headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
        }),
        fetch(`${supabaseUrl}/rest/v1/customer_sessions?select=*&visualizations_count=gte.1&order=last_active_at.desc&limit=100`, {
          headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
        }),
        fetch(`${supabaseUrl}/rest/v1/customer_events?event_name=eq.auth_employee_verified&order=created_at.desc&limit=200`, {
          headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
        }),
        fetch(`${supabaseUrl}/rest/v1/customer_events?event_name=eq.generate_visualization&order=created_at.desc&limit=500`, {
          headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
        }),
        fetch(`${supabaseUrl}/rest/v1/customer_visualizations?select=session_id,visitor_id,customer_phone,employee_code,mode,product_name,created_at&order=created_at.desc&limit=500`, {
          headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
        })
      ]);

      if (sessionsRes.ok) {
        sessions = await sessionsRes.json();
        supabaseTableReady = true;
      }
      if (segmentsRes.ok) {
        segments = await segmentsRes.json();
      }

      // Map employee codes from auth_employee_verified events
      let staffEvents = [];
      if (staffEventsRes && staffEventsRes.ok) {
        staffEvents = await staffEventsRes.json();
      }

      const sessionStaffMap = new Map();
      const phoneStaffMap = new Map();

      for (const ev of staffEvents) {
        const meta = ev.metadata || {};
        const empCode = ev.segment_name || meta.employee_code;
        const empName = meta.employee_name;
        const empLoc = meta.employee_location;
        const custPhone = meta.customer_phone;
        const custName = meta.customer_name;

        if (ev.session_id && !sessionStaffMap.has(ev.session_id)) {
          sessionStaffMap.set(ev.session_id, {
            employee_code: empCode,
            employee_name: empName,
            employee_location: empLoc,
            customer_phone: custPhone,
            customer_name: custName
          });
        }

        if (custPhone) {
          const cleanP = String(custPhone).replace(/\D/g, '').slice(-10);
          if (cleanP && !phoneStaffMap.has(cleanP)) {
            phoneStaffMap.set(cleanP, {
              employee_code: empCode,
              employee_name: empName,
              employee_location: empLoc,
              customer_name: custName
            });
          }
        }
      }

      // Map strictly visualized models per session from generate_visualization events
      let visEvents = [];
      if (visEventsRes && visEventsRes.ok) {
        visEvents = await visEventsRes.json();
      }
      const sessionVisualizedMap = new Map();
      const sessionEventMetaMap = new Map();
      for (const ev of visEvents) {
        const model = String(ev.segment_name || ev.metadata?.active_model || '').trim();
        if (ev.session_id) {
          if (!sessionVisualizedMap.has(ev.session_id)) {
            sessionVisualizedMap.set(ev.session_id, new Set());
          }
          if (model) sessionVisualizedMap.get(ev.session_id).add(model);

          const curMeta = sessionEventMetaMap.get(ev.session_id) || {
            visitor_id: ev.visitor_id || 'unknown',
            count: 0,
            maxSec: 0,
            primary_segment: ev.metadata?.primary_segment || ev.metadata?.category || 'sofa',
            last_active_at: ev.created_at
          };
          curMeta.count += 1;
          const sec = Number(ev.metadata?.time_in_session_sec || 0);
          if (sec > curMeta.maxSec) curMeta.maxSec = sec;
          if (ev.created_at && (!curMeta.last_active_at || ev.created_at > curMeta.last_active_at)) {
            curMeta.last_active_at = ev.created_at;
          }
          sessionEventMetaMap.set(ev.session_id, curMeta);
        }
      }

      // Map R2 visualization rows by session_id AND by (session_id, phone) to untangle any historical mixed sessions
      let r2Rows = [];
      if (r2VizRes && r2VizRes.ok) {
        r2Rows = await r2VizRes.json();
      }
      const r2CountBySession = new Map();
      const r2MetaBySession = new Map();
      const r2BySessionPhone = new Map(); // session_id -> Map<phoneKey, { rows, models, latest, empCode }>

      for (const r of (Array.isArray(r2Rows) ? r2Rows : [])) {
        if (!r.session_id) continue;
        r2CountBySession.set(r.session_id, (r2CountBySession.get(r.session_id) || 0) + 1);
        if (!r2MetaBySession.has(r.session_id)) {
          r2MetaBySession.set(r.session_id, r);
        }
        if (r.product_name) {
          if (!sessionVisualizedMap.has(r.session_id)) {
            sessionVisualizedMap.set(r.session_id, new Set());
          }
          sessionVisualizedMap.get(r.session_id).add(String(r.product_name).trim());
        }

        const pKey = r.customer_phone ? String(r.customer_phone).replace(/\D/g, '').slice(-10) : '';
        if (pKey) {
          if (!r2BySessionPhone.has(r.session_id)) {
            r2BySessionPhone.set(r.session_id, new Map());
          }
          const phoneMap = r2BySessionPhone.get(r.session_id);
          const cur = phoneMap.get(pKey) || { rows: [], models: new Set(), latest: r.created_at, empCode: r.employee_code };
          cur.rows.push(r);
          if (r.product_name) cur.models.add(String(r.product_name).trim());
          if (r.created_at && (!cur.latest || r.created_at > cur.latest)) cur.latest = r.created_at;
          if (!cur.empCode && r.employee_code) cur.empCode = r.employee_code;
          phoneMap.set(pKey, cur);
        }
      }

      // Recover any visualized sessions whose customer_sessions row previously missed due to schema mismatch
      const existingSessionIds = new Set(sessions.map((s) => s.session_id));
      const allRecoveredIds = new Set([...sessionEventMetaMap.keys(), ...r2CountBySession.keys()]);
      for (const sid of allRecoveredIds) {
        if (existingSessionIds.has(sid)) continue;
        const evMeta = sessionEventMetaMap.get(sid);
        const r2Meta = r2MetaBySession.get(sid);
        const staff = sessionStaffMap.get(sid);
        const models = sessionVisualizedMap.has(sid) ? Array.from(sessionVisualizedMap.get(sid)) : [];
        const visCount = Math.max(evMeta?.count || 0, r2CountBySession.get(sid) || 0);
        if (visCount < 1) continue;

        sessions.push({
          session_id: sid,
          visitor_id: evMeta?.visitor_id || r2Meta?.visitor_id || 'unknown',
          customer_phone: staff?.customer_phone || r2Meta?.customer_phone || null,
          customer_name: staff?.customer_name || null,
          employee_code: staff?.employee_code || r2Meta?.employee_code || null,
          employee_name: staff?.employee_name || null,
          employee_location: staff?.employee_location || null,
          total_duration_seconds: evMeta?.maxSec || 0,
          total_time_formatted: formatDuration(evMeta?.maxSec || 0),
          primary_segment: evMeta?.primary_segment || r2Meta?.mode || 'sofa',
          models_viewed: models,
          visualizations_count: visCount,
          downloads_count: 0,
          r2_images_count: r2CountBySession.get(sid) || 0,
          last_active_at: evMeta?.last_active_at || r2Meta?.created_at || new Date().toISOString()
        });
      }

      // Attach employee code, R2 photo count, and strictly visualized models, AND split any historical multi-customer sessions
      const finalSessions = [];
      for (const s of sessions) {
        const phoneGroups = r2BySessionPhone.get(s.session_id);
        if (phoneGroups && phoneGroups.size > 1) {
          for (const [pKey, group] of phoneGroups.entries()) {
            const pStaff = phoneStaffMap.get(pKey) || sessionStaffMap.get(s.session_id);
            finalSessions.push({
              ...s,
              split_by_phone: true,
              customer_phone: pKey,
              customer_name: pStaff?.customer_name || (s.customer_phone === pKey ? s.customer_name : null),
              employee_code: s.employee_code || group.empCode || pStaff?.employee_code || null,
              employee_name: s.employee_name || pStaff?.employee_name || null,
              employee_location: s.employee_location || pStaff?.employee_location || null,
              models_viewed: Array.from(group.models),
              visualizations_count: group.rows.length,
              r2_images_count: group.rows.length,
              last_active_at: group.latest || s.last_active_at
            });
          }
          continue;
        }

        s.r2_images_count = r2CountBySession.get(s.session_id) || s.r2_images_count || 0;
        if (!s.visualizations_count || s.visualizations_count < 1) {
          s.models_viewed = [];
        } else if (sessionVisualizedMap.has(s.session_id)) {
          s.models_viewed = Array.from(sessionVisualizedMap.get(s.session_id));
        }
        const evLast = sessionEventMetaMap.get(s.session_id)?.last_active_at;
        const r2Last = r2MetaBySession.get(s.session_id)?.created_at;
        const newestTs = [s.last_active_at, evLast, r2Last].filter(Boolean).sort().pop();
        if (newestTs) s.last_active_at = newestTs;

        const staff = sessionStaffMap.get(s.session_id) || (s.customer_phone ? phoneStaffMap.get(s.customer_phone) : null);
        if (staff) {
          if (!s.employee_code && staff.employee_code) s.employee_code = staff.employee_code;
          if (!s.employee_name && staff.employee_name) s.employee_name = staff.employee_name;
          if (!s.employee_location && staff.employee_location) s.employee_location = staff.employee_location;
          if (!s.customer_phone && staff.customer_phone) s.customer_phone = staff.customer_phone;
          if (!s.customer_name && staff.customer_name) s.customer_name = staff.customer_name;
        }

        // Fallback: extract from landing_page or referrer if encoded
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
          }
        }
        finalSessions.push(s);
      }
      sessions = finalSessions;
    } catch (queryErr) {
      console.warn('[Analytics Function] Supabase query note:', queryErr);
    }

    // Secondary source: Cloudflare KV if bound
    const kv = env.ANALYTICS_KV || env.WAKEFIT_KV || env.KV;
    if (sessions.length === 0 && kv && typeof kv.list === 'function') {
      try {
        const list = await kv.list({ prefix: 'sess:', limit: 50 });
        for (const key of list.keys) {
          const raw = await kv.get(key.name);
          if (raw) {
            try { sessions.push(JSON.parse(raw)); } catch {}
          }
        }
      } catch (kvReadErr) {
        console.warn('[Analytics Function] KV read note:', kvReadErr);
      }
    }

    // Strictly return only sessions where at least one visualization occurred, sorted newest first
    sessions = sessions
      .filter((s) => (s?.visualizations_count || 0) >= 1)
      .sort((a, b) => new Date(b.last_active_at || b.created_at || 0).getTime() - new Date(a.last_active_at || a.created_at || 0).getTime());

    return json({
      success: true,
      segments,
      sessions,
      supabaseTableReady
    });

  } catch (err) {
    return json({ success: false, error: err.message }, 500);
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  });
}
