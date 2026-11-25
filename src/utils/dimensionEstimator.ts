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
  furnitureYPct: number;      // 0 to 100 (vertical position directly on sofa)
  confidence: 'ai_detected' | 'estimated' | 'user_calibrated';
  rawResponse?: string;
}

export interface ParsedFurnitureDimensions {
  widthInches: number; // Primary horizontal span along the wall (length for sofa, width for bed)
  lengthInches: number; // Explicit length in inches
  depthInches?: number; // Explicit depth/width in inches
  heightInches?: number; // Explicit height in inches
  formatted: string; // e.g. "6 ft 10 in (82″)"
  lengthFormatted: string; // e.g. "82″ (6 ft 10 in)"
  fullSpecs?: string; // e.g. "82″ L × 35″ W × 32″ H"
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
 * Standard reference heights:
 * Sofa: 17.5 inches (floor to seat cushion)
 * Bed: 23 inches (floor to mattress top)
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
 * Parses any SofaItem / Variant / Bed into reliable length & width in inches.
 * FOR SOFAS: The primary horizontal span along the wall is the SOFA LENGTH (e.g. 82" for 3-seater).
 * FOR BEDS: The primary horizontal span along the wall is the BED WIDTH (e.g. 76" for King, 64" for Queen).
 */
export function parseFurnitureDimensions(item?: SofaItem | null, isBed: boolean = false): ParsedFurnitureDimensions {
  if (!item) {
    const defaultInches = isBed ? 72 : 82;
    return {
      widthInches: defaultInches,
      lengthInches: defaultInches,
      formatted: formatInchesWithTotal(defaultInches),
      lengthFormatted: `${defaultInches}″ (${formatInchesToFeet(defaultInches)})`,
      fullSpecs: isBed ? '85″ L × 72″ W × 48″ H' : '82″ L × 35″ W × 32″ H'
    };
  }

  const variant = item.selectedVariant;
  const rawDim = (variant?.dimensions || item.dimensions || '').trim();
  const itemNameUpper = `${item.name} ${variant?.sku || ''} ${JSON.stringify(variant?.attributes || {})}`.toUpperCase();

  let lengthVal: number | undefined;
  let depthVal: number | undefined;
  let heightVal: number | undefined;

  // 1. Direct explicit properties if present on variant or item
  const parseNum = (str?: string | null): number | undefined => {
    if (!str) return undefined;
    const m = str.match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : undefined;
  };

  const propLength = parseNum(variant?.length || item.length);
  const propWidth = parseNum(variant?.width || item.width);
  const propHeight = parseNum(variant?.height || item.height);

  if (propLength && propLength >= 24 && propLength <= 160) lengthVal = propLength;
  if (propWidth && propWidth >= 20 && propWidth <= 120) depthVal = propWidth;
  if (propHeight && propHeight >= 15 && propHeight <= 100) heightVal = propHeight;

  // 2. Parse from dimension string (e.g. '82 in × 35 in × 32 in', '82" L x 35" W x 32" H')
  if (rawDim) {
    // Check for explicit "L" marker for length
    const lMatch = rawDim.match(/(\d+(?:\.\d+)?)\s*["″]?\s*(?:in)?\s*L\b/i) ||
      rawDim.match(/\bL\s*[:=×x]?\s*(\d+(?:\.\d+)?)/i);
    if (lMatch) {
      const v = parseFloat(lMatch[1]);
      if (!isNaN(v) && v >= 24 && v <= 160) lengthVal = v;
    }

    // Check for explicit "W" or "D" marker
    const wMatch = rawDim.match(/(\d+(?:\.\d+)?)\s*["″]?\s*(?:in)?\s*[WD]\b/i) ||
      rawDim.match(/\b[WD]\s*[:=×x]?\s*(\d+(?:\.\d+)?)/i);
    if (wMatch) {
      const v = parseFloat(wMatch[1]);
      if (!isNaN(v) && v >= 20 && v <= 140) depthVal = v;
    }

    // Check for explicit "H" marker
    const hMatch = rawDim.match(/(\d+(?:\.\d+)?)\s*["″]?\s*(?:in)?\s*H\b/i) ||
      rawDim.match(/\bH\s*[:=×x]?\s*(\d+(?:\.\d+)?)/i);
    if (hMatch) {
      const v = parseFloat(hMatch[1]);
      if (!isNaN(v) && v >= 15 && v <= 100) heightVal = v;
    }

    // Fallback: 3 numbers in sequence: "82 x 35 x 32" or "82 in × 35 in × 32 in"
    // Standard furniture specification sequence in catalog is Length × Width/Depth × Height
    const numbersMatch = rawDim.match(/(\d+(?:\.\d+)?)\s*(?:in|")?\s*[×xX*]\s*(\d+(?:\.\d+)?)\s*(?:in|")?\s*[×xX*]\s*(\d+(?:\.\d+)?)/);
    if (numbersMatch) {
      const n1 = parseFloat(numbersMatch[1]);
      const n2 = parseFloat(numbersMatch[2]);
      const n3 = parseFloat(numbersMatch[3]);
      if (!lengthVal && !isNaN(n1) && n1 >= 24) lengthVal = n1;
      if (!depthVal && !isNaN(n2) && n2 >= 20) depthVal = n2;
      if (!heightVal && !isNaN(n3) && n3 >= 15) heightVal = n3;
    }
  }

  // 3. Category & Variant naming heuristics
  if (isBed) {
    // Bed horizontal span across wall is Bed Width (Headboard width)
    if (!depthVal) {
      if (itemNameUpper.includes('KING') || rawDim.includes('78x72') || rawDim.includes('72')) {
        depthVal = 76; // King width 76"
      } else if (itemNameUpper.includes('QUEEN') || rawDim.includes('78x60') || rawDim.includes('60')) {
        depthVal = 64; // Queen width 64"
      } else if (itemNameUpper.includes('SINGLE')) {
        depthVal = 40; // Single width 40"
      } else {
        depthVal = 64; // Default Queen
      }
    }
    if (!lengthVal) lengthVal = 85; // Standard bed depth into room: 85"
    if (!heightVal) heightVal = 48; // Standard headboard height: 48"

    const wallSpanInches = depthVal; // Headboard width along wall
    return {
      widthInches: wallSpanInches,
      lengthInches: lengthVal,
      depthInches: depthVal,
      heightInches: heightVal,
      formatted: formatInchesWithTotal(wallSpanInches),
      lengthFormatted: `${Math.round(wallSpanInches)}″ (${formatInchesToFeet(wallSpanInches)})`,
      fullSpecs: `${Math.round(lengthVal)}″ L × ${Math.round(depthVal)}″ W × ${Math.round(heightVal)}″ H`
    };
  }

  // For SOFA:
  if (!lengthVal) {
    if (itemNameUpper.includes('1 SEATER') || itemNameUpper.includes('1S') || itemNameUpper.includes('1-SEATER') || itemNameUpper.includes('SINGLE')) {
      lengthVal = 36;
    } else if (itemNameUpper.includes('2 SEATER') || itemNameUpper.includes('2S') || itemNameUpper.includes('2-SEATER')) {
      lengthVal = 60;
    } else if (itemNameUpper.includes('SECTIONAL') || itemNameUpper.includes('L-SHAPED') || itemNameUpper.includes('CORNER')) {
      lengthVal = 106;
    } else if (itemNameUpper.includes('4 SEATER') || itemNameUpper.includes('4S')) {
      lengthVal = 102;
    } else {
      // Standard 3-seater sofa default: 82 inches (6 ft 10 in)
      lengthVal = 82;
    }
  }

  if (!depthVal) depthVal = 35;
  if (!heightVal) heightVal = 32;

  // The primary horizontal span along the wall for a sofa is its length
  const sofaLength = lengthVal;
  return {
    widthInches: sofaLength, // Primary span along wall
    lengthInches: sofaLength,
    depthInches: depthVal,
    heightInches: heightVal,
    formatted: formatInchesWithTotal(sofaLength),
    lengthFormatted: `${Math.round(sofaLength)}″ (${formatInchesToFeet(sofaLength)})`,
    fullSpecs: `${Math.round(sofaLength)}″ L × ${Math.round(depthVal)}″ W × ${Math.round(heightVal)}″ H`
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
 * Computes realistic photo-space coordinates (as percentages 0..100) for where the
 * furniture is physically placed in the rendered room, matching alignment and category.
 */
export function getIdealFurnitureBounds(
  item?: SofaItem | null,
  isBed: boolean = false,
  alignment: AlignmentOption = 'center'
): { xStart: number; xEnd: number; yPct: number } {
  const nameUpper = (item?.name || '').toUpperCase();
  const align = (alignment || 'center').toLowerCase();

  if (isBed) {
    if (align.includes('left')) return { xStart: 6, xEnd: 72, yPct: 48 };
    if (align.includes('right')) return { xStart: 28, xEnd: 94, yPct: 48 };
    return { xStart: 14, xEnd: 86, yPct: 48 };
  }

  // Sofa Categories:
  // 1-Seater / Armchair
  if (nameUpper.includes('1 SEATER') || nameUpper.includes('1S') || nameUpper.includes('1-SEATER') || nameUpper.includes('SINGLE')) {
    if (align.includes('left')) return { xStart: 8, xEnd: 50, yPct: 48 };
    if (align.includes('right')) return { xStart: 50, xEnd: 92, yPct: 48 };
    return { xStart: 28, xEnd: 72, yPct: 48 };
  }

  // 2-Seater / Loveseat
  if (nameUpper.includes('2 SEATER') || nameUpper.includes('2S') || nameUpper.includes('2-SEATER')) {
    if (align.includes('left')) return { xStart: 6, xEnd: 70, yPct: 48 };
    if (align.includes('right')) return { xStart: 30, xEnd: 94, yPct: 48 };
    return { xStart: 16, xEnd: 84, yPct: 48 };
  }

  // Sectional / L-Shape / Corner
  if (nameUpper.includes('SECTIONAL') || nameUpper.includes('L-SHAPED') || nameUpper.includes('CORNER')) {
    if (align.includes('left')) return { xStart: 5, xEnd: 85, yPct: 48 };
    if (align.includes('right')) return { xStart: 15, xEnd: 95, yPct: 48 };
    return { xStart: 6, xEnd: 94, yPct: 48 };
  }

  // Standard 3-Seater / 4-Seater / Sofa-Bed (e.g. Amoeba, etc.)
  if (align.includes('left')) return { xStart: 5, xEnd: 80, yPct: 48 };
  if (align.includes('right')) return { xStart: 20, xEnd: 95, yPct: 48 };
  // Default Center Sofa: spans edge-to-edge from left armrest (8%) to right armrest (92%) across main cushions at 48% Y
  return { xStart: 8, xEnd: 92, yPct: 48 };
}

/**
 * Deterministic geometric fallback when AI vision is loading or unavailable.
 * Wall is measured EDGE-TO-EDGE (0% to 100%).
 * Sofa dimension line is positioned DIRECTLY ON THE SOFA BODY across its cushions.
 */
export function estimateWallFromImageHeuristic(
  imgWidth: number = 1200,
  imgHeight: number = 800,
  mode: 'sofa' | 'bed' = 'sofa',
  alignment: AlignmentOption = 'center',
  item?: SofaItem | null
): DimensionEstimate {
  const isBed = mode === 'bed';
  const refHeight = isBed ? REFERENCE_HEIGHTS.bed : REFERENCE_HEIGHTS.sofa;

  const aspect = imgWidth > 0 && imgHeight > 0 ? imgWidth / imgHeight : 1.5;
  const estimatedRatio = aspect * 3.4; // Back-wall width to furniture height ratio

  let wallInches = Math.round(refHeight * estimatedRatio);
  if (isBed) {
    wallInches = Math.max(108, Math.min(180, wallInches)); // 9 ft to 15 ft
  } else {
    wallInches = Math.max(114, Math.min(216, wallInches)); // 9.5 ft to 18 ft
  }

  const bounds = getIdealFurnitureBounds(item, isBed, alignment);

  return {
    furnitureType: mode,
    referenceHeightInches: refHeight,
    estimatedWallWidthInches: wallInches,
    estimatedWallWidthFormatted: formatInchesToFeet(wallInches),
    wallXPctStart: 0,   // Full edge-to-edge start: 0%
    wallXPctEnd: 100,  // Full edge-to-edge end: 100%
    wallYPct: 16,      // Clean upper wall position
    furnitureXPctStart: bounds.xStart,
    furnitureXPctEnd: bounds.xEnd,
    furnitureYPct: bounds.yPct,  // Directly on the sofa body cushions
    confidence: 'estimated'
  };
}

/**
 * Draws professional architectural dimension lines, leader arrows, and badges
 * directly onto a high-res image canvas for download.
 * Wall dimension is marked strictly from one edge to the other edge.
 * Sofa dimension is marked directly on the sofa body with exact length.
 */
export async function drawDimensionsOnCanvas(
  imageSrc: string,
  estimate: DimensionEstimate,
  furniture: SofaItem,
  alignment: AlignmentOption = 'center'
): Promise<string> {
  return new Promise((resolve) => {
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
        const furnColor = isBed ? '#8b5cf6' : '#ea580c'; // Violet for bed, Vibrant Amber/Orange for sofa
        const textFont = 'bold 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        const monoFont = '600 13px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

        // 2. DRAW WALL WIDTH DIMENSION LINE (STRICTLY EDGE TO EDGE)
        // Spans from extreme left (4px) to extreme right (w - 4px)
        const wallY = Math.round(h * (estimate.wallYPct ? estimate.wallYPct / 100 : 0.16));
        const wallX1 = 4;
        const wallX2 = w - 4;

        // Draw architectural boundary line markers down both corners
        ctx.save();
        ctx.strokeStyle = wallColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(wallX1, 0);
        ctx.lineTo(wallX1, wallY + 24);
        ctx.moveTo(wallX2, 0);
        ctx.lineTo(wallX2, wallY + 24);
        ctx.stroke();
        ctx.restore();

        drawDimensionArrow(ctx, wallX1, wallY, wallX2, wallY, wallColor, 18);

        // Wall label badge
        const wallLabel = `WALL WIDTH (EDGE TO EDGE): ${estimate.estimatedWallWidthFormatted} (${Math.round(estimate.estimatedWallWidthInches)}″)`;
        drawBadge(ctx, (wallX1 + wallX2) / 2, wallY - 18, wallLabel, wallColor, '#ffffff', monoFont);

        // Corner indicator badges
        drawBadge(ctx, 60, wallY + 18, '|◀ LEFT EDGE', 'rgba(0, 112, 243, 0.9)', '#ffffff', '600 10px ui-monospace, monospace');
        drawBadge(ctx, w - 60, wallY + 18, 'RIGHT EDGE ▶|', 'rgba(0, 112, 243, 0.9)', '#ffffff', '600 10px ui-monospace, monospace');

        // 3. DRAW NEW FURNITURE DIMENSION LINE (DIRECTLY ON THE SOFA BODY)
        // Uses calibrated coordinates or ideal bounds matching sofa armrest-to-armrest placement
        const idealBounds = getIdealFurnitureBounds(furniture, isBed, alignment);
        const isUserCalibrated = estimate.confidence === 'user_calibrated';
        const yPctVal = isUserCalibrated && typeof estimate.furnitureYPct === 'number'
          ? estimate.furnitureYPct
          : idealBounds.yPct;
        const furnY = Math.round(h * (yPctVal / 100));

        const xStartVal = isUserCalibrated && typeof estimate.furnitureXPctStart === 'number'
          ? estimate.furnitureXPctStart
          : idealBounds.xStart;
        const xEndVal = isUserCalibrated && typeof estimate.furnitureXPctEnd === 'number'
          ? estimate.furnitureXPctEnd
          : idealBounds.xEnd;

        let furnX1 = Math.round(w * (xStartVal / 100));
        let furnX2 = Math.round(w * (xEndVal / 100));
        if (furnX2 <= furnX1 + 50) {
          furnX2 = furnX1 + Math.round(w * 0.84);
        }

        // Draw sofa dimension line directly on sofa body with prominent leader end-ticks
        drawDimensionArrow(ctx, furnX1, furnY, furnX2, furnY, furnColor, 18);

        // Sofa label badge directly on the sofa - compact single-line badge
        const furnLabel = isBed
          ? `Bed Width: ${parsedFurn.formatted}`
          : `Sofa Length: ${parsedFurn.lengthFormatted || parsedFurn.formatted}`;
        drawBadge(ctx, (furnX1 + furnX2) / 2, furnY - 16, furnLabel, furnColor, '#ffffff', monoFont);

        // 4. FOOTER BANNER / WATERMARK WITH METRIC FIT SUMMARY
        const bannerH = 50;
        ctx.fillStyle = 'rgba(23, 23, 23, 0.94)';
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
        const summaryText = `Wall: ${estimate.estimatedWallWidthFormatted} (Edge to Edge) | ${isBed ? 'Bed' : 'Sofa Length'}: ${parsedFurn.lengthFormatted || parsedFurn.formatted} | Fit: ${fit.coveragePct}% (${fit.totalClearanceFormatted} clearance)`;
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

function drawDimensionArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, capH: number = 14) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5;

  // End cap perpendicular lines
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
  const bw = metrics.width + (padX * 2);
  const bh = 26;
  const rx = cx - (bw / 2);
  const ry = cy - (bh / 2);

  // Background pill
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(rx, ry, bw, bh, 6);
  } else {
    ctx.rect(rx, ry, bw, bh);
  }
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
