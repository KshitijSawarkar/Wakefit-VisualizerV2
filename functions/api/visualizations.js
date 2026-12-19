// @ts-nocheck
// Cloudflare Pages Function: Customer Room & Generated Image Storage (Cloudflare R2)
// Endpoint: /api/visualizations (GET, POST, OPTIONS)

const DEFAULT_SUPABASE_URL = 'https://azdbeijixoihiswcjozq.supabase.co';
const DEFAULT_SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6ZGJlaWppeG9paGlzd2Nqb3pxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0MTk2NzEsImV4cCI6MjEwODk5NTY3MX0.NAKCFUaH_0VMz0VD1TiNfZyl11CD-GMq8ycysW0bs-8';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  };
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders()
    }
  });
}

function sanitizeSegment(val, fallback) {
  const cleaned = String(val || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  return cleaned || fallback;
}

function getExtFromMime(mime) {
  const m = String(mime || '').toLowerCase();
  if (m.includes('png')) return 'png';
  if (m.includes('webp')) return 'webp';
  return 'jpg';
}

async function dataUriOrUrlToBytes(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  if (trimmed.startsWith('data:')) {
    const match = trimmed.match(/^data:([^;]+);base64,([\s\S]+)$/);
    if (!match) return null;
    const mime = match[1] || 'image/png';
    const binaryStr = atob(match[2]);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    return { bytes, mime };
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const res = await fetch(trimmed);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const mime = res.headers.get('content-type') || 'image/png';
    return { bytes: new Uint8Array(buf), mime };
  }

  return null;
}

async function sha256ShortHex(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest).slice(0, 8))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Uploads both the customer room image (deduplicated per session via SHA-256)
 * and the AI-generated image to Cloudflare R2, and records their keys in Supabase.
 */
export async function persistVisualizationPairToR2({
  env = {},
  sessionId,
  visitorId,
  customerPhone,
  employeeCode,
  mode = 'sofa',
  productName,
  productSku,
  alignment = 'center',
  roomBytes,
  roomMime = 'image/jpeg',
  generatedBytes,
  generatedMime = 'image/png'
}) {
  const r2 = env.VISUALIZATIONS_R2 || env.R2_BUCKET || env.WAKEFIT_R2;
  if (!r2 || typeof r2.put !== 'function') {
    return { stored: false, reason: 'r2_binding_missing' };
  }

  if (!roomBytes || !generatedBytes) {
    return { stored: false, reason: 'missing_image_bytes' };
  }

  const safeVisitor = sanitizeSegment(visitorId, 'anon_visitor');
  const safeSession = sanitizeSegment(sessionId, `sess_${crypto.randomUUID().slice(0, 8)}`);
  const roomHash = await sha256ShortHex(roomBytes);
  const roomExt = getExtFromMime(roomMime);
  const genExt = getExtFromMime(generatedMime);
  const vizId = crypto.randomUUID().slice(0, 12);

  const roomKey = `visualizations/${safeVisitor}/${safeSession}/room_${roomHash}.${roomExt}`;
  const generatedKey = `visualizations/${safeVisitor}/${safeSession}/generated_${vizId}.${genExt}`;

  // Upload customer room image once per unique photo inside the session
  const existingRoom = typeof r2.head === 'function' ? await r2.head(roomKey).catch(() => null) : null;
  if (!existingRoom) {
    await r2.put(roomKey, roomBytes, {
      httpMetadata: {
        contentType: roomMime || 'image/jpeg',
        cacheControl: 'private, max-age=31536000'
      },
      customMetadata: {
        sessionId: safeSession,
        visitorId: safeVisitor,
        kind: 'customer_room'
      }
    });
  }

  // Upload AI generated image
  await r2.put(generatedKey, generatedBytes, {
    httpMetadata: {
      contentType: generatedMime || 'image/png',
      cacheControl: 'private, max-age=31536000'
    },
    customMetadata: {
      sessionId: safeSession,
      visitorId: safeVisitor,
      kind: 'ai_generated',
      productName: String(productName || '').slice(0, 100),
      mode: String(mode || 'sofa')
    }
  });

  // Record pairing metadata in Supabase
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY;

  try {
    await fetch(`${supabaseUrl}/rest/v1/customer_visualizations`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        session_id: sessionId || safeSession,
        visitor_id: visitorId || safeVisitor,
        customer_phone: customerPhone ? String(customerPhone).replace(/\D/g, '').slice(-10) : null,
        employee_code: employeeCode ? String(employeeCode).trim() : null,
        mode: mode || 'sofa',
        product_name: productName || null,
        product_sku: productSku || null,
        alignment: alignment || 'center',
        room_image_key: roomKey,
        generated_image_key: generatedKey
      })
    });
  } catch (dbErr) {
    console.warn('[Visualizations R2] Supabase metadata insert note:', dbErr);
  }

  return {
    stored: true,
    roomKey,
    generatedKey
  };
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const env = context.env || {};

    if (!body.roomImage || !body.generatedImage) {
      return json({ success: false, error: 'roomImage and generatedImage are required.' }, 400);
    }

    const [roomData, genData] = await Promise.all([
      dataUriOrUrlToBytes(body.roomImage),
      dataUriOrUrlToBytes(body.generatedImage)
    ]);

    if (!roomData || !genData) {
      return json({ success: false, error: 'Could not decode roomImage or generatedImage.' }, 400);
    }

    const res = await persistVisualizationPairToR2({
      env,
      sessionId: body.sessionId,
      visitorId: body.visitorId,
      customerPhone: body.customerPhone,
      employeeCode: body.employeeCode,
      mode: body.mode,
      productName: body.productName,
      productSku: body.productSku,
      alignment: body.alignment,
      roomBytes: roomData.bytes,
      roomMime: roomData.mime,
      generatedBytes: genData.bytes,
      generatedMime: genData.mime
    });

    return json({ success: true, ...res });
  } catch (err) {
    return json({ success: false, error: err.message || 'R2 upload error' }, 500);
  }
}

export async function onRequestGet(context) {
  try {
    const url = new URL(context.request.url);
    const env = context.env || {};
    const r2 = env.VISUALIZATIONS_R2 || env.R2_BUCKET || env.WAKEFIT_R2;
    const key = url.searchParams.get('key');

    // Mode 1: Stream a specific R2 object by key (?key=visualizations/...)
    if (key) {
      if (!key.startsWith('visualizations/') || key.includes('..')) {
        return json({ success: false, error: 'Invalid object key' }, 400);
      }
      if (!r2 || typeof r2.get !== 'function') {
        return json({ success: false, error: 'R2 bucket is not configured.' }, 503);
      }

      const obj = await r2.get(key);
      if (!obj) {
        return json({ success: false, error: 'Image not found in R2.' }, 404);
      }

      const headers = new Headers(corsHeaders());
      if (typeof obj.writeHttpMetadata === 'function') {
        obj.writeHttpMetadata(headers);
      }
      if (!headers.get('Content-Type')) {
        headers.set('Content-Type', key.endsWith('.png') ? 'image/png' : 'image/jpeg');
      }
      headers.set('Cache-Control', 'private, max-age=86400');

      return new Response(obj.body, { headers });
    }

    // Mode 2: List saved visualization pairs for a session (?session_id=...&customer_phone=...)
    const sessionId = url.searchParams.get('session_id');
    const rawCustomerPhone = url.searchParams.get('customer_phone');
    const filterPhone = rawCustomerPhone ? String(rawCustomerPhone).replace(/\D/g, '').slice(-10) : '';
    const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY;

    const r2Configured = Boolean(r2 && typeof r2.get === 'function');
    if (!sessionId) {
      return json({ success: true, r2Configured, visualizations: [] });
    }

    const res = await fetch(
      `${supabaseUrl}/rest/v1/customer_visualizations?session_id=eq.${encodeURIComponent(sessionId)}&order=created_at.desc&limit=50`,
      {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`
        }
      }
    );

    if (!res.ok) {
      return json({ success: true, r2Configured, tableReady: false, visualizations: [] });
    }

    const rawRows = await res.json();
    const rows = (Array.isArray(rawRows) ? rawRows : []).filter((row) => {
      if (!filterPhone || !row.customer_phone) return true;
      const rowPhone = String(row.customer_phone).replace(/\D/g, '').slice(-10);
      return !rowPhone || rowPhone === filterPhone;
    });
    const visualizations = rows.map((row) => ({
      ...row,
      roomImageUrl: r2Configured && row.room_image_key
        ? `/api/visualizations?key=${encodeURIComponent(row.room_image_key)}`
        : null,
      generatedImageUrl: r2Configured && row.generated_image_key
        ? `/api/visualizations?key=${encodeURIComponent(row.generated_image_key)}`
        : null
    }));

    return json({ success: true, r2Configured, tableReady: true, visualizations });
  } catch (err) {
    return json({ success: false, error: err.message || 'R2 fetch error' }, 500);
  }
}
