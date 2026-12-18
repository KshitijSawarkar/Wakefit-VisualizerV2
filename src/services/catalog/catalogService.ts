import { SofaItem, ProductOption, ProductVariant, SofaCategory } from '@/types/visualizer';
import { supabase, isSupabaseConfigured, fetchAllRows } from '@/lib/supabase';
import { SOFA_CATALOG, BED_CATALOG } from './defaultCatalogData';
export { SOFA_CATALOG, BED_CATALOG } from './defaultCatalogData';

export function normalizeImageUrl(url: string | null | undefined): string {
  if (!url || typeof url !== 'string') return '';
  let trimmed = url.trim();

  // 1. Google Drive: auto-convert share links to direct inline-displayable CDN image URLs
  const driveMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1]) {
    // lh3.googleusercontent.com/d/ID serves pure image/jpeg with inline disposition, perfect for <img src>
    return `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
  }

  // 2. Dropbox: convert dl=0 to raw=1
  if (trimmed.includes('dropbox.com')) {
    return trimmed.replace('dl=0', 'raw=1').replace('?dl=1', '?raw=1');
  }

  // 3. Wakefit & ImageKit (e.g. images.wakefit.co, *.imagekit.io, or URLs with ?tr=)
  // Ensure f-jpg format is forced so CDNs deliver genuine JPEG rather than WebP or AVIF
  try {
    const parsed = new URL(trimmed);
    const isImageKit = parsed.hostname.includes('wakefit.co') ||
      parsed.hostname.includes('imagekit.io') ||
      parsed.searchParams.has('tr');
    if (isImageKit) {
      let tr = parsed.searchParams.get('tr') || '';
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

    // 4. Unsplash
    if (parsed.hostname.includes('unsplash.com')) {
      parsed.searchParams.delete('auto');
      parsed.searchParams.set('fm', 'jpg');
      return parsed.toString();
    }

    // 5. Imgix
    if (parsed.hostname.includes('imgix.net')) {
      parsed.searchParams.delete('auto');
      parsed.searchParams.set('fm', 'jpg');
      return parsed.toString();
    }

    // 6. Cloudinary
    if (parsed.hostname.includes('cloudinary.com')) {
      return trimmed.replace(/\/f_(auto|webp|avif)\//gi, '/f_jpg/');
    }

    // 7. Shopify CDN
    if (parsed.hostname.includes('cdn.shopify.com')) {
      parsed.searchParams.set('format', 'jpg');
      return parsed.toString();
    }
  } catch {
    // If not a parseable URL (e.g. data URL or relative path), return trimmed as-is
    return trimmed;
  }

  return trimmed;
}

/**
 * Lightweight thumbnail URL builder for UI browsing cards & previews.
 * Dramatically shrinks payload size (e.g. w-480 WebP/AVIF on ImageKit and =w480 on Google Drive)
 * while keeping normalizeImageUrl() full-resolution JPEG for AI generation.
 */
export function getThumbnailUrl(url: string | null | undefined, width: number = 480): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;

  // 1. Google Drive: append =w{width} sizing parameter to lh3 CDN
  const driveMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${driveMatch[1]}=w${width}`;
  }

  // 2. Dropbox
  if (trimmed.includes('dropbox.com')) {
    return trimmed.replace('dl=0', 'raw=1').replace('?dl=1', '?raw=1');
  }

  try {
    const parsed = new URL(trimmed);

    // 3. Wakefit & ImageKit (?tr=w-480,q-75,f-auto)
    const isImageKit = parsed.hostname.includes('wakefit.co') ||
      parsed.hostname.includes('imagekit.io') ||
      parsed.searchParams.has('tr');
    if (isImageKit) {
      const existingTr = parsed.searchParams.get('tr') || '';
      const cleanedParts = existingTr
        .split(',')
        .map((p) => p.trim())
        .filter((p) => p && !/^w-\d+$/i.test(p) && !/^q-\d+$/i.test(p) && !/^f-(jpg|jpeg|webp|avif|auto|png)$/i.test(p));
      cleanedParts.push(`w-${width}`, 'q-75', 'f-auto');
      parsed.searchParams.set('tr', cleanedParts.join(','));
      return parsed.toString();
    }

    // 4. Unsplash
    if (parsed.hostname.includes('unsplash.com')) {
      parsed.searchParams.set('w', String(width));
      parsed.searchParams.set('q', '75');
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.delete('fm');
      return parsed.toString();
    }

    // 5. Imgix
    if (parsed.hostname.includes('imgix.net')) {
      parsed.searchParams.set('w', String(width));
      parsed.searchParams.set('q', '75');
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.delete('fm');
      return parsed.toString();
    }

    // 6. Cloudinary
    if (parsed.hostname.includes('cloudinary.com')) {
      if (trimmed.includes('/upload/')) {
        return trimmed.replace('/upload/', `/upload/w_${width},q_auto,f_auto/`);
      }
      return trimmed;
    }

    // 7. Shopify CDN
    if (parsed.hostname.includes('cdn.shopify.com')) {
      parsed.searchParams.set('width', String(width));
      return parsed.toString();
    }
  } catch {
    return trimmed;
  }

  return trimmed;
}

// ===================================================================
// PRODUCT URL & DIMENSIONS RESOLUTION HELPERS
// ===================================================================

export function resolveProductUrl(modelName?: string, category?: string, explicitUrl?: string | null): string {
  if (explicitUrl && explicitUrl.trim() !== '' && !explicitUrl.endsWith('/sofas') && !explicitUrl.endsWith('/sofa')) {
    return explicitUrl;
  }
  const cleanName = (modelName || '').trim();
  const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (category === 'bed') {
    return `https://www.wakefit.co/beds/${slug}-upholstered-bed`;
  }
  if (cleanName === 'Virelia' || cleanName === 'Stargazer') {
    return `https://www.wakefit.co/recliners/${slug}-recliner`;
  }
  return `https://www.wakefit.co/sofas/${slug}-sofa`;
}

export function resolveDimensions(
  variantName?: string,
  modelName?: string,
  category?: string,
  explicitLength?: string | null,
  explicitWidth?: string | null,
  explicitHeight?: string | null
): { length: string; width: string; height: string; formatted: string } {
  if (explicitLength || explicitWidth || explicitHeight) {
    const l = explicitLength || '82 in';
    const w = explicitWidth || '35 in';
    const h = explicitHeight || '32 in';
    return {
      length: l,
      width: w,
      height: h,
      formatted: `${l} × ${w} × ${h}`
    };
  }

  const vLower = (variantName || '').toLowerCase();
  const isBed = category === 'bed' || vLower.includes('king') || vLower.includes('queen');
  const isRecliner = modelName === 'Virelia' || modelName === 'Stargazer';

  if (isBed) {
    if (vLower.includes('queen')) {
      return { length: '85 in', width: '64 in', height: '48 in', formatted: '85 in × 64 in × 48 in' };
    }
    return { length: '85 in', width: '76 in', height: '48 in', formatted: '85 in × 76 in × 48 in' };
  }

  if (isRecliner) {
    if (vLower.includes('1') || vLower.includes('single')) {
      return { length: '38 in', width: '38 in', height: '40 in', formatted: '38 in × 38 in × 40 in' };
    }
    if (vLower.includes('2')) {
      return { length: '62 in', width: '38 in', height: '40 in', formatted: '62 in × 38 in × 40 in' };
    }
    return { length: '84 in', width: '38 in', height: '40 in', formatted: '84 in × 38 in × 40 in' };
  }

  if (vLower.includes('1 seater') || vLower.includes('single')) {
    return { length: '36 in', width: '35 in', height: '32 in', formatted: '36 in × 35 in × 32 in' };
  }
  if (vLower.includes('2 seater')) {
    return { length: '60 in', width: '35 in', height: '32 in', formatted: '60 in × 35 in × 32 in' };
  }
  if (vLower.includes('3 seater')) {
    return { length: '82 in', width: '35 in', height: '32 in', formatted: '82 in × 35 in × 32 in' };
  }
  if (vLower.includes('sectional') || vLower.includes('chaise')) {
    return { length: '106 in', width: '63 in', height: '32 in', formatted: '106 in × 63 in × 32 in' };
  }
  if (vLower.includes('corner')) {
    return { length: '95 in', width: '95 in', height: '32 in', formatted: '95 in × 95 in × 32 in' };
  }
  if (vLower.includes('set') || vLower.includes('3+2')) {
    return { length: '82 in + 60 in', width: '35 in', height: '32 in', formatted: '82 in + 60 in × 35 in × 32 in' };
  }

  return { length: '82 in', width: '35 in', height: '32 in', formatted: '82 in × 35 in × 32 in' };
}

export class CatalogService {
  private static readonly CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

  private static _memoryCache: Record<'sofa' | 'bed', SofaItem[] | null> = {
    sofa: null,
    bed: null
  };

  private static _lastFetchedAt: Record<'sofa' | 'bed', number> = {
    sofa: 0,
    bed: 0
  };

  private static _prefetchedUrls: Set<string> = new Set();

  private static _inFlight: Record<'sofa' | 'bed', Promise<SofaItem[]> | null> = {
    sofa: null,
    bed: null
  };

  /**
   * Fast synchronous getter: checks in-memory cache -> localStorage -> master default list.
   * Eliminates the delay, mismatch, and image jumping when opening the selector or switching modes.
   */
  static getCachedCatalog(mode: 'sofa' | 'bed' = 'sofa'): SofaItem[] {
    if (this._memoryCache[mode] && this._memoryCache[mode]!.length > 0) {
      return this._memoryCache[mode]!;
    }

    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(`wakefit_catalog_cache_${mode}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            this._memoryCache[mode] = parsed;
            return parsed;
          }
        }
      } catch {
        // Fallback to static catalog if localStorage error or quota
      }
    }

    const fallback = mode === 'bed' ? BED_CATALOG : SOFA_CATALOG;
    this._memoryCache[mode] = fallback;
    return fallback;
  }

  static getSofaCatalog(category: string = 'all'): SofaItem[] {
    const catalog = this.getCachedCatalog('sofa');
    if (category === 'all') return catalog;
    return catalog.filter(item => item.category === category);
  }

  static getBedCatalog(category: string = 'all'): SofaItem[] {
    const catalog = this.getCachedCatalog('bed');
    if (category === 'all') return catalog;
    return catalog.filter(item => item.category === category);
  }

  static getCatalog(mode: 'sofa' | 'bed' = 'sofa', category: string = 'all'): SofaItem[] {
    const catalog = this.getCachedCatalog(mode);
    if (category === 'all') return catalog;
    return catalog.filter(item => item.category === category);
  }

  static getSofaById(id: string): SofaItem | undefined {
    return this.getCachedCatalog('sofa').find(item => item.id === id);
  }

  static getBedById(id: string): SofaItem | undefined {
    return this.getCachedCatalog('bed').find(item => item.id === id);
  }

  /**
   * Prefetches the first N catalog thumbnail images into browser cache when idle.
   */
  static prefetchTopThumbnails(mode: 'sofa' | 'bed' = 'sofa', count: number = 8): void {
    if (typeof window === 'undefined') return;
    const items = this.getCachedCatalog(mode).slice(0, count);
    items.forEach((item) => {
      const thumb = getThumbnailUrl(item.imageUrl, 480);
      if (thumb && !this._prefetchedUrls.has(thumb)) {
        this._prefetchedUrls.add(thumb);
        const img = new window.Image();
        img.decoding = 'async';
        img.src = thumb;
      }
    });
  }

  /**
   * Preload both sofa and bed catalogs in background on app startup.
   */
  static preloadCatalogs(): void {
    if (typeof window === 'undefined') return;
    this.fetchCatalogLive('sofa').catch(() => { });
    this.fetchCatalogLive('bed').catch(() => { });
  }

  /**
   * Fetches real-time catalog from Supabase Free Tier if configured,
   * updates the cache (memory + localStorage), and falls back gracefully.
   * Uses a 5-minute TTL to prevent redundant database roundtrips on tab switches.
   */
  static async fetchCatalogLive(mode: 'sofa' | 'bed' = 'sofa', force = false): Promise<SofaItem[]> {
    if (!isSupabaseConfigured || !supabase) {
      return this.getCachedCatalog(mode);
    }

    const now = Date.now();
    if (!force && this._lastFetchedAt[mode] > 0 && now - this._lastFetchedAt[mode] < this.CACHE_TTL_MS) {
      return this.getCachedCatalog(mode);
    }

    if (!force && this._inFlight[mode]) {
      return this._inFlight[mode]!;
    }

    const fetchPromise = (async () => {
      try {
        const items = await this._queryDatabaseCatalog(mode);
        if (items && items.length > 0) {
          this._memoryCache[mode] = items;
          this._lastFetchedAt[mode] = Date.now();
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem(`wakefit_catalog_cache_${mode}`, JSON.stringify(items));
            } catch {
              // Ignore localStorage quota errors
            }
          }
          return items;
        }
        return this.getCachedCatalog(mode);
      } catch (err) {
        console.warn(`[CatalogService] Error fetching ${mode} catalog from Supabase:`, err);
        return this.getCachedCatalog(mode);
      } finally {
        this._inFlight[mode] = null;
      }
    })();

    this._inFlight[mode] = fetchPromise;
    return fetchPromise;
  }

  private static async _queryDatabaseCatalog(mode: 'sofa' | 'bed'): Promise<SofaItem[]> {
    if (!supabase) return [];
    const categoryId = mode === 'bed' ? 'bed' : 'sofa';

    try {
      // 0. Check for Dedicated Tables: "sofa_models"/"sofa_variants" or "bed_models"/"bed_variants"
      const dedicatedModelsTable = mode === 'bed' ? 'bed_models' : 'sofa_models';
      const dedicatedVariantsTable = mode === 'bed' ? 'bed_variants' : 'sofa_variants';

      let modelsData: any[] | null = null;
      let variantsData: any[] | null = null;

      try {
        const { data: dModels, error: dErr } = await supabase
          .from(dedicatedModelsTable)
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true });

        if (!dErr && dModels && dModels.length > 0) {
          const { data: dVars } = await supabase
            .from(dedicatedVariantsTable)
            .select('*')
            .eq('is_available', true);

          modelsData = dModels;
          variantsData = dVars || [];
        }
      } catch {
        // Dedicated tables not created yet; fallback to unified models/variants below
      }

      // 1. Fallback to 2-Sheet Architecture: "models" + "variants" (or unified views)
      if (!modelsData || modelsData.length === 0) {
        let query = supabase
          .from('models')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true });

        if (mode === 'bed') {
          query = query.or('category.eq.bed,tag.ilike.%bed%,style.ilike.%bed%');
        } else {
          query = query.or('category.eq.sofa,category.is.null').not('tag', 'ilike', '%bed%').not('style', 'ilike', '%bed%');
        }

        const client = supabase!;
        const { data: mData } = await query;
        let vData: any[] = [];
        try {
          vData = await fetchAllRows(
            (from, to) => client.from('variants').select('*').eq('is_available', true).range(from, to),
            () => client.from('variants').select('*', { count: 'exact', head: true }).eq('is_available', true)
          );
        } catch (vErr) {
          console.warn('[CatalogService] fetchAllRows variants error, falling back:', vErr);
          const fallbackRes = await client.from('variants').select('*').eq('is_available', true);
          vData = fallbackRes.data || [];
        }

        modelsData = mData || [];
        variantsData = vData || [];
      }

      const allVariants = variantsData || [];

      // Auto-synthesize models for any variants whose model is not in modelsData
      const existingModelNames = new Set((modelsData || []).map((m: any) => m.model_name));
      const syntheticModels: any[] = [];
      const seenModels = new Set<string>();

      for (const v of allVariants) {
        if (v.model_name && !existingModelNames.has(v.model_name) && !seenModels.has(v.model_name)) {
          seenModels.add(v.model_name);
          const isBed = ['queen', 'king', 'single', 'double'].includes((v.variant || '').toLowerCase()) ||
            (v.model_name || '').toLowerCase().includes('bed');

          if ((mode === 'bed' && isBed) || (mode === 'sofa' && !isBed)) {
            syntheticModels.push({
              model_name: v.model_name,
              category: isBed ? 'bed' : 'sofa',
              style: 'Modern Minimalist',
              hero_image: v.image_url,
              tag: 'Best Seller',
              description: `${v.model_name} with customizable configurations and premium comfort.`,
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
      }

      const effectiveModels = [...(modelsData || []), ...syntheticModels];

      if (effectiveModels.length > 0) {
        return effectiveModels.map((m: any) => {
          const modelVariants = allVariants.filter((v: any) => v.model_name === m.model_name);
          const firstVar = modelVariants[0];

          // Unique variants (e.g. 1 Seater, 2 Seater, 3 Seater, Left Sectional, Right Sectional, Corner / King, Queen, Single)
          const uniqueVariants = Array.from(new Set(modelVariants.map((v: any) => v.variant))).map(v => ({
            label: v,
            code: v
          }));

          // Unique fabrics
          const uniqueFabrics = Array.from(new Set(modelVariants.map((v: any) => v.fabric))).map(f => ({
            label: f,
            code: f
          }));

          // Unique colors
          const colorMap = new Map<string, string>();
          modelVariants.forEach((v: any) => {
            if (!colorMap.has(v.color)) {
              colorMap.set(v.color, v.color_hex || '#999999');
            }
          });
          const uniqueColors = Array.from(colorMap.entries()).map(([colorName, hex]) => ({
            label: colorName,
            code: colorName,
            metadata: { hex }
          }));

          const options: ProductOption[] = [];
          if (uniqueVariants.length > 0) {
            options.push({
              name: mode === 'bed' ? 'Size' : 'Variant',
              type: 'pills',
              values: uniqueVariants
            });
          }
          if (uniqueFabrics.length > 0) {
            options.push({
              name: 'Fabric',
              type: 'pills',
              values: uniqueFabrics
            });
          }
          if (uniqueColors.length > 0) {
            options.push({
              name: 'Color',
              type: 'color_swatch',
              values: uniqueColors
            });
          }

          const variantsList: ProductVariant[] = modelVariants.map((v: any) => {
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
              variant_category: (v as any).variant_category || undefined
            };
          });

          // Determine itemCategory intelligently
          let itemCategory: SofaCategory = mode === 'bed' ? 'platform' : 'minimalist';
          const descAndStyle = `${m.style || ''} ${m.description || ''} ${firstVar?.fabric || ''} ${firstVar?.variant || ''}`.toLowerCase();

          if (mode === 'bed') {
            if (descAndStyle.includes('storage') || descAndStyle.includes('hydraulic') || descAndStyle.includes('box')) {
              itemCategory = 'storage';
            } else if (descAndStyle.includes('leather')) {
              itemCategory = 'leather';
            } else if (descAndStyle.includes('boucle') || descAndStyle.includes('bouclé')) {
              itemCategory = 'boucle';
            } else if (descAndStyle.includes('minimal')) {
              itemCategory = 'minimalist';
            } else {
              itemCategory = 'platform';
            }
          } else {
            if (descAndStyle.includes('sectional') || descAndStyle.includes('corner') || descAndStyle.includes('chaise')) {
              itemCategory = 'sectional';
            } else if (descAndStyle.includes('leather')) {
              itemCategory = 'leather';
            } else if (descAndStyle.includes('boucle') || descAndStyle.includes('bouclé')) {
              itemCategory = 'boucle';
            } else {
              itemCategory = 'minimalist';
            }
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

      // 2. Check for User's Single-Sheet Table "catalog"
      const { data: sheetRows, error: sheetError } = await supabase
        .from('catalog')
        .select('*')
        .eq('category', categoryId)
        .eq('is_active', true)
        .order('price', { ascending: true });

      if (!sheetError && sheetRows && sheetRows.length > 0) {
        // Group flat sheet rows by product_name
        const groupedByProduct = new Map<string, any[]>();
        for (const row of sheetRows) {
          const list = groupedByProduct.get(row.product_name) || [];
          list.push(row);
          groupedByProduct.set(row.product_name, list);
        }

        const items: SofaItem[] = [];
        groupedByProduct.forEach((rows, productName) => {
          const firstRow = rows[0];

          // Unique variants (e.g. 1 Seater, 2 Seater, 3 Seater, Left Sectional, Right Sectional, Corner)
          const uniqueVariants = Array.from(new Set(rows.map(r => r.variant))).map(v => ({
            label: v,
            code: v
          }));

          // Unique fabrics
          const uniqueFabrics = Array.from(new Set(rows.map(r => r.fabric))).map(f => ({
            label: f,
            code: f
          }));

          // Unique colors with hex
          const colorMap = new Map<string, string>();
          rows.forEach(r => {
            if (!colorMap.has(r.color)) {
              colorMap.set(r.color, r.color_hex || '#999999');
            }
          });
          const uniqueColors = Array.from(colorMap.entries()).map(([colorName, hex]) => ({
            label: colorName,
            code: colorName,
            metadata: { hex }
          }));

          const options: ProductOption[] = [];
          if (uniqueVariants.length > 0) {
            options.push({
              name: mode === 'bed' ? 'Size' : 'Variant',
              type: 'pills',
              values: uniqueVariants
            });
          }
          if (uniqueFabrics.length > 0) {
            options.push({
              name: 'Fabric',
              type: 'pills',
              values: uniqueFabrics
            });
          }
          if (uniqueColors.length > 0) {
            options.push({
              name: 'Color',
              type: 'color_swatch',
              values: uniqueColors
            });
          }

          // Build SKU variant matrix
          const variants: ProductVariant[] = rows.map(r => {
            const resolvedDim = resolveDimensions(r.variant, r.product_name, r.category, r.length, r.width, r.height);
            const resolvedUrl = resolveProductUrl(r.product_name, r.category, r.product_url || r.product_link);
            return {
              sku: r.sku,
              attributes: {
                [mode === 'bed' ? 'Size' : 'Variant']: r.variant,
                Fabric: r.fabric,
                Color: r.color
              },
              price: `₹${Number(r.price).toLocaleString('en-IN')}`,
              mrp: r.mrp ? `₹${Number(r.mrp).toLocaleString('en-IN')}` : undefined,
              cutoutImage: normalizeImageUrl(r.image_url),
              aiPromptTag: `${r.product_name} ${r.variant} in ${r.color} ${r.fabric}`,
              dimensions: resolvedDim.formatted,
              product_url: resolvedUrl,
              product_link: resolvedUrl,
              length: resolvedDim.length,
              width: resolvedDim.width,
              height: resolvedDim.height,
              variant_category: (r as any).variant_category || undefined
            };
          });

          const flatDim = resolveDimensions(firstRow.variant, productName, firstRow.category, firstRow.length, firstRow.width, firstRow.height);
          const flatUrl = resolveProductUrl(productName, firstRow.category, firstRow.product_url || firstRow.product_link);

          items.push({
            id: `sheet-${productName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
            name: productName,
            category: firstRow.category || (mode === 'bed' ? 'platform' : 'minimalist'),
            style: 'Contemporary Design',
            dimensions: flatDim.formatted,
            fabric: firstRow.fabric,
            colors: Array.from(colorMap.values()),
            price: `₹${Number(firstRow.price).toLocaleString('en-IN')}`,
            imageUrl: normalizeImageUrl(firstRow.image_url),
            tag: firstRow.tag || 'Best Seller',
            description: firstRow.description || `${productName} with customizable seating configurations and premium fabrics.`,
            sku: firstRow.sku,
            options,
            variants,
            product_url: flatUrl,
            product_link: flatUrl,
            length: flatDim.length,
            width: flatDim.width,
            height: flatDim.height
          });
        });

        return items;
      }

      // 2. Fallback to relational products table if single-sheet table is not yet created
      const { data: products, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          category_id,
          style,
          description,
          base_price,
          tag,
          product_options (
            name,
            display_type,
            product_option_values (
              label,
              value_code,
              metadata
            )
          ),
          product_variants (
            sku,
            attributes,
            price,
            mrp,
            dimensions,
            cutout_image_url,
            ai_prompt_tag
          )
        `)
        .eq('category_id', categoryId)
        .eq('is_active', true);

      if (error || !products || products.length === 0) {
        return this.getCatalog(mode);
      }

      return products.map((p: any) => {
        const localFallback = (mode === 'bed' ? BED_CATALOG : SOFA_CATALOG).find(item => item.id === p.id);
        const options = (p.product_options && p.product_options.length > 0)
          ? p.product_options.map((opt: any) => ({
            name: opt.name,
            type: opt.display_type,
            values: opt.product_option_values?.map((v: any) => ({
              label: v.label,
              code: v.value_code,
              metadata: v.metadata
            }))
          }))
          : localFallback?.options;

        const variants = (p.product_variants && p.product_variants.length > 0)
          ? p.product_variants.map((v: any) => ({
            sku: v.sku,
            attributes: v.attributes,
            price: `₹${Number(v.price).toLocaleString('en-IN')}`,
            mrp: v.mrp ? `₹${Number(v.mrp).toLocaleString('en-IN')}` : undefined,
            cutoutImage: v.cutout_image_url,
            aiPromptTag: v.ai_prompt_tag,
            dimensions: v.dimensions
          }))
          : localFallback?.variants;

        const firstVariant = variants?.[0];

        return {
          id: p.id,
          name: p.name,
          category: localFallback?.category || (mode === 'bed' ? 'platform' : 'minimalist'),
          style: p.style,
          dimensions: firstVariant?.dimensions || localFallback?.dimensions || 'Standard Scale',
          fabric: firstVariant?.attributes?.Fabric || localFallback?.fabric || 'Standard Fabric',
          colors: localFallback?.colors || ['#e4ded5', '#768571', '#2e2e2e'],
          price: firstVariant?.price || `₹${Number(p.base_price).toLocaleString('en-IN')}`,
          imageUrl: firstVariant?.cutoutImage || localFallback?.imageUrl || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80',
          tag: p.tag || localFallback?.tag,
          description: p.description,
          sku: firstVariant?.sku || localFallback?.sku,
          options,
          variants
        };
      });
    } catch {
      return this.getCatalog(mode);
    }
  }
}
