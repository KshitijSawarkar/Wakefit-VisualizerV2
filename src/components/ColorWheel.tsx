'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RotateCcw, Check, Sparkles } from 'lucide-react';

interface ColorWheelProps {
  currentColorHex: string;
  onColorChange: (colorHex: string, colorName: string) => void;
  className?: string;
}

// Convert HSL (0-360, 0-100%, 0-100%) to RGB (0-255)
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

// Convert RGB (0-255) to Hex string (#RRGGBB)
function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map(x => x.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

// Convert HSL to Hex
function hslToHex(h: number, s: number, l: number): string {
  const [r, g, b] = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

// Convert Hex string to HSL
function hexToHsl(hex: string): { h: number; s: number; l: number } {
  let clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    clean = clean.split('').map(c => c + c).join('');
  }
  if (!/^([0-9A-Fa-f]{6})$/.test(clean)) {
    return { h: 36, s: 30, l: 92 }; // fallback warm alabaster
  }
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

// Generate human-friendly interior paint tone name based on HSL
function getInteriorToneName(h: number, s: number, l: number, hex: string): string {
  if (l > 95 && s < 10) return 'Pure Architectural White';
  if (l > 88 && s < 25) {
    if (h >= 25 && h < 55) return 'Warm Alabaster White';
    if (h >= 55 && h < 160) return 'Crisp Botanical White';
    if (h >= 160 && h < 260) return 'Cool Gallery White';
    return 'Soft Porcelain Neutral';
  }
  if (s < 15) {
    if (l > 75) return 'Soft Muted Greige';
    if (l > 50) return 'Contemporary Stone Gray';
    if (l > 25) return 'Architectural Charcoal';
    return 'Deep Obsidian Black';
  }
  if (h >= 0 && h < 25) {
    if (l > 75) return 'Soft Terracotta Blush';
    if (l > 50) return 'Warm Rust Clay';
    return 'Deep Tuscan Crimson';
  }
  if (h >= 25 && h < 50) {
    if (l > 75) return 'Warm Oat Greige';
    if (l > 50) return 'Golden Amber Ochre';
    return 'Rich Saddle Brown';
  }
  if (h >= 50 && h < 85) {
    if (l > 75) return 'Soft Lemon Alabaster';
    if (l > 50) return 'Sunlit Olive Gold';
    return 'Deep Bronzed Olive';
  }
  if (h >= 85 && h < 165) {
    if (l > 75) return 'Calming Sage Mist';
    if (l > 50) return 'Organic Eucalyptus Green';
    return 'Deep Botanical Pine';
  }
  if (h >= 165 && h < 255) {
    if (l > 75) return 'Serene Nordic Ice';
    if (l > 50) return 'Coastal Slate Blue';
    return 'Midnight Architectural Navy';
  }
  if (h >= 255 && h < 320) {
    if (l > 75) return 'Soft Heather Lavender';
    if (l > 50) return 'Regal Velvet Plum';
    return 'Deep Aubergine Purple';
  }
  return `Custom Wall Tone (${hex})`;
}

// Quick curated architectural interior lightness presets
const INTERIOR_LIGHTNESS_PRESETS = [
  { label: 'Airy Pastel', l: 92, desc: '92% Bright' },
  { label: 'Soft Wall', l: 82, desc: '82% Cozy' },
  { label: 'Medium Tone', l: 60, desc: '60% Balanced' },
  { label: 'Accent Wall', l: 35, desc: '35% Deep' }
];

export const ColorWheel: React.FC<ColorWheelProps> = ({
  currentColorHex,
  onColorChange,
  className = ''
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hsl, setHsl] = useState(() => hexToHsl(currentColorHex));
  const [isDraggingWheel, setIsDraggingWheel] = useState(false);
  const [hexInput, setHexInput] = useState(currentColorHex);

  const WHEEL_RADIUS = 90;
  const WHEEL_SIZE = WHEEL_RADIUS * 2;

  // Sync internal state when external currentColorHex changes
  useEffect(() => {
    const nextHsl = hexToHsl(currentColorHex);
    setHsl(nextHsl);
    setHexInput(currentColorHex.toUpperCase());
  }, [currentColorHex]);

  // Render the 360-degree color wheel on canvas
  const drawWheel = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, WHEEL_SIZE, WHEEL_SIZE);

    const imgData = ctx.createImageData(WHEEL_SIZE, WHEEL_SIZE);
    const data = imgData.data;

    // Use current lightness for the wheel render to show true color shades
    const currentL = hsl.l / 100;

    for (let py = 0; py < WHEEL_SIZE; py++) {
      const dy = py - WHEEL_RADIUS;
      for (let px = 0; px < WHEEL_SIZE; px++) {
        const dx = px - WHEEL_RADIUS;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const idx = (py * WHEEL_SIZE + px) * 4;

        if (dist <= WHEEL_RADIUS) {
          const angle = Math.atan2(dy, dx);
          const hue = (angle * 180 / Math.PI + 360) % 360;
          const sat = dist / WHEEL_RADIUS; // 0..1

          const [r, g, b] = hslToRgb(hue, sat * 100, currentL * 100);

          // Subtle edge smoothing antialiasing
          const edgeAlpha = dist > WHEEL_RADIUS - 1 ? Math.max(0, WHEEL_RADIUS - dist) : 1;
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = Math.round(edgeAlpha * 255);
        } else {
          data[idx + 3] = 0;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // Draw active color marker
    const rad = (hsl.h * Math.PI) / 180;
    const markerDist = (hsl.s / 100) * WHEEL_RADIUS;
    const markerX = WHEEL_RADIUS + Math.cos(rad) * markerDist;
    const markerY = WHEEL_RADIUS + Math.sin(rad) * markerDist;

    // Outer ring shadow
    ctx.beginPath();
    ctx.arc(markerX, markerY, 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fill();

    // White ring
    ctx.beginPath();
    ctx.arc(markerX, markerY, 7, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Current color center dot
    ctx.beginPath();
    ctx.arc(markerX, markerY, 4, 0, Math.PI * 2);
    ctx.fillStyle = currentColorHex;
    ctx.fill();
  }, [hsl.h, hsl.s, hsl.l, currentColorHex, WHEEL_RADIUS, WHEEL_SIZE]);

  useEffect(() => {
    drawWheel();
  }, [drawWheel]);

  // Handle color wheel interaction from client coordinates
  const handleWheelInteraction = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left - WHEEL_RADIUS;
    const y = clientY - rect.top - WHEEL_RADIUS;

    const dist = Math.sqrt(x * x + y * y);
    const clampedDist = Math.min(WHEEL_RADIUS, dist);
    const angle = Math.atan2(y, x);
    const newHue = Math.round((angle * 180 / Math.PI + 360) % 360);
    const newSat = Math.round((clampedDist / WHEEL_RADIUS) * 100);

    const nextHsl = { ...hsl, h: newHue, s: newSat };
    setHsl(nextHsl);

    const newHex = hslToHex(nextHsl.h, nextHsl.s, nextHsl.l);
    setHexInput(newHex);
    const toneName = getInteriorToneName(nextHsl.h, nextHsl.s, nextHsl.l, newHex);
    onColorChange(newHex, toneName);
  }, [hsl, onColorChange, WHEEL_RADIUS]);

  // Mouse & Touch events for dragging on the wheel
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDraggingWheel(true);
    handleWheelInteraction(e.clientX, e.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length > 0) {
      setIsDraggingWheel(true);
      handleWheelInteraction(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  useEffect(() => {
    if (!isDraggingWheel) return;

    const handleMouseMove = (e: MouseEvent) => {
      handleWheelInteraction(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        handleWheelInteraction(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handleEnd = () => {
      setIsDraggingWheel(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleEnd);
    window.addEventListener('touchcancel', handleEnd);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleEnd);
      window.removeEventListener('touchcancel', handleEnd);
    };
  }, [isDraggingWheel, handleWheelInteraction]);

  // Handle lightness change from the slider
  const handleLightnessChange = (newLightness: number) => {
    const nextHsl = { ...hsl, l: newLightness };
    setHsl(nextHsl);
    const newHex = hslToHex(nextHsl.h, nextHsl.s, nextHsl.l);
    setHexInput(newHex);
    const toneName = getInteriorToneName(nextHsl.h, nextHsl.s, nextHsl.l, newHex);
    onColorChange(newHex, toneName);
  };

  // Handle manual Hex text input
  const handleHexInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.trim();
    if (!val.startsWith('#') && val.length > 0) {
      val = `#${val}`;
    }
    setHexInput(val);

    if (/^#([0-9A-Fa-f]{3}){1,2}$/.test(val)) {
      const nextHsl = hexToHsl(val);
      setHsl(nextHsl);
      const toneName = getInteriorToneName(nextHsl.h, nextHsl.s, nextHsl.l, val.toUpperCase());
      onColorChange(val.toUpperCase(), toneName);
    }
  };

  // Background gradient for lightness slider showing current hue & saturation
  const lightnessGradient = `linear-gradient(to right, #000000 0%, ${hslToHex(hsl.h, hsl.s, 50)} 50%, #ffffff 100%)`;

  return (
    <div className={`p-4 bg-gradient-to-br from-neutral-50/90 to-white rounded-xl border border-[#ebebeb] space-y-4 shadow-xs ${className}`}>
      {/* Top Bar: Live Color Swatch & Tone Title */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#ebebeb]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-full border-2 border-white shadow-md shrink-0 ring-1 ring-black/10"
            style={{ backgroundColor: currentColorHex }}
          />
          <div className="min-w-0">
            <h5 className="text-xs font-bold text-[#171717] truncate leading-tight">
              {getInteriorToneName(hsl.h, hsl.s, hsl.l, currentColorHex)}
            </h5>
            <div className="flex items-center gap-2 mt-0.5 text-[10px] text-[#8f8f8f] font-mono">
              <span>H: {hsl.h}°</span>
              <span>S: {hsl.s}%</span>
              <span>L: {hsl.l}%</span>
            </div>
          </div>
        </div>

        {/* Hex Input Box */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#ebebeb] rounded-lg shadow-2xs shrink-0">
          <span className="text-[11px] font-mono font-semibold text-[#8f8f8f]">HEX</span>
          <input
            type="text"
            value={hexInput}
            onChange={handleHexInputChange}
            placeholder="#F3EFE6"
            maxLength={7}
            className="w-20 bg-transparent text-xs font-mono font-bold text-[#171717] focus:outline-none uppercase"
          />
        </div>
      </div>

      {/* Center: The Interactive 360° Color Wheel Canvas */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-5 pt-1">
        <div className="relative cursor-crosshair select-none touch-none shrink-0 group">
          <canvas
            ref={canvasRef}
            width={WHEEL_SIZE}
            height={WHEEL_SIZE}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            className="rounded-full shadow-lg border-2 border-white/80 ring-1 ring-black/10 transition-transform active:scale-[0.99]"
            title="Click or drag anywhere on the color wheel to select a hue and saturation"
          />
          {/* Subtle center indicator */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none w-1 h-1 rounded-full bg-black/20" />
        </div>

        {/* Right side: Lightness Controller & Presets */}
        <div className="w-full sm:max-w-[200px] space-y-3">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-[#171717] mb-1.5">
              <span>Wall Brightness</span>
              <span className="font-mono text-[11px] text-[#8f8f8f]">{hsl.l}%</span>
            </div>

            {/* Custom Lightness Track Slider */}
            <div className="relative flex items-center">
              <input
                type="range"
                min={10}
                max={96}
                value={hsl.l}
                onChange={(e) => handleLightnessChange(parseInt(e.target.value, 10))}
                className="w-full h-3 rounded-full appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#171717] shadow-inner"
                style={{ background: lightnessGradient }}
                aria-label="Adjust Wall Paint Lightness / Brightness"
              />
            </div>
            <div className="flex justify-between text-[9px] font-mono text-[#8f8f8f] mt-1">
              <span>Deep Tint</span>
              <span>Airy Pastel</span>
            </div>
          </div>

          {/* Quick Tone Presets */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#8f8f8f] block">
              Quick Tone Presets
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {INTERIOR_LIGHTNESS_PRESETS.map((preset) => {
                const isActive = Math.abs(hsl.l - preset.l) <= 4;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleLightnessChange(preset.l)}
                    className={`px-2 py-1.5 text-[10px] font-medium rounded-lg border text-left transition-all cursor-pointer touch-manipulation flex items-center justify-between ${
                      isActive
                        ? 'bg-[#171717] text-white border-[#171717] shadow-2xs font-semibold'
                        : 'bg-white hover:bg-neutral-50 text-[#4d4d4d] border-[#ebebeb]'
                    }`}
                  >
                    <span>{preset.label}</span>
                    <span className={`text-[9px] font-mono ${isActive ? 'text-white/80' : 'text-[#8f8f8f]'}`}>
                      {preset.l}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-center text-[#8f8f8f] pt-1">
        Touch or click anywhere on the 360° Color Wheel to instantly paint the 3D studio room walls
      </p>
    </div>
  );
};
