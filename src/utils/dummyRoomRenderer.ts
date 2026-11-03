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

export const DEFAULT_DUMMY_COLOR = ROOM_COLOR_PRESETS[0]; // Warm Alabaster

interface DummyRoomOptions {
  colorHex: string;
  mode: 'sofa' | 'bed';
  width?: number;
  height?: number;
}

/**
 * Generates an ultra-crisp, photorealistic architectural 3D dummy room
 * with customizable wall color, floor plane, perspective lighting, and window daylight.
 */
export function generateDummyRoomDataUrl({
  colorHex,
  mode,
  width = 1200,
  height = 800
}: DummyRoomOptions): string {
  if (typeof document === 'undefined') {
    return '';
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const isBed = mode === 'bed';

  // Key perspective coordinates
  const vpX = width / 2;       // 600
  const vpY = height * 0.52;   // 416
  const backLeft = width * 0.125;   // 150
  const backRight = width * 0.875;  // 1050
  const ceilingY = height * 0.11;   // 88
  const floorY = height * 0.63;     // 504
  const sideFloorY = height * 0.70; // 560

  // 1. CEILING
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(backRight, ceilingY);
  ctx.lineTo(backLeft, ceilingY);
  ctx.closePath();
  const ceilingGrad = ctx.createLinearGradient(vpX, 0, vpX, ceilingY);
  ceilingGrad.addColorStop(0, '#ECEBE8');
  ceilingGrad.addColorStop(0.7, '#F7F7F5');
  ceilingGrad.addColorStop(1, '#EAE9E5');
  ctx.fillStyle = ceilingGrad;
  ctx.fill();
  ctx.restore();

  // 2. BACK WALL (Primary Wall)
  ctx.save();
  ctx.fillStyle = colorHex;
  ctx.fillRect(backLeft, ceilingY, backRight - backLeft, floorY - ceilingY);

  // Soft ambient lighting on back wall (light from upper-center falling off to corners)
  const wallLight = ctx.createLinearGradient(vpX, ceilingY, vpX, floorY);
  wallLight.addColorStop(0, 'rgba(0, 0, 0, 0.08)');
  wallLight.addColorStop(0.3, 'rgba(255, 255, 255, 0.12)');
  wallLight.addColorStop(0.7, 'rgba(255, 255, 255, 0.04)');
  wallLight.addColorStop(1, 'rgba(0, 0, 0, 0.06)');
  ctx.fillStyle = wallLight;
  ctx.fillRect(backLeft, ceilingY, backRight - backLeft, floorY - ceilingY);

  // 3 Soft Architectural Downlights / Spotlights on the back wall
  const spotXPositions = [width * 0.30, width * 0.50, width * 0.70];
  spotXPositions.forEach((spotX) => {
    const spotGrad = ctx.createRadialGradient(spotX, ceilingY, 5, spotX, ceilingY + 180, 220);
    spotGrad.addColorStop(0, 'rgba(255, 255, 245, 0.22)');
    spotGrad.addColorStop(0.4, 'rgba(255, 255, 245, 0.08)');
    spotGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = spotGrad;
    ctx.fillRect(spotX - 220, ceilingY, 440, 260);
  });

  // Architectural feature for Bedroom: subtle vertical panel batten lines
  if (isBed) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.04)';
    ctx.lineWidth = 1.5;
    const panelSpacing = 90;
    for (let x = backLeft + 60; x < backRight - 30; x += panelSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, ceilingY + 20);
      ctx.lineTo(x, floorY - 15);
      ctx.stroke();

      // subtle 1px highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.moveTo(x + 1.5, ceilingY + 20);
      ctx.lineTo(x + 1.5, floorY - 15);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.04)';
    }
  }

  // Corner Ambient Occlusion on Back Wall
  const leftCornerAO = ctx.createLinearGradient(backLeft, 0, backLeft + 55, 0);
  leftCornerAO.addColorStop(0, 'rgba(0, 0, 0, 0.18)');
  leftCornerAO.addColorStop(1, 'transparent');
  ctx.fillStyle = leftCornerAO;
  ctx.fillRect(backLeft, ceilingY, 55, floorY - ceilingY);

  const rightCornerAO = ctx.createLinearGradient(backRight, 0, backRight - 55, 0);
  rightCornerAO.addColorStop(0, 'rgba(0, 0, 0, 0.18)');
  rightCornerAO.addColorStop(1, 'transparent');
  ctx.fillStyle = rightCornerAO;
  ctx.fillRect(backRight - 55, ceilingY, 55, floorY - ceilingY);

  const ceilingAO = ctx.createLinearGradient(0, ceilingY, 0, ceilingY + 30);
  ceilingAO.addColorStop(0, 'rgba(0, 0, 0, 0.14)');
  ceilingAO.addColorStop(1, 'transparent');
  ctx.fillStyle = ceilingAO;
  ctx.fillRect(backLeft, ceilingY, backRight - backLeft, 30);
  ctx.restore();

  // 3. LEFT WALL (in perspective with subtle window light)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(backLeft, ceilingY);
  ctx.lineTo(backLeft, floorY);
  ctx.lineTo(0, sideFloorY);
  ctx.closePath();
  ctx.fillStyle = colorHex;
  ctx.fill();

  // Left wall perspective angular shadow
  const leftWallShadow = ctx.createLinearGradient(0, 0, backLeft, 0);
  leftWallShadow.addColorStop(0, 'rgba(0, 0, 0, 0.22)');
  leftWallShadow.addColorStop(1, 'rgba(0, 0, 0, 0.10)');
  ctx.fillStyle = leftWallShadow;
  ctx.fill();

  // Minimalist Floor-to-Ceiling Architectural Window on Left Wall
  const winTopX1 = 15;
  const winTopY1 = 80;
  const winTopX2 = 95;
  const winTopY2 = 135;
  const winBotX2 = 95;
  const winBotY2 = 470;
  const winBotX1 = 15;
  const winBotY1 = 515;

  ctx.beginPath();
  ctx.moveTo(winTopX1, winTopY1);
  ctx.lineTo(winTopX2, winTopY2);
  ctx.lineTo(winBotX2, winBotY2);
  ctx.lineTo(winBotX1, winBotY1);
  ctx.closePath();

  const winGlass = ctx.createLinearGradient(winTopX1, winTopY1, winBotX2, winBotY2);
  winGlass.addColorStop(0, '#FFFFFF');
  winGlass.addColorStop(0.5, '#F0F5FA');
  winGlass.addColorStop(1, '#D8E5F0');
  ctx.fillStyle = winGlass;
  ctx.fill();

  // Window frame & mullions
  ctx.strokeStyle = '#D6D3CD';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Window mullion (crossbar)
  ctx.beginPath();
  ctx.moveTo(winTopX1 + (winTopX2 - winTopX1) * 0.5, winTopY1 + (winTopY2 - winTopY1) * 0.5);
  ctx.lineTo(winBotX1 + (winBotX2 - winBotX1) * 0.5, winBotY1 + (winBotY2 - winBotY1) * 0.5);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo((winTopX1 + winBotX1) * 0.45, (winTopY1 + winBotY1) * 0.45);
  ctx.lineTo((winTopX2 + winBotX2) * 0.45, (winTopY2 + winBotY2) * 0.45);
  ctx.stroke();
  ctx.restore();

  // 4. RIGHT WALL (in perspective)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(width, 0);
  ctx.lineTo(backRight, ceilingY);
  ctx.lineTo(backRight, floorY);
  ctx.lineTo(width, sideFloorY);
  ctx.closePath();
  ctx.fillStyle = colorHex;
  ctx.fill();

  const rightWallShadow = ctx.createLinearGradient(backRight, 0, width, 0);
  rightWallShadow.addColorStop(0, 'rgba(0, 0, 0, 0.08)');
  rightWallShadow.addColorStop(1, 'rgba(0, 0, 0, 0.20)');
  ctx.fillStyle = rightWallShadow;
  ctx.fill();
  ctx.restore();

  // 5. HARDWOOD FLOORING
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, sideFloorY);
  ctx.lineTo(backLeft, floorY);
  ctx.lineTo(backRight, floorY);
  ctx.lineTo(width, sideFloorY);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();

  // Scandinavian warm oak wood gradient
  const floorGrad = ctx.createLinearGradient(vpX, floorY, vpX, height);
  floorGrad.addColorStop(0, '#E5D3BD');
  floorGrad.addColorStop(0.35, '#DEC6AE');
  floorGrad.addColorStop(0.75, '#CEB396');
  floorGrad.addColorStop(1, '#BC9F80');
  ctx.fillStyle = floorGrad;
  ctx.fill();

  // Radiosity Wall Color Bounce on floor near baseboard
  const floorBounce = ctx.createLinearGradient(0, floorY, 0, floorY + 60);
  floorBounce.addColorStop(0, 'rgba(0, 0, 0, 0.12)');
  floorBounce.addColorStop(1, 'transparent');
  ctx.fillStyle = floorBounce;
  ctx.fill();

  // Perspective Floorboard Planks converging towards vanishing point
  const numPlanks = 16;
  const floorWidthAtBottom = width * 1.4;
  const startX = -width * 0.2;
  const plankSpacing = floorWidthAtBottom / numPlanks;

  ctx.strokeStyle = 'rgba(70, 50, 30, 0.12)';
  ctx.lineWidth = 1;

  for (let i = 0; i <= numPlanks; i++) {
    const bottomX = startX + i * plankSpacing;
    ctx.beginPath();
    ctx.moveTo(vpX + (bottomX - vpX) * 0.22, floorY);
    ctx.lineTo(bottomX, height);
    ctx.stroke();

    // Subtle 1px highlight line next to plank groove
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.beginPath();
    ctx.moveTo(vpX + (bottomX - vpX) * 0.22 + 1, floorY);
    ctx.lineTo(bottomX + 1, height);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(70, 50, 30, 0.12)';
  }

  // Staggered horizontal plank butt joints
  const jointRows = [floorY + 45, floorY + 105, floorY + 180, floorY + 250];
  ctx.strokeStyle = 'rgba(60, 45, 25, 0.10)';
  jointRows.forEach((rowY, idx) => {
    const rowT = (rowY - floorY) / (height - floorY);
    const rowWidth = (backRight - backLeft) + ((width - (backRight - backLeft)) * rowT);
    const rowStart = vpX - rowWidth * 0.5;
    const step = rowWidth / 6;
    const offset = (idx % 2) * (step * 0.5);

    for (let x = rowStart + offset; x < rowStart + rowWidth; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, rowY - 5);
      ctx.lineTo(x + 8, rowY + 5);
      ctx.stroke();
    }
  });

  // Soft natural daylight beam cast across the floor from left window
  ctx.beginPath();
  ctx.moveTo(winBotX1, winBotY1);
  ctx.lineTo(winBotX2, winBotY2);
  ctx.lineTo(backLeft + 350, floorY);
  ctx.lineTo(width * 0.75, height);
  ctx.lineTo(width * 0.25, height);
  ctx.closePath();
  const sunBeam = ctx.createLinearGradient(winBotX1, winBotY1, width * 0.6, height);
  sunBeam.addColorStop(0, 'rgba(255, 255, 245, 0.20)');
  sunBeam.addColorStop(0.5, 'rgba(255, 255, 240, 0.10)');
  sunBeam.addColorStop(1, 'transparent');
  ctx.fillStyle = sunBeam;
  ctx.fill();
  ctx.restore();

  // 6. ARCHITECTURAL SKIRTING BOARDS (BASEBOARDS)
  ctx.save();
  const baseboardHeight = 14;

  // Back baseboard
  ctx.fillStyle = '#EDEAE3';
  ctx.fillRect(backLeft, floorY - baseboardHeight, backRight - backLeft, baseboardHeight);

  // Baseboard top highlight & bottom shadow
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(backLeft, floorY - baseboardHeight);
  ctx.lineTo(backRight, floorY - baseboardHeight);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.beginPath();
  ctx.moveTo(backLeft, floorY);
  ctx.lineTo(backRight, floorY);
  ctx.stroke();

  // Left baseboard in perspective
  ctx.beginPath();
  ctx.moveTo(0, sideFloorY - baseboardHeight);
  ctx.lineTo(backLeft, floorY - baseboardHeight);
  ctx.lineTo(backLeft, floorY);
  ctx.lineTo(0, sideFloorY);
  ctx.closePath();
  ctx.fillStyle = '#E3DFD7';
  ctx.fill();

  // Right baseboard in perspective
  ctx.beginPath();
  ctx.moveTo(backRight, floorY - baseboardHeight);
  ctx.lineTo(width, sideFloorY - baseboardHeight);
  ctx.lineTo(width, sideFloorY);
  ctx.lineTo(backRight, floorY);
  ctx.closePath();
  ctx.fillStyle = '#DFDBD3';
  ctx.fill();
  ctx.restore();

  // Return crisp high-quality JPEG
  return canvas.toDataURL('image/jpeg', 0.92);
}

