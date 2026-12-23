import * as THREE from 'three';
import { FloorMaterialType } from './types';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num) || full.length !== 6) return { r: 180, g: 136, b: 99 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function clamp(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

export function createFloorTextures(
  material: FloorMaterialType,
  tintHex: string,
  repeatX = 3,
  repeatY = 3
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rgb = hexToRgb(tintHex);
  const rand = seededRandom(material.length * 1000 + rgb.r * 7 + rgb.g * 13);

  ctx.fillStyle = tintHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const isTile = material === 'marble' || material === 'travertine' || material === 'slate';
  const isConcrete = material === 'concrete';

  if (isTile) {
    const grid = 2;
    const tile = size / grid;
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const delta = (rand() - 0.5) * 14;
        ctx.fillStyle = `rgb(${clamp(rgb.r + delta)}, ${clamp(rgb.g + delta)}, ${clamp(rgb.b + delta)})`;
        ctx.fillRect(c * tile, r * tile, tile, tile);

        // Subtle stone veining
        for (let v = 0; v < 5; v++) {
          ctx.strokeStyle =
            material === 'slate'
              ? `rgba(255,255,255,${0.04 + rand() * 0.06})`
              : `rgba(110,104,96,${0.05 + rand() * 0.08})`;
          ctx.lineWidth = 1 + rand() * 2;
          ctx.beginPath();
          let vx = c * tile + rand() * tile;
          let vy = r * tile;
          ctx.moveTo(vx, vy);
          for (let s = 0; s < 5; s++) {
            vx += (rand() - 0.5) * 55;
            vy += tile / 5;
            ctx.lineTo(vx, vy);
          }
          ctx.stroke();
        }
      }
    }
    // Grout seams
    ctx.strokeStyle = material === 'slate' ? 'rgba(20,22,25,0.55)' : 'rgba(130,126,118,0.34)';
    ctx.lineWidth = 3;
    bCtx.strokeStyle = '#383838';
    bCtx.lineWidth = 4;
    for (let i = 0; i <= grid; i++) {
      const p = i * tile;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(p, 0);
      bCtx.lineTo(p, size);
      bCtx.moveTo(0, p);
      bCtx.lineTo(size, p);
      bCtx.stroke();
    }
  } else if (isConcrete) {
    for (let i = 0; i < 900; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rad = 2 + rand() * 22;
      const d = (rand() - 0.5) * 26;
      ctx.fillStyle = `rgba(${clamp(rgb.r + d)}, ${clamp(rgb.g + d)}, ${clamp(rgb.b + d)}, 0.14)`;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();

      const bd = clamp(128 + d * 1.6);
      bCtx.fillStyle = `rgba(${bd},${bd},${bd},0.16)`;
      bCtx.beginPath();
      bCtx.arc(x, y, rad * 0.7, 0, Math.PI * 2);
      bCtx.fill();
    }
  } else {
    // Realistic staggered wood planks (IKEA-style oak/ash/walnut/teak)
    const rows = 8;
    const plankH = size / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * plankH;
      const offset = (r % 2) * (size * 0.35) + rand() * 40;
      const joints = [0, offset % size, (offset + size * 0.5) % size].sort((a, b) => a - b);
      joints.push(size);

      for (let j = 0; j < joints.length - 1; j++) {
        const x1 = joints[j];
        const w = joints[j + 1] - x1;
        if (w < 4) continue;

        const tone = (rand() - 0.5) * 26;
        ctx.fillStyle = `rgb(${clamp(rgb.r + tone)}, ${clamp(rgb.g + tone * 0.9)}, ${clamp(rgb.b + tone * 0.75)})`;
        ctx.fillRect(x1, y, w, plankH);

        // Fine wood grain lines
        const grainCount = 14;
        for (let g = 0; g < grainCount; g++) {
          const gy = y + (g / grainCount) * plankH + rand() * 2;
          const dark = rand() > 0.35;
          ctx.strokeStyle = dark
            ? `rgba(${clamp(rgb.r * 0.55)}, ${clamp(rgb.g * 0.5)}, ${clamp(rgb.b * 0.45)}, ${0.08 + rand() * 0.14})`
            : `rgba(255,248,235,${0.05 + rand() * 0.08})`;
          ctx.lineWidth = 0.8 + rand() * 1.4;
          ctx.beginPath();
          ctx.moveTo(x1, gy);
          ctx.bezierCurveTo(
            x1 + w * 0.33,
            gy + (rand() - 0.5) * 5,
            x1 + w * 0.66,
            gy + (rand() - 0.5) * 5,
            x1 + w,
            gy + (rand() - 0.5) * 3
          );
          ctx.stroke();

          bCtx.strokeStyle = dark ? 'rgba(95,95,95,0.28)' : 'rgba(155,155,155,0.22)';
          bCtx.lineWidth = 1;
          bCtx.beginPath();
          bCtx.moveTo(x1, gy);
          bCtx.lineTo(x1 + w, gy);
          bCtx.stroke();
        }

        // Subtle plank end seam
        ctx.strokeStyle = 'rgba(40,26,14,0.24)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x1, y + plankH);
        ctx.stroke();

        bCtx.strokeStyle = '#383838';
        bCtx.lineWidth = 2;
        bCtx.beginPath();
        bCtx.moveTo(x1, y);
        bCtx.lineTo(x1, y + plankH);
        bCtx.stroke();
      }

      // Plank horizontal groove
      ctx.strokeStyle = 'rgba(35,22,10,0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();

      bCtx.strokeStyle = '#404040';
      bCtx.lineWidth = 2;
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y);
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);

  return { map, bumpMap };
}

export function createPlasterWallTexture(tintHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rgb = hexToRgb(tintHex);
  const rand = seededRandom(rgb.r * 31 + rgb.g * 17 + rgb.b * 7);

  ctx.fillStyle = tintHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 1.5 + rand() * 8;
    const d = (rand() - 0.5) * 9;
    ctx.fillStyle = `rgba(${clamp(rgb.r + d)}, ${clamp(rgb.g + d)}, ${clamp(rgb.b + d)}, 0.16)`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFabricTexture(tintHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rgb = hexToRgb(tintHex);

  ctx.fillStyle = tintHex;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle =
      y % 6 === 0
        ? `rgba(${clamp(rgb.r + 12)},${clamp(rgb.g + 12)},${clamp(rgb.b + 12)},0.22)`
        : `rgba(${clamp(rgb.r - 12)},${clamp(rgb.g - 12)},${clamp(rgb.b - 12)},0.18)`;
    ctx.fillRect(0, y, size, 1.5);
  }
  for (let x = 0; x < size; x += 3) {
    ctx.fillStyle =
      x % 6 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, 0, 1.2, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
