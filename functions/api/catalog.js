// @ts-nocheck
// Cloudflare Pages Function: Edge-Cached Catalog API
// Endpoint: GET /api/catalog?mode=sofa|bed (&fresh=1 to bypass edge cache), POST /api/catalog (purge cache)

const DEFAULT_SUPABASE_URL = 'https://azdbeijixoihiswcjozq.supabase.co';
const DEFAULT_SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6ZGJlaWppeG9paGlzd2Nqb3pxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0MTk2NzEsImV4cCI6MjEwODk5NTY3MX0.NAKCFUaH_0VMz0VD1TiNfZyl11CD-GMq8ycysW0bs-8';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  };
}

function normalizeImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();

  const driveMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
  }
  if (trimmed.includes('dropbox.com')) {
    return trimmed.replace('dl=0', 'raw=1').replace('?dl=1', '?raw=1');
  }

  try {
    const parsed = new URL(trimmed);
    const isImageKit = parsed.hostname.includes('wakefit.co') ||
      parsed.hostname.includes('imagekit.io') ||
      parsed.searchParams.has('tr');
    if (isImageKit) {
      const tr = parsed.searchParams.get('tr') || '';
      if (tr) {
        let newTr = tr.replace(/f-(webp|avif|auto|png)/gi, 'f-jpg');
        if (!newTr.includes('f-jpg')) {
          newTr = newTr ? `${newTr},f-jpg` : 'f-jpg';
        }
        parsed.searchParams.set('tr', newTr);
      } else {
        parsed.searchParams.set('tr', 'f-jpg');
      }
      return parsed.toString();
    }
    if (parsed.hostname.includes('unsplash.com') || parsed.hostname.includes('imgix.net')) {
      parsed.searchParams.delete('auto');
      parsed.searchParams.set('fm', 'jpg');
      return parsed.toString();
    }
    if (parsed.hostname.includes('cloudinary.com')) {
      return trimmed.replace(/\/f_(auto|webp|avif)\//gi, '/f_jpg/');
    }
    if (parsed.hostname.includes('cdn.shopify.com')) {
      parsed.searchParams.set('format', 'jpg');
      return parsed.toString();
    }
  } catch {
    return trimmed;
  }
  return trimmed;
}

function resolveProductUrl(modelName, category, explicitUrl) {
  if (explicitUrl && explicitUrl.trim() !== '' && !explicitUrl.endsWith('/sofas') && !explicitUrl.endsWith('/sofa')) {
    return explicitUrl;
  }
  const cleanName = (modelName || '').trim();
  const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (category === 'bed') return `https://www.wakefit.co/beds/${slug}-upholstered-bed`;
  if (cleanName === 'Virelia' || cleanName === 'Stargazer') return `https://www.wakefit.co/recliners/${slug}-recliner`;
  return `https://www.wakefit.co/sofas/${slug}-sofa`;
}

function resolveDimensions(variantName, modelName, category, explicitLength, explicitWidth, explicitHeight) {
  if (explicitLength || explicitWidth || explicitHeight) {
    const l = explicitLength || '82 in';
    const w = explicitWidth || '35 in';
    const h = explicitHeight || '32 in';
    return { length: l, width: w, height: h, formatted: `${l} × ${w} × ${h}` };
  }
  const vLower = (variantName || '').toLowerCase();
  const isBed = category === 'bed' || vLower.includes('king') || vLower.includes('queen');
  const isRecliner = modelName === 'Virelia' || modelName === 'Stargazer';
  if (isBed) {
    return vLower.includes('queen')
      ? { length: '85 in', width: '64 in', height: '48 in', formatted: '85 in × 64 in × 48 in' }
      : { length: '85 in', width: '76 in', height: '48 in', formatted: '85 in × 76 in × 48 in' };
  }
  if (isRecliner) {
    if (vLower.includes('1') || vLower.includes('single')) return { length: '38 in', width: '38 in', height: '40 in', formatted: '38 in × 38 in × 40 in' };
    if (vLower.includes('2')) return { length: '62 in', width: '38 in', height: '40 in', formatted: '62 in × 38 in × 40 in' };
    return { length: '84 in', width: '38 in', height: '40 in', formatted: '84 in × 38 in × 40 in' };
  }
  if (vLower.includes('1 seater') || vLower.includes('single')) return { length: '36 in', width: '35 in', height: '32 in', formatted: '36 in × 35 in × 32 in' };
  if (vLower.includes('2 seater')) return { length: '60 in', width: '35 in', height: '32 in', formatted: '60 in × 35 in × 32 in' };
  if (vLower.includes('3 seater')) return { length: '82 in', width: '35 in', height: '32 in', formatted: '82 in × 35 in × 32 in' };
  if (vLower.includes('sectional') || vLower.includes('chaise')) return { length: '106 in', width: '63 in', height: '32 in', formatted: '106 in × 63 in × 32 in' };
  if (vLower.includes('corner')) return { length: '95 in', width: '95 in', height: '32 in', formatted: '95 in × 95 in × 32 in' };
  if (vLower.includes('set') || vLower.includes('3+2')) return { length: '82 in + 60 in', width: '35 in', height: '32 in', formatted: '82 in + 60 in × 35 in × 32 in' };
  return { length: '82 in', width: '35 in', height: '32 in', formatted: '82 in × 35 in × 32 in' };
}

async function supabaseGet(supabaseUrl, supabaseKey, path, extraHeaders = {}) {
  return fetch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      ...extraHeaders
    }
  });
}

async function fetchAllVariants(supabaseUrl, supabaseKey) {
  const countRes = await supabaseGet(
    supabaseUrl,
    supabaseKey,
    'variants?is_available=eq.true&select=id',
    { Prefer: 'count=exact', Range: '0-0' }
  );
  const contentRange = countRes.headers.get('content-range') || '';
  const totalMatch = contentRange.match(/\/(\d+)$/);
  const total = totalMatch ? Number(totalMatch[1]) : 0;

  const pageSize = 1000;
  if (total > 0) {
    const pages = Math.ceil(total / pageSize);
    const promises = [];
    for (let i = 0; i < pages; i++) {
      const from = i * pageSize;
      const to = from + pageSize - 1;
      promises.push(
        supabaseGet(supabaseUrl, supabaseKey, 'variants?is_available=eq.true&select=*', {
          Range: `${from}-${to}`
        }).then((r) => (r.ok ? r.json() : []))
      );
    }
    const chunks = await Promise.all(promises);
    return chunks.flat();
  }

  // Fallback sequential paging if count wasn't returned
  const all = [];
  let from = 0;
  while (true) {
    const r = await supabaseGet(supabaseUrl, supabaseKey, 'variants?is_available=eq.true&select=*', {
      Range: `${from}-${from + pageSize - 1}`
    });
    if (!r.ok) break;
    const rows = await r.json();
    if (!Array.isArray(rows) || rows.length === 0) break;
    all.push(...rows);
    if (rows.length < pageSize) break;
    from += pageSize;
  }
  return all;
}

function buildCatalogItems(mode, modelsData, allVariants) {
  const variantsByModel = new Map();
  for (const v of allVariants) {
    if (!v.model_name) continue;
    let list = variantsByModel.get(v.model_name);
    if (!list) {
      list = [];
      variantsByModel.set(v.model_name, list);
    }
    list.push(v);
  }

  const existingModelNames = new Set((modelsData || []).map((m) => m.model_name));
  const syntheticModels = [];
  for (const [modelName, modelVars] of variantsByModel.entries()) {
    if (existingModelNames.has(modelName) || modelVars.length === 0) continue;
    const v = modelVars[0];
    const isBed =
      ['queen', 'king', 'single', 'double'].includes((v.variant || '').toLowerCase()) ||
      modelName.toLowerCase().includes('bed');
    if ((mode === 'bed' && isBed) || (mode === 'sofa' && !isBed)) {
      syntheticModels.push({
        model_name: modelName,
        category: isBed ? 'bed' : 'sofa',
        style: 'Modern Minimalist',
        hero_image: v.image_url,
        tag: 'Best Seller',
        description: `${modelName} with customizable configurations and premium comfort.`,
        product_url: v.product_url || v.product_link,
        product_link: v.product_link || v.product_url,
        length: v.length,
        width: v.width,
        height: v.height,
        is_active: true,
        sort_order: 999
      });
    }
  }

  const effectiveModels = [...(modelsData || []), ...syntheticModels];
  return effectiveModels.map((m) => {
    const modelVariants = variantsByModel.get(m.model_name) || [];
    const firstVar = modelVariants[0];

    const uniqueVariants = Array.from(new Set(modelVariants.map((v) => v.variant))).map((v) => ({ label: v, code: v }));
    const uniqueFabrics = Array.from(new Set(modelVariants.map((v) => v.fabric))).map((f) => ({ label: f, code: f }));
    const colorMap = new Map();
    for (const v of modelVariants) {
      if (!colorMap.has(v.color)) {
        colorMap.set(v.color, v.color_hex || '#999999');
      }
    }
    const uniqueColors = Array.from(colorMap.entries()).map(([colorName, hex]) => ({
      label: colorName,
      code: colorName,
      metadata: { hex }
    }));

    const options = [];
    if (uniqueVariants.length > 0) {
      options.push({ name: mode === 'bed' ? 'Size' : 'Variant', type: 'pills', values: uniqueVariants });
    }
    if (uniqueFabrics.length > 0) {
      options.push({ name: 'Fabric', type: 'pills', values: uniqueFabrics });
    }
    if (uniqueColors.length > 0) {
      options.push({ name: 'Color', type: 'color_swatch', values: uniqueColors });
    }

    const variantsList = modelVariants.map((v) => {
      const resolvedDim = resolveDimensions(v.variant, m.model_name, m.category, v.length || m.length, v.width || m.width, v.height || m.height);
      const resolvedUrl = resolveProductUrl(m.model_name, m.category, v.product_url || v.product_link || m.product_url || m.product_link);
      return {
        sku: v.sku,
        attributes: {
          [mode === 'bed' ? 'Size' : 'Variant']: v.variant,
          Fabric: v.fabric,
          Color: v.color
        },
        price: `₹${Number(v.price).toLocaleString('en-IN')}`,
        mrp: v.mrp ? `₹${Number(v.mrp).toLocaleString('en-IN')}` : undefined,
        cutoutImage: normalizeImageUrl(v.image_url),
        aiPromptTag: `${m.model_name} ${v.variant} in ${v.color} ${v.fabric}`,
        dimensions: resolvedDim.formatted,
        product_url: resolvedUrl,
        product_link: resolvedUrl,
        length: resolvedDim.length,
        width: resolvedDim.width,
        height: resolvedDim.height,
        variant_category: v.variant_category || undefined
      };
    });

    let itemCategory = mode === 'bed' ? 'platform' : 'minimalist';
    const descAndStyle = `${m.style || ''} ${m.description || ''} ${firstVar?.fabric || ''} ${firstVar?.variant || ''}`.toLowerCase();
    if (mode === 'bed') {
      if (descAndStyle.includes('storage') || descAndStyle.includes('hydraulic') || descAndStyle.includes('box')) itemCategory = 'storage';
      else if (descAndStyle.includes('leather')) itemCategory = 'leather';
      else if (descAndStyle.includes('boucle') || descAndStyle.includes('bouclé')) itemCategory = 'boucle';
      else if (descAndStyle.includes('minimal')) itemCategory = 'minimalist';
    } else {
      if (descAndStyle.includes('sectional') || descAndStyle.includes('corner') || descAndStyle.includes('chaise')) itemCategory = 'sectional';
      else if (descAndStyle.includes('leather')) itemCategory = 'leather';
      else if (descAndStyle.includes('boucle') || descAndStyle.includes('bouclé')) itemCategory = 'boucle';
    }

    const modelDim = resolveDimensions(firstVar?.variant, m.model_name, m.category, firstVar?.length || m.length, firstVar?.width || m.width, firstVar?.height || m.height);
    const modelUrl = resolveProductUrl(m.model_name, m.category, firstVar?.product_url || firstVar?.product_link || m.product_url || m.product_link);

    return {
      id: `model-${m.model_name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: m.model_name,
      category: itemCategory,
      style: m.style,
      dimensions: modelDim.formatted,
      fabric: firstVar?.fabric || 'Various Fabrics',
      colors: Array.from(colorMap.values()).length > 0 ? Array.from(colorMap.values()) : ['#b5875f'],
      price: firstVar ? `₹${Number(firstVar.price).toLocaleString('en-IN')}` : '₹19,999',
      imageUrl: normalizeImageUrl(m.hero_image || firstVar?.image_url || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80'),
      tag: m.tag || 'Best Seller',
      description: m.description,
      sku: firstVar?.sku,
      options,
      variants: variantsList,
      product_url: modelUrl,
      product_link: modelUrl,
      length: modelDim.length,
      width: modelDim.width,
      height: modelDim.height
    };
  });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function onRequestPost(context) {
  try {
    const url = new URL(context.request.url);
    const cache = typeof caches !== 'undefined' ? caches.default : null;
    if (cache) {
      await Promise.all([
        cache.delete(new Request(`${url.origin}/api/catalog?mode=sofa`)),
        cache.delete(new Request(`${url.origin}/api/catalog?mode=bed`))
      ]);
    }
    return new Response(JSON.stringify({ success: true, purged: true }), {
      headers: { 'Content-Type': 'application/json', ...corsHeaders() }
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...corsHeaders() }
    });
  }
}

export async function onRequestGet(context) {
  try {
    const url = new URL(context.request.url);
    const mode = url.searchParams.get('mode') === 'bed' ? 'bed' : 'sofa';
    const bypassCache = url.searchParams.get('fresh') === '1';

    const cache = typeof caches !== 'undefined' ? caches.default : null;
    const cacheKey = new Request(`${url.origin}/api/catalog?mode=${mode}`);
    if (cache && !bypassCache) {
      const cached = await cache.match(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const env = context.env || {};
    const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY;

    const filterQuery =
      mode === 'bed'
        ? 'models?is_active=eq.true&order=sort_order.asc&or=(category.eq.bed,tag.ilike.*bed*,style.ilike.*bed*)&select=*'
        : 'models?is_active=eq.true&order=sort_order.asc&or=(category.eq.sofa,category.is.null)&tag=not.ilike.*bed*&style=not.ilike.*bed*&select=*';

    const [modelsRes, allVariants] = await Promise.all([
      supabaseGet(supabaseUrl, supabaseKey, filterQuery).then((r) => (r.ok ? r.json() : [])),
      fetchAllVariants(supabaseUrl, supabaseKey)
    ]);

    const items = buildCatalogItems(mode, Array.isArray(modelsRes) ? modelsRes : [], Array.isArray(allVariants) ? allVariants : []);
    const response = new Response(
      JSON.stringify({
        success: true,
        mode,
        count: items.length,
        cachedAt: new Date().toISOString(),
        items
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
          ...corsHeaders()
        }
      }
    );

    if (cache && items.length > 0 && typeof context.waitUntil === 'function') {
      context.waitUntil(cache.put(cacheKey, response.clone()));
    }

    return response;
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err.message || 'Catalog API error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json', ...corsHeaders() }
      }
    );
  }
}
