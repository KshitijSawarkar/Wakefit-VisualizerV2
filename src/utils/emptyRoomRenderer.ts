export interface RoomColorPreset {
  name: string;
  hex: string;
  category: 'neutral' | 'warm' | 'cool' | 'bold';
  description: string;
}

export const ROOM_COLOR_PRESETS: RoomColorPreset[] = [
  { name: 'Warm Alabaster', hex: '#F3EFE6', category: 'neutral', description: 'Cozy, timeless warm white' },
  { name: 'Pure White', hex: '#FAFAFA', category: 'neutral', description: 'Clean modern gallery white' },
  { name: 'Modern Greige', hex: '#D6CEBE', category: 'neutral', description: 'Balanced warm gray & beige' },
  { name: 'Soft Linen', hex: '#EAE4DA', category: 'neutral', description: 'Gentle organic oat neutral' },
  { name: 'Sage Green', hex: '#96A48B', category: 'cool', description: 'Calming biophilic Japandi green' },
  { name: 'Nordic Slate', hex: '#6E7F8D', category: 'cool', description: 'Cool Scandinavian blue-gray' },
  { name: 'Earthy Terracotta', hex: '#BF6A54', category: 'warm', description: 'Warm artisanal rustic clay' },
  { name: 'Dusty Rose', hex: '#D2ACA3', category: 'warm', description: 'Sophisticated muted blush' },
  { name: 'Forest Olive', hex: '#5E6852', category: 'cool', description: 'Deep grounding botanical olive' },
  { name: 'Deep Navy', hex: '#273646', category: 'bold', description: 'Luxurious dramatic midnight navy' },
  { name: 'Moody Charcoal', hex: '#37393D', category: 'bold', description: 'Contemporary architectural dark' },
  { name: 'Warm Ochre', hex: '#D09B4D', category: 'warm', description: 'Sun-drenched mid-century accent' }
];

export const DEFAULT_EMPTY_WALL_COLOR = ROOM_COLOR_PRESETS[0]; // Warm Alabaster
export const DEFAULT_DUMMY_COLOR = DEFAULT_EMPTY_WALL_COLOR;

export interface FloorColorPreset {
  name: string;
  hex: string;
  category: 'wood' | 'tile' | 'neutral' | 'dark';
  description: string;
}

export const FLOOR_COLOR_PRESETS: FloorColorPreset[] = [
  { name: 'Warm Natural Oak', hex: '#DEC6AE', category: 'wood', description: 'Scandinavian warm honey oak planks' },
  { name: 'Light Bleached Ash', hex: '#E8E2D8', category: 'wood', description: 'Airy Nordic pale blonde wood' },
  { name: 'Rich Smoked Walnut', hex: '#634832', category: 'wood', description: 'Deep luxurious dark walnut timber' },
  { name: 'Golden Teak Wood', hex: '#C99758', category: 'wood', description: 'Classic rich amber teak grain' },
  { name: 'Charcoal Espresso Oak', hex: '#3B332B', category: 'dark', description: 'Contemporary architectural espresso' },
  { name: 'Modern Greige Timber', hex: '#B8AFA6', category: 'neutral', description: 'Subtle muted greige hardwood' },
  { name: 'White Carrara Marble', hex: '#ECEAE4', category: 'tile', description: 'Pristine luminous Italian marble' },
  { name: 'Light Beige Travertine', hex: '#DDD4C4', category: 'tile', description: 'Warm organic textured travertine' },
  { name: 'Dark Slate Tile', hex: '#44484E', category: 'dark', description: 'Minimalist deep graphite slate tile' },
  { name: 'Rustic Terracotta', hex: '#BA6D53', category: 'tile', description: 'Earthy Mediterranean terracotta pavers' },
  { name: 'Polished Loft Concrete', hex: '#9E9C98', category: 'neutral', description: 'Industrial smooth architectural concrete' },
  { name: 'Ebony Black Wood', hex: '#24201D', category: 'dark', description: 'Bold dramatic midnight ebony timber' }
];

export const DEFAULT_EMPTY_FLOOR_COLOR = FLOOR_COLOR_PRESETS[0]; // Warm Natural Oak (#DEC6AE)
export const DEFAULT_DUMMY_FLOOR_COLOR = DEFAULT_EMPTY_FLOOR_COLOR;

export type RoomLightingDirection = 'left' | 'right' | 'center';
export type WallTrimStyle = 'smooth' | 'panel' | 'moulding';

export interface EmptyRoomDimensions {
  widthFt: number;
  depthFt: number;
  ceilingFt: number;
}

export interface RoomSizePreset {
  id: string;
  label: string;
  dimensions: EmptyRoomDimensions;
  description: string;
}

export const ROOM_SIZE_PRESETS: RoomSizePreset[] = [
  {
    id: 'compact',
    label: 'Compact',
    dimensions: { widthFt: 10, depthFt: 12, ceilingFt: 9.5 },
    description: '10 × 12 ft · Cozy apartment'
  },
  {
    id: 'standard',
    label: 'Standard',
    dimensions: { widthFt: 12, depthFt: 14, ceilingFt: 10 },
    description: '12 × 14 ft · Classic Indian home'
  },
  {
    id: 'spacious',
    label: 'Spacious',
    dimensions: { widthFt: 15, depthFt: 18, ceilingFt: 10.5 },
    description: '15 × 18 ft · Open family room'
  },
  {
    id: 'grand',
    label: 'Grand',
    dimensions: { widthFt: 18, depthFt: 20, ceilingFt: 11 },
    description: '18 × 20 ft · Villa / penthouse'
  }
];

export interface EmptyRoomShowroom {
  id: string;
  name: string;
  style: string;
  category: 'living' | 'bedroom';
  url: string;
  dimensions: EmptyRoomDimensions;
  wallFinish: string;
  wallHex: string;
  floorFinish: string;
  floorHex: string;
  lightingDirection: RoomLightingDirection;
  lightingLabel: string;
  description: string;
  badge: string;
}

export const EMPTY_ROOM_SHOWROOMS: EmptyRoomShowroom[] = [
  {
    id: 'empty-living-nordic',
    name: 'Nordic Daylight',
    style: 'Scandinavian',
    category: 'living',
    url: '/rooms/empty/living-nordic.jpg',
    dimensions: { widthFt: 12, depthFt: 14, ceilingFt: 10 },
    wallFinish: 'Warm Alabaster',
    wallHex: '#F3EFE6',
    floorFinish: 'Natural Oak',
    floorHex: '#DEC6AE',
    lightingDirection: 'left',
    lightingLabel: 'Left Morning Light',
    description: 'Empty matte alabaster room with tall left windows and wide-plank oak flooring.',
    badge: 'Most Popular'
  },
  {
    id: 'empty-living-contemporary',
    name: 'Contemporary Apartment',
    style: 'Modern Classic',
    category: 'living',
    url: '/rooms/empty/living-contemporary.jpg',
    dimensions: { widthFt: 14, depthFt: 16, ceilingFt: 10 },
    wallFinish: 'Warm Greige Moulding',
    wallHex: '#DDD7CE',
    floorFinish: 'Ivory Marble Tile',
    floorHex: '#ECEAE4',
    lightingDirection: 'right',
    lightingLabel: 'Right Balcony Light',
    description: 'Clean Indian apartment shell with subtle wall moulding, cove lighting, and marble tiles.',
    badge: 'Indian Home'
  },
  {
    id: 'empty-living-japandi',
    name: 'Japandi Limewash',
    style: 'Japandi Minimal',
    category: 'living',
    url: '/rooms/empty/living-japandi.jpg',
    dimensions: { widthFt: 13, depthFt: 15, ceilingFt: 10 },
    wallFinish: 'Soft Linen Limewash',
    wallHex: '#EAE4DA',
    floorFinish: 'Bleached Ash',
    floorHex: '#E8E2D8',
    lightingDirection: 'left',
    lightingLabel: 'Soft Diffused Daylight',
    description: 'Warm organic limewash walls, pale ash planks, and a serene recessed arch detail.',
    badge: 'Minimal'
  },
  {
    id: 'empty-living-loft',
    name: 'Urban Loft',
    style: 'Architectural Loft',
    category: 'living',
    url: '/rooms/empty/living-loft.jpg',
    dimensions: { widthFt: 15, depthFt: 18, ceilingFt: 11 },
    wallFinish: 'Warm Microcement',
    wallHex: '#D8D6D1',
    floorFinish: 'Smoked Walnut',
    floorHex: '#634832',
    lightingDirection: 'left',
    lightingLabel: 'Steel Window Beams',
    description: 'High-contrast steel-framed loft window, microcement wall, and rich walnut planks.',
    badge: 'Statement'
  },
  {
    id: 'empty-bed-nordic',
    name: 'Sunlit Nordic',
    style: 'Scandinavian',
    category: 'bedroom',
    url: '/rooms/empty/bedroom-nordic.jpg',
    dimensions: { widthFt: 12, depthFt: 14, ceilingFt: 10 },
    wallFinish: 'Warm Alabaster',
    wallHex: '#F4F0E8',
    floorFinish: 'Pale Oak',
    floorHex: '#DEC6AE',
    lightingDirection: 'left',
    lightingLabel: 'Morning Sunbeam',
    description: 'Bright empty bedroom canvas with matte ivory plaster and wide-plank oak floor.',
    badge: 'Most Popular'
  },
  {
    id: 'empty-bed-sanctuary',
    name: 'Calm Sanctuary',
    style: 'Biophilic Soft',
    category: 'bedroom',
    url: '/rooms/empty/bedroom-sanctuary.jpg',
    dimensions: { widthFt: 12, depthFt: 13, ceilingFt: 10 },
    wallFinish: 'Sage Linen Accent',
    wallHex: '#BFC6B7',
    floorFinish: 'Honey Oak',
    floorHex: '#D7B996',
    lightingDirection: 'left',
    lightingLabel: 'Diffused Cove Glow',
    description: 'Restful muted sage accent wall with crisp white skirting and warm honey wood.',
    badge: 'Accent Wall'
  },
  {
    id: 'empty-bed-master',
    name: 'Master Suite',
    style: 'Contemporary',
    category: 'bedroom',
    url: '/rooms/empty/bedroom-master.jpg',
    dimensions: { widthFt: 14, depthFt: 16, ceilingFt: 10.5 },
    wallFinish: 'Fluted Greige Panel',
    wallHex: '#DAD3C8',
    floorFinish: 'Warm Travertine',
    floorHex: '#DDD4C4',
    lightingDirection: 'right',
    lightingLabel: 'Balcony Daylight',
    description: 'Upscale empty master bedroom featuring centered fluted panelling and travertine tiles.',
    badge: 'Indian Home'
  },
  {
    id: 'empty-bed-minimal',
    name: 'Warm Minimal',
    style: 'Timeless Calm',
    category: 'bedroom',
    url: '/rooms/empty/bedroom-minimal.jpg',
    dimensions: { widthFt: 11, depthFt: 13, ceilingFt: 9.5 },
    wallFinish: 'Warm Cream Plaster',
    wallHex: '#EFE9DE',
    floorFinish: 'Golden Teak',
    floorHex: '#C99758',
    lightingDirection: 'left',
    lightingLabel: 'Gentle Side Light',
    description: 'Clean cream plaster walls paired with golden teak planks for solid wood beds.',
    badge: 'Cozy'
  }
];

function parseHexColor(hex: string): { r: number; g: number; b: number } {
  let clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    clean = clean.split('').map((c) => c + c).join('');
  }
  const num = parseInt(clean, 16);
  if (isNaN(num) || clean.length !== 6) {
    return { r: 222, g: 198, b: 174 };
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

function clampRgb(val: number): number {
  return Math.max(0, Math.min(255, Math.round(val)));
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => {
        const hex = clampRgb(x).toString(16);
        return hex.length === 1 ? '0' + hex : hex;
      })
      .join('')
  );
}

function detectFloorSurface(floorHex: string): 'tile' | 'concrete' | 'wood' {
  const match = FLOOR_COLOR_PRESETS.find((p) => p.hex.toLowerCase() === floorHex.toLowerCase());
  if (match?.category === 'tile') return 'tile';
  if (match?.name.toLowerCase().includes('concrete')) return 'concrete';
  return 'wood';
}

export interface EmptyRoomOptions {
  colorHex: string;
  floorColorHex?: string;
  mode: 'sofa' | 'bed';
  dimensions?: EmptyRoomDimensions;
  lightingDirection?: RoomLightingDirection;
  wallTrim?: WallTrimStyle;
  width?: number;
  height?: number;
}

export function generateEmptyRoomDataUrl({
  colorHex,
  floorColorHex = DEFAULT_EMPTY_FLOOR_COLOR.hex,
  mode,
  dimensions = { widthFt: 12, depthFt: 14, ceilingFt: 10 },
  lightingDirection = 'left',
  wallTrim = mode === 'bed' ? 'panel' : 'smooth',
  width = 1200,
  height = 800
}: EmptyRoomOptions): string {
  if (typeof document === 'undefined') {
    return '';
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const widthFactor = Math.max(0.85, Math.min(1.16, dimensions.widthFt / 12));
  const ceilingFactor = Math.max(0.88, Math.min(1.12, dimensions.ceilingFt / 10));

  const vpX = width / 2;
  const halfBackW = Math.min(width * 0.42, Math.max(width * 0.3, width * 0.36 * widthFactor));
  const backLeft = vpX - halfBackW;
  const backRight = vpX + halfBackW;
  const ceilingY = height * (0.145 / ceilingFactor);
  const floorY = height * 0.65;
  const sideFloorY = height * 0.76;

  // 1. CEILING
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(backRight, ceilingY);
  ctx.lineTo(backLeft, ceilingY);
  ctx.closePath();
  const ceilingGrad = ctx.createLinearGradient(vpX, 0, vpX, ceilingY);
  ceilingGrad.addColorStop(0, '#E8E7E3');
  ceilingGrad.addColorStop(0.65, '#F5F4F1');
  ceilingGrad.addColorStop(1, '#ECEBE7');
  ctx.fillStyle = ceilingGrad;
  ctx.fill();

  [0.28, 0.5, 0.72].forEach((t) => {
    const lx = backLeft + (backRight - backLeft) * t;
    const ly = ceilingY - 14;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 8, 2.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 245, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });
  ctx.restore();

  // 2. BACK WALL
  ctx.save();
  ctx.fillStyle = colorHex;
  ctx.fillRect(backLeft, ceilingY, backRight - backLeft, floorY - ceilingY);

  const lightOriginX =
    lightingDirection === 'left' ? backLeft : lightingDirection === 'right' ? backRight : vpX;
  const wallLight = ctx.createRadialGradient(
    lightOriginX,
    ceilingY + (floorY - ceilingY) * 0.35,
    40,
    vpX,
    (ceilingY + floorY) / 2,
    (backRight - backLeft) * 0.95
  );
  wallLight.addColorStop(0, 'rgba(255, 254, 248, 0.16)');
  wallLight.addColorStop(0.6, 'rgba(255, 255, 255, 0.02)');
  wallLight.addColorStop(1, 'rgba(0, 0, 0, 0.09)');
  ctx.fillStyle = wallLight;
  ctx.fillRect(backLeft, ceilingY, backRight - backLeft, floorY - ceilingY);

  if (wallTrim === 'panel') {
    const panelStart = backLeft + (backRight - backLeft) * 0.22;
    const panelEnd = backRight - (backRight - backLeft) * 0.22;
    for (let x = panelStart; x <= panelEnd; x += 28) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.055)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, ceilingY + 12);
      ctx.lineTo(x, floorY - 14);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 1.5, ceilingY + 12);
      ctx.lineTo(x + 1.5, floorY - 14);
      ctx.stroke();
    }
  } else if (wallTrim === 'moulding') {
    const padX = (backRight - backLeft) * 0.06;
    const padTop = 34;
    const padBot = 36;
    const frameH = floorY - ceilingY - padTop - padBot;
    const innerW = backRight - backLeft - padX * 2;
    const leftW = innerW * 0.22;
    const centerW = innerW * 0.48;
    const gap = innerW * 0.04;
    const panels = [
      { x: backLeft + padX, w: leftW },
      { x: backLeft + padX + leftW + gap, w: centerW },
      { x: backLeft + padX + leftW + gap + centerW + gap, w: leftW }
    ];
    panels.forEach(({ x, w }) => {
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, ceilingY + padTop, w, frameH);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x + 2, ceilingY + padTop + 2, w - 4, frameH - 4);
    });
  }

  const leftAO = ctx.createLinearGradient(backLeft, 0, backLeft + 65, 0);
  leftAO.addColorStop(0, 'rgba(0,0,0,0.16)');
  leftAO.addColorStop(1, 'transparent');
  ctx.fillStyle = leftAO;
  ctx.fillRect(backLeft, ceilingY, 65, floorY - ceilingY);

  const rightAO = ctx.createLinearGradient(backRight, 0, backRight - 65, 0);
  rightAO.addColorStop(0, 'rgba(0,0,0,0.16)');
  rightAO.addColorStop(1, 'transparent');
  ctx.fillStyle = rightAO;
  ctx.fillRect(backRight - 65, ceilingY, 65, floorY - ceilingY);

  const ceilAO = ctx.createLinearGradient(0, ceilingY, 0, ceilingY + 34);
  ceilAO.addColorStop(0, 'rgba(0,0,0,0.13)');
  ceilAO.addColorStop(1, 'transparent');
  ctx.fillStyle = ceilAO;
  ctx.fillRect(backLeft, ceilingY, backRight - backLeft, 34);

  if (lightingDirection === 'left') {
    ctx.beginPath();
    ctx.moveTo(backLeft, ceilingY + 120);
    ctx.lineTo(backLeft + (backRight - backLeft) * 0.24, ceilingY + 210);
    ctx.lineTo(backLeft + (backRight - backLeft) * 0.42, floorY);
    ctx.lineTo(backLeft, floorY);
    ctx.closePath();
    const wallSun = ctx.createLinearGradient(backLeft, ceilingY + 150, backLeft + 340, floorY);
    wallSun.addColorStop(0, 'rgba(255, 253, 240, 0.22)');
    wallSun.addColorStop(1, 'rgba(255, 253, 240, 0.03)');
    ctx.fillStyle = wallSun;
    ctx.fill();
  } else if (lightingDirection === 'right') {
    ctx.beginPath();
    ctx.moveTo(backRight, ceilingY + 120);
    ctx.lineTo(backRight - (backRight - backLeft) * 0.24, ceilingY + 210);
    ctx.lineTo(backRight - (backRight - backLeft) * 0.42, floorY);
    ctx.lineTo(backRight, floorY);
    ctx.closePath();
    const wallSun = ctx.createLinearGradient(backRight, ceilingY + 150, backRight - 340, floorY);
    wallSun.addColorStop(0, 'rgba(255, 253, 240, 0.22)');
    wallSun.addColorStop(1, 'rgba(255, 253, 240, 0.03)');
    ctx.fillStyle = wallSun;
    ctx.fill();
  }
  ctx.restore();

  const drawSideWindow = (side: 'left' | 'right') => {
    const isLeft = side === 'left';
    const xOuter = isLeft ? width * 0.025 : width * 0.975;
    const xInner = isLeft ? backLeft * 0.72 : width - (width - backRight) * 0.72;
    const yTopOuter = ceilingY * 0.08 + 44;
    const yTopInner = ceilingY * 0.72 + 48;
    const yBotOuter = sideFloorY - 72;
    const yBotInner = floorY - 30;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(xOuter, yTopOuter);
    ctx.lineTo(xInner, yTopInner);
    ctx.lineTo(xInner, yBotInner);
    ctx.lineTo(xOuter, yBotOuter);
    ctx.closePath();

    const glassGrad = ctx.createLinearGradient(xOuter, yTopOuter, xInner, yBotInner);
    glassGrad.addColorStop(0, '#FFFFFF');
    glassGrad.addColorStop(0.55, '#F3F7FB');
    glassGrad.addColorStop(1, '#DFE9F2');
    ctx.fillStyle = glassGrad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(180, 178, 172, 0.9)';
    ctx.lineWidth = 4;
    ctx.stroke();

    const midX = (xOuter + xInner) / 2;
    ctx.strokeStyle = 'rgba(205, 202, 196, 0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(midX, (yTopOuter + yTopInner) / 2);
    ctx.lineTo(midX, (yBotOuter + yBotInner) / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(xOuter, (yTopOuter + yBotOuter) * 0.56);
    ctx.lineTo(xInner, (yTopInner + yBotInner) * 0.56);
    ctx.stroke();
    ctx.restore();
  };

  // 3. LEFT WALL
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(backLeft, ceilingY);
  ctx.lineTo(backLeft, floorY);
  ctx.lineTo(0, sideFloorY);
  ctx.closePath();
  ctx.fillStyle = colorHex;
  ctx.fill();

  const leftShade = ctx.createLinearGradient(0, 0, backLeft, 0);
  leftShade.addColorStop(0, lightingDirection === 'left' ? 'rgba(0,0,0,0.06)' : 'rgba(0,0,0,0.20)');
  leftShade.addColorStop(1, lightingDirection === 'left' ? 'rgba(0,0,0,0.04)' : 'rgba(0,0,0,0.12)');
  ctx.fillStyle = leftShade;
  ctx.fill();
  ctx.restore();

  if (lightingDirection === 'left') drawSideWindow('left');

  // 4. RIGHT WALL
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(width, 0);
  ctx.lineTo(backRight, ceilingY);
  ctx.lineTo(backRight, floorY);
  ctx.lineTo(width, sideFloorY);
  ctx.closePath();
  ctx.fillStyle = colorHex;
  ctx.fill();

  const rightShade = ctx.createLinearGradient(backRight, 0, width, 0);
  rightShade.addColorStop(0, lightingDirection === 'right' ? 'rgba(0,0,0,0.04)' : 'rgba(0,0,0,0.11)');
  rightShade.addColorStop(1, lightingDirection === 'right' ? 'rgba(0,0,0,0.06)' : 'rgba(0,0,0,0.20)');
  ctx.fillStyle = rightShade;
  ctx.fill();
  ctx.restore();

  if (lightingDirection === 'right') drawSideWindow('right');

  // 5. FLOORING
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, sideFloorY);
  ctx.lineTo(backLeft, floorY);
  ctx.lineTo(backRight, floorY);
  ctx.lineTo(width, sideFloorY);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.clip();

  const rgb = parseHexColor(floorColorHex);
  const luminance = 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
  const isDarkFloor = luminance < 95;
  const surface = detectFloorSurface(floorColorHex);

  const floorGrad = ctx.createLinearGradient(vpX, floorY, vpX, height);
  floorGrad.addColorStop(0, rgbToHex(rgb.r * 1.08 + 5, rgb.g * 1.08 + 5, rgb.b * 1.08 + 4));
  floorGrad.addColorStop(0.35, rgbToHex(rgb.r, rgb.g, rgb.b));
  floorGrad.addColorStop(0.75, rgbToHex(rgb.r * 0.91, rgb.g * 0.91, rgb.b * 0.9));
  floorGrad.addColorStop(1, rgbToHex(rgb.r * 0.8, rgb.g * 0.8, rgb.b * 0.78));
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, width, height - floorY);

  if (surface === 'tile') {
    const cols = 7;
    const rows = 5;
    const startX = -width * 0.18;
    const colW = (width * 1.36) / cols;
    ctx.strokeStyle = isDarkFloor ? 'rgba(255,255,255,0.08)' : 'rgba(90,85,78,0.16)';
    ctx.lineWidth = 1.2;

    for (let i = 0; i <= cols; i++) {
      const botX = startX + i * colW;
      const topX = vpX + (botX - vpX) * ((backRight - backLeft) / (width * 1.15));
      ctx.beginPath();
      ctx.moveTo(topX, floorY);
      ctx.lineTo(botX, height);
      ctx.stroke();
    }
    for (let r = 1; r <= rows; r++) {
      const t = Math.pow(r / rows, 1.55);
      const y = floorY + (height - floorY) * t;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  } else if (surface === 'wood') {
    const numPlanks = 16;
    const startX = -width * 0.22;
    const plankSpacing = (width * 1.44) / numPlanks;

    for (let i = 0; i < numPlanks; i++) {
      const botX1 = startX + i * plankSpacing;
      const botX2 = botX1 + plankSpacing;
      const topX1 = vpX + (botX1 - vpX) * 0.24;
      const topX2 = vpX + (botX2 - vpX) * 0.24;

      const shift = (((i * 37) % 9) - 4) * 2.2;
      ctx.fillStyle =
        shift > 0
          ? `rgba(255,255,250,${(shift / 255).toFixed(3)})`
          : `rgba(40,28,16,${(-shift / 255).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(topX1, floorY);
      ctx.lineTo(topX2, floorY);
      ctx.lineTo(botX2, height);
      ctx.lineTo(botX1, height);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = isDarkFloor ? 'rgba(0,0,0,0.42)' : 'rgba(72,50,30,0.13)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(topX1, floorY);
      ctx.lineTo(botX1, height);
      ctx.stroke();

      ctx.strokeStyle = isDarkFloor ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.moveTo(topX1 + 1, floorY);
      ctx.lineTo(botX1 + 1, height);
      ctx.stroke();
    }

    const jointRows = [floorY + 38, floorY + 86, floorY + 148, floorY + 215];
    ctx.strokeStyle = isDarkFloor ? 'rgba(0,0,0,0.34)' : 'rgba(65,45,25,0.12)';
    jointRows.forEach((ry, idx) => {
      const t = (ry - floorY) / (height - floorY);
      const rowW = backRight - backLeft + (width - (backRight - backLeft)) * t;
      const rxStart = vpX - rowW * 0.5;
      const step = rowW / 6;
      const offset = (idx % 2) * step * 0.5;
      for (let x = rxStart + offset; x < rxStart + rowW; x += step) {
        ctx.beginPath();
        ctx.moveTo(x - 4, ry);
        ctx.lineTo(x + 12, ry);
        ctx.stroke();
      }
    });
  } else {
    const patch = ctx.createRadialGradient(vpX, floorY + 140, 40, vpX, floorY + 140, width * 0.55);
    patch.addColorStop(0, 'rgba(255,255,255,0.08)');
    patch.addColorStop(1, 'rgba(0,0,0,0.06)');
    ctx.fillStyle = patch;
    ctx.fillRect(0, floorY, width, height - floorY);
  }

  const floorAO = ctx.createLinearGradient(0, floorY, 0, floorY + 55);
  floorAO.addColorStop(0, 'rgba(0,0,0,0.16)');
  floorAO.addColorStop(1, 'transparent');
  ctx.fillStyle = floorAO;
  ctx.fillRect(0, floorY, width, 55);

  if (lightingDirection !== 'center') {
    const isLeft = lightingDirection === 'left';
    ctx.beginPath();
    if (isLeft) {
      ctx.moveTo(0, sideFloorY - 20);
      ctx.lineTo(backLeft * 0.9, floorY + 8);
      ctx.lineTo(vpX + 180, floorY + 80);
      ctx.lineTo(vpX + 260, height);
      ctx.lineTo(width * 0.14, height);
    } else {
      ctx.moveTo(width, sideFloorY - 20);
      ctx.lineTo(width - (width - backRight) * 0.9, floorY + 8);
      ctx.lineTo(vpX - 180, floorY + 80);
      ctx.lineTo(vpX - 260, height);
      ctx.lineTo(width * 0.86, height);
    }
    ctx.closePath();
    const beam = ctx.createLinearGradient(isLeft ? 0 : width, floorY, vpX, height);
    beam.addColorStop(0, isDarkFloor ? 'rgba(255,254,242,0.22)' : 'rgba(255,254,242,0.24)');
    beam.addColorStop(0.55, isDarkFloor ? 'rgba(255,254,240,0.10)' : 'rgba(255,254,240,0.11)');
    beam.addColorStop(1, 'transparent');
    ctx.fillStyle = beam;
    ctx.fill();
  }
  ctx.restore();

  // 6. BASEBOARDS
  ctx.save();
  const baseboardH = 14;
  ctx.fillStyle = '#F2F0EB';
  ctx.fillRect(backLeft, floorY - baseboardH, backRight - backLeft, baseboardH);

  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(backLeft, floorY - baseboardH);
  ctx.lineTo(backRight, floorY - baseboardH);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.moveTo(backLeft, floorY);
  ctx.lineTo(backRight, floorY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, sideFloorY - baseboardH - 4);
  ctx.lineTo(backLeft, floorY - baseboardH);
  ctx.lineTo(backLeft, floorY);
  ctx.lineTo(0, sideFloorY);
  ctx.closePath();
  ctx.fillStyle = '#E8E5DF';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(backRight, floorY - baseboardH);
  ctx.lineTo(width, sideFloorY - baseboardH - 4);
  ctx.lineTo(width, sideFloorY);
  ctx.lineTo(backRight, floorY);
  ctx.closePath();
  ctx.fillStyle = '#E3E0D9';
  ctx.fill();
  ctx.restore();

  return canvas.toDataURL('image/jpeg', 0.92);
}

/** Backwards-compatible alias */
export const generateDummyRoomDataUrl = generateEmptyRoomDataUrl;
