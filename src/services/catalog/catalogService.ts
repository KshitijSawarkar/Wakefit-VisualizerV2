import { SofaItem, ProductOption, ProductVariant, SofaCategory } from '@/types/visualizer';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

// ===================================================================
// 8 SOFAS MASTER CATALOG (WITH FULL MULTI-TIER VARIANTS)
// ===================================================================
export const SOFA_CATALOG: SofaItem[] = [
  {
    id: 'model-tuvalu',
    name: 'Tuvalu',
    category: 'minimalist',
    style: 'Contemporary Comfort',
    dimensions: '88" W x 38" D x 29" H',
    fabric: 'Textured Bouclé',
    colors: ['#e4ded5', '#768571'],
    price: '₹24,999',
    imageUrl: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80',
    tag: 'Best Seller',
    description: 'Plush, deep-seated silhouette with tailored backrests and premium high-resilience foam cushioning.',
    sku: 'WF-TUV-3S-BOU-OAT',
    options: [
      {
        name: 'Variant',
        type: 'pills',
        values: [
          { label: '2 Seater', code: '2 Seater' },
          { label: '3 Seater', code: '3 Seater' },
          { label: 'Left Sectional', code: 'Left Sectional' }
        ]
      },
      {
        name: 'Fabric',
        type: 'pills',
        values: [
          { label: 'Textured Bouclé', code: 'Textured Bouclé' },
          { label: 'Royal Velvet', code: 'Royal Velvet' }
        ]
      },
      {
        name: 'Color',
        type: 'color_swatch',
        values: [
          { label: 'Oatmeal Cream', code: 'Oatmeal Cream', metadata: { hex: '#e4ded5' } },
          { label: 'Forest Sage', code: 'Forest Sage', metadata: { hex: '#768571' } }
        ]
      }
    ]
  },
  {
    id: 'model-lille',
    name: 'Lille',
    category: 'minimalist',
    style: 'Scandinavian Minimalist',
    dimensions: '82" W x 36" D x 30" H',
    fabric: 'Breathe Flax Linen',
    colors: ['#d7cfc5', '#4a5568'],
    price: '₹22,999',
    imageUrl: 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80',
    tag: 'Popular',
    description: 'Clean Nordic architectural lines, tapered solid wood legs, and breathable structured upholstery.',
    sku: 'WF-LIL-3S-LIN-NAT'
  },
  {
    id: 'model-mirabel',
    name: 'Mirabel',
    category: 'boucle',
    style: 'Modern Elegant',
    dimensions: '86" W x 38" D x 31" H',
    fabric: 'Royal Velvet',
    colors: ['#2c3e50', '#f4f1ea'],
    price: '₹27,999',
    imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80',
    tag: 'Trend',
    description: 'Refined shelter silhouette with supportive lumber cushions and handcrafted seam details.',
    sku: 'WF-MIR-3S-VEL-NVY'
  },
  {
    id: 'model-samos',
    name: 'Samos',
    category: 'minimalist',
    style: 'Compact Versatile',
    dimensions: '78" W x 35" D x 30" H',
    fabric: 'Resilient Weave',
    colors: ['#8a8d91'],
    price: '₹19,999',
    imageUrl: 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=1000&q=80',
    tag: 'Compact',
    description: 'Ergonomic proportioned silhouette perfect for versatile urban living rooms without compromising lounging depth.',
    sku: 'WF-SAM-3S-WEV-GRY'
  },
  {
    id: 'model-curacao',
    name: 'Curacao',
    category: 'sectional',
    style: 'Organic Modern',
    dimensions: '94" W x 40" D x 30" H',
    fabric: 'Chenille Weave',
    colors: ['#b57946'],
    price: '₹31,999',
    imageUrl: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80',
    tag: 'Architectural',
    description: 'Soft flowing contours with relaxed proportions, deep seats, and wrap-around cushioned comfort.',
    sku: 'WF-CUR-3S-CHN-AMB'
  },
  {
    id: 'model-naxos',
    name: 'Naxos',
    category: 'sectional',
    style: 'European Low-Profile',
    dimensions: '110" W x 65" D x 28" H',
    fabric: 'Textured Bouclé',
    colors: ['#e4ded5'],
    price: '₹36,999',
    imageUrl: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80',
    tag: 'Modern',
    description: 'Low-slung architectural profile with expansive chaise options and modern European living styling.',
    sku: 'WF-NAX-LSEC-BOU-OAT'
  },
  {
    id: 'model-lumara',
    name: 'Lumara',
    category: 'boucle',
    style: 'Plush Cloud Lounge',
    dimensions: '90" W x 42" D x 32" H',
    fabric: 'Plush Cloud Bouclé',
    colors: ['#fafafa'],
    price: '₹29,999',
    imageUrl: 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1000&q=80',
    tag: 'Luxury',
    description: 'Supreme comfort with multi-layered down-like padding, broad track arms, and cloud-soft feel.',
    sku: 'WF-LUM-3S-BOU-WHT'
  },
  {
    id: 'model-ovelo',
    name: 'Ovelo',
    category: 'minimalist',
    style: 'Sculptural Curved',
    dimensions: '96" W x 44" D x 30" H',
    fabric: 'Fine Texture Chenille',
    colors: ['#ece8e1'],
    price: '₹34,999',
    imageUrl: 'https://images.unsplash.com/photo-1550581190-9c1c48d21d6c?auto=format&fit=crop&w=1000&q=80',
    tag: 'Statement',
    description: 'Striking curved arc silhouette that serves as a commanding centerpiece for contemporary spaces.',
    sku: 'WF-OVE-3S-CHN-IVR'
  },
  {
    id: 'model-todi',
    name: 'Todi',
    category: 'leather',
    style: 'Urban Tailored',
    dimensions: '84" W x 36" D x 30" H',
    fabric: 'Matte Tan Leatherette',
    colors: ['#9c6f44'],
    price: '₹28,999',
    imageUrl: 'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?auto=format&fit=crop&w=1000&q=80',
    tag: 'Urban',
    description: 'Crisp geometric contours with sturdy internal hardwood framing and clean, modern piping lines.',
    sku: 'WF-TOD-3S-LTH-TAN'
  },
  {
    id: 'model-barcelona-plus',
    name: 'Barcelona Plus',
    category: 'leather',
    style: 'Classic Lounger',
    dimensions: '88" W x 38" D x 34" H',
    fabric: 'Classic Leatherette',
    colors: ['#8d4d29'],
    price: '₹32,999',
    imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80',
    tag: 'Heritage',
    description: 'High-back ergonomic support with expansive armrests and heavy-duty, daily-use durability.',
    sku: 'WF-BAR-3S-LTH-COG'
  },
  {
    id: 'model-talini',
    name: 'Talini',
    category: 'minimalist',
    style: 'Mid-Century Poise',
    dimensions: '82" W x 36" D x 31" H',
    fabric: 'Woven Bamboo Linen',
    colors: ['#d7cfc5'],
    price: '₹23,999',
    imageUrl: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1000&q=80',
    tag: 'Retro Modern',
    description: 'Tailored retro-modern silhouette with button-accented cushions and slender architectural profile.',
    sku: 'WF-TAL-3S-LIN-FLX'
  }
];

export const BED_CATALOG: SofaItem[] = [
  {
    id: 'bed-aurora',
    name: 'Wakefit Aurora Nordic Platform Bed',
    category: 'platform',
    style: 'Scandinavian Zen',
    dimensions: '84" L x 76" W x 38" H',
    fabric: 'Natural Oak Hardwood & Linen',
    colors: ['#c49a6c', '#5c4033', '#8f8f8f'],
    price: '₹19,999',
    imageUrl: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80',
    tag: 'Best Seller',
    description: 'Low-profile solid hardwood platform with floating side ledges and integrated posture slats.',
    sku: 'WF-AUR-KING-OAK',
    options: [
      {
        name: 'Size',
        type: 'pills',
        values: [
          { label: 'Single', code: 'Single' },
          { label: 'Queen (78x60)', code: 'Queen' },
          { label: 'King (78x72)', code: 'King' }
        ]
      },
      {
        name: 'Finish',
        type: 'color_swatch',
        values: [
          { label: 'Natural Oak', code: 'Natural Oak', metadata: { hex: '#c49a6c' } },
          { label: 'Dark Walnut', code: 'Dark Walnut', metadata: { hex: '#5c4033' } },
          { label: 'Ash Grey', code: 'Ash Grey', metadata: { hex: '#8f8f8f' } }
        ]
      }
    ]
  },
  {
    id: 'bed-milan',
    name: 'Wakefit Milan Bouclé Wingback Bed',
    category: 'boucle',
    style: 'Modern Luxury',
    dimensions: '88" L x 72" W x 52" H',
    fabric: 'Plush Heavyweight Wool Bouclé',
    colors: ['#f5f2eb', '#dfdad1', '#4a4744'],
    price: '₹28,499',
    imageUrl: 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef7?auto=format&fit=crop&w=1000&q=80',
    tag: 'Trend',
    description: 'Statement tall upholstered wingback headboard with gentle organic curves and recessed platform base.',
    sku: 'WF-MIL-KING-BOU-IVR',
    options: [
      {
        name: 'Size',
        type: 'pills',
        values: [
          { label: 'Queen (78x60)', code: 'Queen' },
          { label: 'King (78x72)', code: 'King' }
        ]
      },
      {
        name: 'Color',
        type: 'color_swatch',
        values: [
          { label: 'Ivory Bouclé', code: 'Ivory Bouclé', metadata: { hex: '#f5f2eb' } },
          { label: 'Oatmeal', code: 'Oatmeal', metadata: { hex: '#dfdad1' } },
          { label: 'Charcoal', code: 'Charcoal', metadata: { hex: '#4a4744' } }
        ]
      }
    ]
  },
  {
    id: 'bed-manhattan',
    name: 'Wakefit Manhattan Channel Leather Bed',
    category: 'leather',
    style: 'Mid-Century Atelier',
    dimensions: '86" L x 68" W x 46" H',
    fabric: 'Italian Channel Leatherette',
    colors: ['#7c4b2c', '#2c1e18', '#b57946'],
    price: '₹32,999',
    imageUrl: 'https://images.unsplash.com/photo-1616046229478-9901c5536a45?auto=format&fit=crop&w=1000&q=80',
    tag: 'Heritage',
    description: 'Vertical channel-tufted headboard upholstered in vegetable-tanned cognac leatherette with slender bronze frame.',
    sku: 'WF-MAN-KING-LTH-COG'
  },
  {
    id: 'bed-havana',
    name: 'Wakefit Havana Hydraulic Storage Bed',
    category: 'storage',
    style: 'Contemporary Functional',
    dimensions: '85" L x 65" W x 44" H',
    fabric: 'Belgian Washed Linen',
    colors: ['#c9c2b7', '#4f555e', '#888278'],
    price: '₹26,999',
    imageUrl: 'https://images.unsplash.com/photo-1582582621959-48d27397dc69?auto=format&fit=crop&w=1000&q=80',
    tag: 'Smart Living',
    description: 'Smooth pneumatic gas-lift mechanism revealing cavernous under-mattress storage without sacrificing elegance.',
    sku: 'WF-HAV-HYD-LIN-GRY'
  },
  {
    id: 'bed-kyoto',
    name: 'Wakefit Kyoto Tatami Platform Bed',
    category: 'minimalist',
    style: 'Japandi Zen',
    dimensions: '90" L x 74" W x 18" H',
    fabric: 'Smoked Walnut & Woven Flax',
    colors: ['#5a4638', '#d6cec2', '#2f2823'],
    price: '₹23,999',
    imageUrl: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1000&q=80',
    tag: 'Eco-Crafted',
    description: 'Ultra-low minimalist platform bed with extended perimeter ledges crafted from natural grain wood.',
    sku: 'WF-KYO-PLT-WAL-NAT'
  }
];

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
  static getSofaCatalog(category: string = 'all'): SofaItem[] {
    if (category === 'all') return SOFA_CATALOG;
    return SOFA_CATALOG.filter(item => item.category === category);
  }

  static getBedCatalog(category: string = 'all'): SofaItem[] {
    if (category === 'all') return BED_CATALOG;
    return BED_CATALOG.filter(item => item.category === category);
  }

  static getCatalog(mode: 'sofa' | 'bed' = 'sofa', category: string = 'all'): SofaItem[] {
    const catalog = mode === 'bed' ? BED_CATALOG : SOFA_CATALOG;
    if (category === 'all') return catalog;
    return catalog.filter(item => item.category === category);
  }

  static getSofaById(id: string): SofaItem | undefined {
    return SOFA_CATALOG.find(item => item.id === id);
  }

  static getBedById(id: string): SofaItem | undefined {
    return BED_CATALOG.find(item => item.id === id);
  }

  /**
   * Fetches real-time catalog from Supabase Free Tier if configured,
   * otherwise falls back smoothly to the rich in-memory catalog.
   */
  static async fetchCatalogLive(mode: 'sofa' | 'bed' = 'sofa'): Promise<SofaItem[]> {
    if (!isSupabaseConfigured || !supabase) {
      return this.getCatalog(mode);
    }

    try {
      const categoryId = mode === 'bed' ? 'bed' : 'sofa';

      // 1. Check for 2-Sheet Architecture: "models" + "variants"
      let query = supabase
        .from('models')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (mode === 'bed') {
        // Resilient: match category=bed OR tag/style having 'bed'
        query = query.or('category.eq.bed,tag.ilike.%bed%,style.ilike.%bed%');
      } else {
        // Sofas: match category=sofa (or null) and exclude beds
        query = query.or('category.eq.sofa,category.is.null').not('tag', 'ilike', '%bed%').not('style', 'ilike', '%bed%');
      }

      const { data: modelsData, error: modelsErr } = await query;

      if (!modelsErr && modelsData && modelsData.length > 0) {
        const { data: variantsData } = await supabase
          .from('variants')
          .select('*')
          .eq('is_available', true);

        const allVariants = variantsData || [];

        return modelsData.map((m: any) => {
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
              height: resolvedDim.height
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
              height: resolvedDim.height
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
