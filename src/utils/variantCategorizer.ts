/**
 * Sofa & Bed Variant Categorization Engine
 * Automatically classifies variants into intuitive categories:
 * - Regular: 1 Seater, 2 Seater, 3 Seater, 4 Seater, Armchair, Loveseat, etc.
 * - Chaise: 3 Seater Right Aligned Chaise, 1 Seater Left Aligned, Left Sectional, Right Sectional, Lounger, etc.
 * - Corner: Corner 3+2, Corner 3+3, Corner 2+3, Corner 2+2, Set (3+2), etc.
 * - Bed Sizes: Single, Queen, King, Double, Super King.
 */

export type SofaVariantCategory = 'Regular' | 'Chaise' | 'Corner' | 'Bed Sizes' | 'Other';

export interface CategorizedVariantGroup {
  category: SofaVariantCategory;
  label: string;
  badgeColor: string;
  variants: string[];
}

/**
 * Classify any variant string into its logical category
 */
export function categorizeVariant(
  variantName: string,
  isBed: boolean = false,
  explicitCategory?: string
): SofaVariantCategory {
  if (isBed) return 'Bed Sizes';
  
  if (explicitCategory) {
    const expLower = explicitCategory.toLowerCase().trim();
    if (expLower.includes('chaise') || expLower.includes('sectional')) return 'Chaise';
    if (expLower.includes('corner') || expLower.includes('set')) return 'Corner';
    if (expLower.includes('regular') || expLower.includes('seater')) return 'Regular';
  }

  if (!variantName) return 'Regular';

  const v = variantName.toLowerCase().trim();

  // 1. Bed sizes (in case bed data is viewed)
  if (
    v === 'single' ||
    v === 'queen' ||
    v === 'king' ||
    v === 'double' ||
    v.includes('super king') ||
    v.includes('bed size')
  ) {
    return 'Bed Sizes';
  }

  // 2. Corner & Multi-piece Sectional Sets
  // e.g. "Corner 3+2", "Corner 3+3", "Corner 2+3", "Corner 2+2", "Set (3+2)", "Corner Set", "U-Shape"
  if (
    v.includes('corner') ||
    v.includes('+') ||
    v.includes('set') ||
    v.includes('u-shape') ||
    /\b(3\+2|3\+3|2\+3|2\+2|3\+1|2\+1)\b/.test(v)
  ) {
    return 'Corner';
  }

  // 3. Chaise & Aligned Sectionals
  // e.g. "3 Seater Right Aligned Chaise", "1 Seater Left Aligned", "2 Seater Right Aligned",
  // "Left Sectional", "Right Sectional", "Chaise", "Lounger", "L-Shape"
  if (
    v.includes('chaise') ||
    v.includes('sectional') ||
    v.includes('aligned') ||
    v.includes('l-shape') ||
    v.includes('lounger') ||
    v.includes('left') ||
    v.includes('right')
  ) {
    return 'Chaise';
  }

  // 4. Regular Seating
  // e.g. "1 Seater", "2 Seater", "3 Seater", "4 Seater", "Single", "Armchair", "Loveseat", "Standard"
  return 'Regular';
}

/**
 * Deterministic sorter for variants within a category
 */
export function sortVariantsInCategory(a: string, b: string, category: SofaVariantCategory): number {
  const aLower = a.toLowerCase();
  const bLower = b.toLowerCase();

  // Bed Sizes: Single -> Double -> Queen -> King -> Super King
  if (category === 'Bed Sizes') {
    const bedOrder = ['single', 'double', 'queen', 'king', 'super king'];
    const aIdx = bedOrder.findIndex((o) => aLower.includes(o));
    const bIdx = bedOrder.findIndex((o) => bLower.includes(o));
    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
    if (aIdx !== -1) return -1;
    if (bIdx !== -1) return 1;
    return a.localeCompare(b);
  }

  // Regular: 1 Seater -> 2 Seater -> 3 Seater -> 4 Seater
  if (category === 'Regular') {
    const numA = a.match(/\d+/)?.[0] ? parseInt(a.match(/\d+/)![0], 10) : 99;
    const numB = b.match(/\d+/)?.[0] ? parseInt(b.match(/\d+/)![0], 10) : 99;
    if (numA !== numB) return numA - numB;
    return a.localeCompare(b);
  }

  // Chaise: 1s Left -> 1s Right -> 2s Left -> 2s Right -> 3s Left -> 3s Right Chaise
  if (category === 'Chaise') {
    const numA = a.match(/\d+/)?.[0] ? parseInt(a.match(/\d+/)![0], 10) : 99;
    const numB = b.match(/\d+/)?.[0] ? parseInt(b.match(/\d+/)![0], 10) : 99;
    if (numA !== numB) return numA - numB;

    // Prefer Left before Right
    const aLeft = aLower.includes('left');
    const bLeft = bLower.includes('left');
    if (aLeft && !bLeft) return -1;
    if (!aLeft && bLeft) return 1;

    return a.localeCompare(b);
  }

  // Corner: 2+2 -> 2+3 -> 3+2 -> 3+3
  if (category === 'Corner') {
    return a.localeCompare(b);
  }

  return a.localeCompare(b);
}

/**
 * Group an array of variant names into categorized sections with sorted items
 */
export function groupVariantsByCategory(variants: string[], isBed: boolean = false): CategorizedVariantGroup[] {
  if (isBed) {
    const sorted = [...variants].sort((a, b) => sortVariantsInCategory(a, b, 'Bed Sizes'));
    return [
      {
        category: 'Bed Sizes',
        label: 'Bed Sizes',
        badgeColor: 'border-purple-200 bg-purple-50 text-purple-800',
        variants: sorted
      }
    ];
  }

  const buckets: Record<SofaVariantCategory, string[]> = {
    'Regular': [],
    'Chaise': [],
    'Corner': [],
    'Bed Sizes': [],
    'Other': []
  };

  variants.forEach((v) => {
    const cat = categorizeVariant(v, false);
    buckets[cat].push(v);
  });

  const preferredOrder: SofaVariantCategory[] = ['Regular', 'Chaise', 'Corner'];
  const result: CategorizedVariantGroup[] = [];

  preferredOrder.forEach((cat) => {
    const list = buckets[cat];
    if (list.length > 0) {
      list.sort((a, b) => sortVariantsInCategory(a, b, cat));

      let badgeColor = 'border-amber-200 bg-amber-50 text-amber-800';
      if (cat === 'Regular') badgeColor = 'border-blue-200 bg-blue-50 text-blue-800';
      if (cat === 'Chaise') badgeColor = 'border-orange-200 bg-orange-50 text-orange-800';
      if (cat === 'Corner') badgeColor = 'border-emerald-200 bg-emerald-50 text-emerald-800';

      result.push({
        category: cat,
        label: cat,
        badgeColor,
        variants: list
      });
    }
  });

  if (buckets['Other'].length > 0) {
    result.push({
      category: 'Other',
      label: 'Other Variants',
      badgeColor: 'border-slate-200 bg-slate-50 text-slate-800',
      variants: buckets['Other'].sort()
    });
  }

  return result;
}
