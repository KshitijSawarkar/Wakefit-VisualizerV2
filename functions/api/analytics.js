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

    // 2. Upsert Segments if provided
    const segments = payload.segments || [];
    if (Array.isArray(segments) && segments.length > 0) {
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
    }

    return json({
      success: true,
      sessionId: payload.session_id,
      sessionStatus: sessionRes.status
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
    const [segmentsRes, sessionsRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/customer_segment_durations?select=*&order=duration_seconds.desc&limit=50`, {
        headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
      }),
      fetch(`${supabaseUrl}/rest/v1/customer_sessions?select=*&order=last_active_at.desc&limit=50`, {
        headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` }
      })
    ]);

    const segments = segmentsRes.ok ? await segmentsRes.json() : [];
    const sessions = sessionsRes.ok ? await sessionsRes.json() : [];

    return json({
      success: true,
      segments,
      sessions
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
