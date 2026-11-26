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

export async function onRequestPost(context) {
  try {
    const payload = await context.request.json();
    const env = context.env || {};
    const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || 'https://azdbeijixoihiswcjozq.supabase.co';
    const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!payload.session_id) {
      return json({ success: false, error: 'session_id is required' }, 400);
    }

    if (!supabaseKey) {
      // Return 200 acknowledge even if no key in local dev
      return json({ success: true, mode: 'local_acknowledged' });
    }

    // 1. Upsert Customer Session record to Supabase REST
    const sessionBody = {
      session_id: payload.session_id,
      visitor_id: payload.visitor_id || 'unknown',
      customer_name: payload.customer_name || null,
      customer_phone: payload.customer_phone || null,
      customer_email: payload.customer_email || null,
      customer_city: payload.customer_city || null,
      total_duration_seconds: payload.total_duration_seconds || 0,
      active_dwell_seconds: payload.active_dwell_seconds || 0,
      primary_segment: payload.primary_segment || 'sofa',
      device_type: payload.device_type || 'desktop',
      browser: payload.browser || 'Unknown',
      os: payload.os || 'Unknown',
      referrer: payload.referrer || null,
      landing_page: payload.landing_page || null,
      models_viewed: payload.models_viewed || [],
      visualizations_count: payload.visualizations_count || 0,
      downloads_count: payload.downloads_count || 0,
      last_active_at: new Date().toISOString()
    };

    // 1. Upsert Customer Session record to Supabase REST if available
    let sessionResStatus = null;
    try {
      const sessionRes = await fetch(`${supabaseUrl}/rest/v1/customer_sessions`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'resolution=merge-duplicates'
        },
        body: JSON.stringify(sessionBody)
      });
      sessionResStatus = sessionRes.status;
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

        await fetch(`${supabaseUrl}/rest/v1/customer_segment_durations`, {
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
    const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseKey) {
      return json({ success: false, error: 'Database key not configured' }, 500);
    }

    // Query top segments and recent customer sessions
    let segments = [];
    let sessions = [];
    let supabaseTableReady = false;

    try {
      const [segmentsRes, sessionsRes] = await Promise.all([
        fetch(`${supabaseUrl}/rest/v1/customer_segment_durations?select=*&order=duration_seconds.desc&limit=50`, {
          headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
        }),
        fetch(`${supabaseUrl}/rest/v1/customer_sessions?select=*&order=last_active_at.desc&limit=50`, {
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
