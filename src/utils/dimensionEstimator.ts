import { SofaItem, AlignmentOption } from '@/types/visualizer';

export interface DimensionEstimate {
  furnitureType: 'sofa' | 'bed';
  referenceHeightInches: number; // 17.5 for sofa, 23 for bed
  estimatedWallWidthInches: number;
  estimatedWallWidthFormatted: string; // e.g. "11 ft 6 in"
  wallXPctStart: number; // 0 to 100
  wallXPctEnd: number;   // 0 to 100
  wallYPct: number;      // 0 to 100 (vertical height of wall marker)
  furnitureXPctStart: number; // 0 to 100
  furnitureXPctEnd: number;   // 0 to 100
  furnitureYPct: number;      // 0 to 100
  confidence: 'ai_detected' | 'estimated' | 'user_calibrated';
  rawResponse?: string;
}

export interface ParsedFurnitureDimensions {
  widthInches: number;
  depthInches?: number;
  heightInches?: number;
  formatted: string;
}

export interface WallFitBreakdown {
  wallWidthInches: number;
  furnitureWidthInches: number;
  coveragePct: number;
  leftClearanceInches: number;
  rightClearanceInches: number;
  leftClearanceFormatted: string;
  rightClearanceFormatted: string;
  totalClearanceInches: number;
  totalClearanceFormatted: string;
  fitAssessment: 'spacious' | 'perfect' | 'tight' | 'overflow';
  fitDescription: string;
}

/**
 * Standard reference heights given by user:
 * Sofa: 17.5 inches
 * Bed: 23 inches
 */
export const REFERENCE_HEIGHTS = {
  sofa: 17.5,
  bed: 23.0
} as const;

/**
 * Formats a raw inch measurement into a clean "X ft Y in" string.
 */
export function formatInchesToFeet(inches: number): string {
  const rounded = Math.round(inches);
  const feet = Math.floor(rounded / 12);
  const remInches = rounded % 12;

  if (feet === 0) return `${remInches}"`;
  if (remInches === 0) return `${feet} ft`;
  return `${feet} ft ${remInches} in`;
}

/**
 * Formats a raw inch measurement into "X ft Y in (Z″)".
 */
export function formatInchesWithTotal(inches: number): string {
  return `${formatInchesToFeet(inches)} (${Math.round(inches)}″)`;
}

/**
 * Parses any SofaItem / Variant / Bed into reliable width in inches.
 */
export function parseFurnitureDimensions(item?: SofaItem | null, isBed: boolean = false): ParsedFurnitureDimensions {
  if (!item) {
    const defaultInches = isBed ? 72 : 84;
    return {
      widthInches: defaultInches,
      formatted: formatInchesWithTotal(defaultInches)
    };
  }

  // 1. Check selectedVariant attributes or dimension overrides
  const variant = item.selectedVariant;
  const rawDim = variant?.dimensions || item.dimensions || '';

  // Look for width in explicit string like '88" W x 38" D x 29" H' or '86" L x 68" W x 46" H'
  const widthMatch = rawDim.match(/(\d+(?:\.\d+)?)\s*["″]?\s*W/i) || 
                     rawDim.match(/W\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
  
  if (widthMatch) {
    const val = parseFloat(widthMatch[1]);
    if (!isNaN(val) && val > 20 && val < 200) {
      return {
        widthInches: val,
        formatted: formatInchesWithTotal(val)
      };
    }
  }

  // Look for bed size names (Queen, King, Single)
  const itemNameUpper = `${item.name} ${variant?.sku || ''} ${JSON.stringify(variant?.attributes || {})}`.toUpperCase();
  if (isBed) {
    if (itemNameUpper.includes('KING') || rawDim.includes('78x72') || rawDim.includes('72')) {
      return { widthInches: 76, formatted: '6 ft 4 in (76″)' }; // Standard King frame width
    }
    if (itemNameUpper.includes('QUEEN') || rawDim.includes('78x60') || rawDim.includes('60')) {
      return { widthInches: 64, formatted: '5 ft 4 in (64″)' }; // Standard Queen frame width
    }
    if (itemNameUpper.includes('SINGLE')) {
      return { widthInches: 40, formatted: '3 ft 4 in (40″)' };
    }
  }

  // Look for seating numbers (3 Seater, 2 Seater, Sectional)
  if (itemNameUpper.includes('3 SEATER') || itemNameUpper.includes('3S') || itemNameUpper.includes('3-SEATER')) {
    return { widthInches: 86, formatted: '7 ft 2 in (86″)' };
  }
  if (itemNameUpper.includes('2 SEATER') || itemNameUpper.includes('2S') || itemNameUpper.includes('2-SEATER')) {
    return { widthInches: 62, formatted: '5 ft 2 in (62″)' };
  }
  if (itemNameUpper.includes('SECTIONAL') || itemNameUpper.includes('L-SHAPED')) {
    return { widthInches: 104, formatted: '8 ft 8 in (104″)' };
  }

  // Generic dimension regex fallback: e.g. '88 x 38 x 29' or '88"'
  const firstNumMatch = rawDim.match(/(\d{2,3})/);
  if (firstNumMatch) {
    const val = parseFloat(firstNumMatch[1]);
    if (!isNaN(val) && val >= 30 && val <= 160) {
      return {
        widthInches: val,
        formatted: formatInchesWithTotal(val)
      };
    }
  }

  // Default fallback if unspecified
  const fallback = isBed ? 72 : 84;
  return {
    widthInches: fallback,
    formatted: formatInchesWithTotal(fallback)
  };
}

/**
 * Calculates how the furniture fits along the estimated wall.
 */
export function calculateWallFit(
  wallWidthInches: number,
  furnitureWidthInches: number,
  alignment: AlignmentOption = 'center'
): WallFitBreakdown {
  const safeWall = Math.max(36, wallWidthInches);
  const safeFurniture = Math.max(24, furnitureWidthInches);

  const coveragePct = Math.min(100, Math.round((safeFurniture / safeWall) * 100));
  const totalClearanceInches = Math.max(0, safeWall - safeFurniture);

  let leftClearanceInches = totalClearanceInches / 2;
  let rightClearanceInches = totalClearanceInches / 2;

  if (alignment === 'left') {
    leftClearanceInches = Math.min(12, totalClearanceInches * 0.15);
    rightClearanceInches = totalClearanceInches - leftClearanceInches;
  } else if (alignment === 'right') {
    rightClearanceInches = Math.min(12, totalClearanceInches * 0.15);
    leftClearanceInches = totalClearanceInches - rightClearanceInches;
  }

  let fitAssessment: WallFitBreakdown['fitAssessment'] = 'perfect';
  let fitDescription = 'Ideal proportion for balanced room aesthetics.';

  if (coveragePct > 90) {
    fitAssessment = 'tight';
    fitDescription = 'Wall is tightly occupied; consider compact or armless options for easy walkways.';
  } else if (coveragePct < 45) {
    fitAssessment = 'spacious';
    fitDescription = 'Ample wall width remaining for side tables, lamps, bookshelves, or accent planters.';
  } else {
    fitAssessment = 'perfect';
    fitDescription = `Balanced coverage leaving ${formatInchesToFeet(totalClearanceInches)} total breathing room for side tables.`;
  }

  if (safeFurniture > safeWall) {
    fitAssessment = 'overflow';
    fitDescription = 'Furniture exceeds detected wall width; check placement or choose a smaller variant.';
  }

  return {
    wallWidthInches: safeWall,
    furnitureWidthInches: safeFurniture,
    coveragePct,
    leftClearanceInches,
    rightClearanceInches,
    leftClearanceFormatted: formatInchesToFeet(leftClearanceInches),
    rightClearanceFormatted: formatInchesToFeet(rightClearanceInches),
    totalClearanceInches,
    totalClearanceFormatted: formatInchesToFeet(totalClearanceInches),
    fitAssessment,
    fitDescription
  };
}

/**
 * Deterministic geometric fallback when AI vision is loading or unavailable.
 * Based on user reference heights:
 * - Sofa reference: 17.5"
 * - Bed reference: 23.0"
 */
export function estimateWallFromImageHeuristic(
  imgWidth: number = 1200,
  imgHeight: number = 800,
  mode: 'sofa' | 'bed' = 'sofa'
): DimensionEstimate {
  const isBed = mode === 'bed';
  const refHeight = isBed ? REFERENCE_HEIGHTS.bed : REFERENCE_HEIGHTS.sofa;

  // Typical interior perspective photography:
  // Existing sofa/bed height occupies ~20-24% of image vertical height.
  // Back wall horizontal span occupies ~75-85% of image width.
  const aspect = imgWidth > 0 && imgHeight > 0 ? imgWidth / imgHeight : 1.5;
  const estimatedRatio = aspect * 3.4; // Typical back-wall width to furniture height ratio

  let wallInches = Math.round(refHeight * estimatedRatio);
  // Clamp to realistic Indian / modern apartment interior ranges
  if (isBed) {
    wallInches = Math.max(108, Math.min(180, wallInches)); // 9 ft to 15 ft
  } else {
    wallInches = Math.max(114, Math.min(216, wallInches)); // 9.5 ft to 18 ft
  }

  return {
    furnitureType: mode,
    referenceHeightInches: refHeight,
    estimatedWallWidthInches: wallInches,
    estimatedWallWidthFormatted: formatInchesToFeet(wallInches),
    wallXPctStart: 12,
    wallXPctEnd: 88,
    wallYPct: 22,
    furnitureXPctStart: isBed ? 22 : 20,
    furnitureXPctEnd: isBed ? 78 : 80,
    furnitureYPct: 82,
    confidence: 'estimated'
  };
}

/**
 * Draws professional architectural dimension lines, leader arrows, and badges
 * directly onto a high-res image canvas for download.
 */
export async function drawDimensionsOnCanvas(
  imageSrc: string,
  estimate: DimensionEstimate,
  furniture: SofaItem,
  alignment: AlignmentOption = 'center'
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 1536;
        canvas.height = img.naturalHeight || 1024;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(imageSrc);

        const w = canvas.width;
        const h = canvas.height;

        // 1. Draw base rendered image
        ctx.drawImage(img, 0, 0, w, h);

        const isBed = estimate.furnitureType === 'bed';
        const parsedFurn = parseFurnitureDimensions(furniture, isBed);
        const fit = calculateWallFit(estimate.estimatedWallWidthInches, parsedFurn.widthInches, alignment);

        // Styling helpers
        const wallColor = '#0070f3'; // Geist accent blue
        const furnColor = isBed ? '#6366f1' : '#f59e0b'; // Indigo for bed, Amber for sofa
        const textFont = 'bold 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        const monoFont = '600 13px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

        // 2. DRAW WALL WIDTH DIMENSION LINE (Top / Back wall)
        const wallY = Math.round(h * (estimate.wallYPct / 100 || 0.22));
        const wallX1 = Math.round(w * (estimate.wallXPctStart / 100 || 0.12));
        const wallX2 = Math.round(w * (estimate.wallXPctEnd / 100 || 0.88));

        drawDimensionArrow(ctx, wallX1, wallY, wallX2, wallY, wallColor);

        // Wall label badge
        const wallLabel = `ESTIMATED WALL WIDTH: ${estimate.estimatedWallWidthFormatted} (${Math.round(estimate.estimatedWallWidthInches)}″)`;
        drawBadge(ctx, (wallX1 + wallX2) / 2, wallY - 18, wallLabel, wallColor, '#ffffff', monoFont);

        // 3. DRAW NEW FURNITURE DIMENSION LINE (Bottom / Furniture)
        // Position furniture dimension line according to alignment
        let furnSpanPct = (parsedFurn.widthInches / estimate.estimatedWallWidthInches) * (estimate.wallXPctEnd - estimate.wallXPctStart);
        furnSpanPct = Math.min(85, Math.max(35, furnSpanPct));

        let furnX1 = (w * 0.5) - (w * (furnSpanPct / 200));
        let furnX2 = (w * 0.5) + (w * (furnSpanPct / 200));

        if (alignment === 'left') {
          furnX1 = wallX1 + 20;
          furnX2 = furnX1 + (w * (furnSpanPct / 100));
        } else if (alignment === 'right') {
          furnX2 = wallX2 - 20;
          furnX1 = furnX2 - (w * (furnSpanPct / 100));
        }

        const furnY = Math.round(h * 0.86);
        drawDimensionArrow(ctx, furnX1, furnY, furnX2, furnY, furnColor);

        // Furniture label badge
        const furnLabel = `NEW ${isBed ? 'BED' : 'SOFA'}: ${furniture.name.toUpperCase()} • ${parsedFurn.formatted}`;
        drawBadge(ctx, (furnX1 + furnX2) / 2, furnY - 18, furnLabel, furnColor, '#ffffff', monoFont);

        // 4. FOOTER BANNER / WATERMARK WITH METRIC FIT SUMMARY
        const bannerH = 50;
        ctx.fillStyle = 'rgba(23, 23, 23, 0.92)';
        ctx.fillRect(0, h - bannerH, w, bannerH);

        // Brand & Title
        ctx.fillStyle = '#ffffff';
        ctx.font = textFont;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('WAKEFIT SPATIAL STUDIO • DIMENSION BLUEPRINT', 24, h - (bannerH / 2));

        // Dimension metrics
        ctx.font = monoFont;
        ctx.fillStyle = '#a1a1aa';
        ctx.textAlign = 'right';
        const summaryText = `Wall: ${estimate.estimatedWallWidthFormatted} | ${isBed ? 'Bed' : 'Sofa'}: ${parsedFurn.formatted} | Fit: ${fit.coveragePct}% (${fit.totalClearanceFormatted} clearance)`;
        ctx.fillText(summaryText, w - 24, h - (bannerH / 2));

        resolve(canvas.toDataURL('image/jpeg', 0.94));
      } catch (e) {
        console.warn('Canvas dimension rendering failed:', e);
        resolve(imageSrc);
      }
    };

    img.onerror = () => resolve(imageSrc);
    img.src = imageSrc;
  });
}

function drawDimensionArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5;

  // End cap perpendicular lines
  const capH = 12;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - capH);
  ctx.lineTo(x1, y1 + capH);
  ctx.moveTo(x2, y2 - capH);
  ctx.lineTo(x2, y2 + capH);
  ctx.stroke();

  // Dashed dimension line
  ctx.beginPath();
  ctx.setLineDash([6, 4]);
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Arrowhead at x1
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 + 10, y1 - 5);
  ctx.lineTo(x1 + 10, y1 + 5);
  ctx.closePath();
  ctx.fill();

  // Arrowhead at x2
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 10, y2 - 5);
  ctx.lineTo(x2 - 10, y2 + 5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  bgColor: string,
  textColor: string,
  font: string
) {
  ctx.save();
  ctx.font = font;
  const metrics = ctx.measureText(text);
  const padX = 14;
  const padY = 7;
  const bw = metrics.width + (padX * 2);
  const bh = 26;
  const rx = cx - (bw / 2);
  const ry = cy - (bh / 2);

  // Background pill
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(rx, ry, bw, bh, 6) : ctx.rect(rx, ry, bw, bh);
  ctx.fill();

  // Subtle border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Text
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy);

  ctx.restore();
}

