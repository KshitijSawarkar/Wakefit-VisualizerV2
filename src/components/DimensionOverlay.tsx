'use client';

import React, { useState, useRef, useCallback } from 'react';
import { Ruler, Sparkles, MoveHorizontal, MoveVertical, RotateCcw } from 'lucide-react';
import {
  DimensionEstimate,
  parseFurnitureDimensions,
  calculateWallFit,
  getIdealFurnitureBounds
} from '@/utils/dimensionEstimator';
import { SofaItem, AlignmentOption } from '@/types/visualizer';

interface DimensionOverlayProps {
  dimensionEstimate?: DimensionEstimate | null;
  sofaItem?: SofaItem | null;
  alignment?: AlignmentOption;
  isBed?: boolean;
  isVisible: boolean;
  onToggleVisible: () => void;
  onUpdatePosition?: (updates: {
    furnitureXPctStart?: number;
    furnitureXPctEnd?: number;
    furnitureYPct?: number;
    wallYPct?: number;
  }) => void;
}

export const DimensionOverlay: React.FC<DimensionOverlayProps> = ({
  dimensionEstimate,
  sofaItem,
  alignment = 'center',
  isBed = false,
  isVisible,
  onToggleVisible,
  onUpdatePosition
}) => {
  if (!dimensionEstimate || !sofaItem) return null;

  const parsedFurn = parseFurnitureDimensions(sofaItem, isBed);
  const fit = calculateWallFit(dimensionEstimate.estimatedWallWidthInches, parsedFurn.widthInches, alignment);

  // Ideal bounds matching sofa geometry and alignment (8% to 92% for center, 48% Y)
  const ideal = getIdealFurnitureBounds(sofaItem, isBed, alignment);

  // If user has explicitly dragged the on-screen handles, respect their coordinates;
  // otherwise compute the exact proportional span from FIXED product inches ÷ wall width
  // so changing wall dimensions never stretches or shrinks the sofa label/span improperly.
  const isUserCalibrated = dimensionEstimate.confidence === 'user_calibrated';
  const hasExplicitBounds =
    isUserCalibrated &&
    typeof dimensionEstimate.furnitureXPctStart === 'number' &&
    typeof dimensionEstimate.furnitureXPctEnd === 'number' &&
    (dimensionEstimate.furnitureXPctStart !== ideal.xStart ||
      dimensionEstimate.furnitureXPctEnd !== ideal.xEnd);

  const proportionalSpanPct = Math.max(18, Math.min(92, fit.coveragePct));
  const autoStart =
    alignment === 'left'
      ? 6
      : alignment === 'right'
        ? Math.max(6, 94 - proportionalSpanPct)
        : (100 - proportionalSpanPct) / 2;

  const xStart = hasExplicitBounds
    ? dimensionEstimate.furnitureXPctStart
    : autoStart;
  const xEnd = hasExplicitBounds
    ? dimensionEstimate.furnitureXPctEnd
    : autoStart + proportionalSpanPct;
  const sofaVerticalPct = isUserCalibrated && typeof dimensionEstimate.furnitureYPct === 'number'
    ? dimensionEstimate.furnitureYPct
    : ideal.yPct;
  const wallVerticalPct = typeof dimensionEstimate.wallYPct === 'number'
    ? dimensionEstimate.wallYPct
    : 16;

  const furnLeftPct = Math.max(0, Math.min(85, xStart));
  const furnWidthPct = Math.max(15, Math.min(100 - furnLeftPct, xEnd - xStart));

  // Dragging interaction state
  const [isDraggingLine, setIsDraggingLine] = useState(false);
  const [showAdjustToolbar, setShowAdjustToolbar] = useState(false);
  const dragStartRef = useRef<{ clientX: number; clientY: number; startX: number; startEnd: number; startY: number } | null>(null);

  // Direct Nudge Handlers
  const handleNudgeY = (delta: number) => {
    const nextY = Math.max(25, Math.min(85, sofaVerticalPct + delta));
    onUpdatePosition?.({ furnitureYPct: nextY });
  };

  const handleNudgeX = (delta: number) => {
    const span = xEnd - xStart;
    let nextStart = xStart + delta;
    let nextEnd = xEnd + delta;
    if (nextStart < 2) {
      nextStart = 2;
      nextEnd = nextStart + span;
    }
    if (nextEnd > 98) {
      nextEnd = 98;
      nextStart = nextEnd - span;
    }
    onUpdatePosition?.({
      furnitureXPctStart: Math.round(nextStart),
      furnitureXPctEnd: Math.round(nextEnd)
    });
  };

  const handleAdjustWidth = (delta: number) => {
    const nextStart = Math.max(2, xStart - delta);
    const nextEnd = Math.min(98, xEnd + delta);
    if (nextEnd - nextStart >= 18) {
      onUpdatePosition?.({
        furnitureXPctStart: Math.round(nextStart),
        furnitureXPctEnd: Math.round(nextEnd)
      });
    }
  };

  const handleResetToIdeal = () => {
    onUpdatePosition?.({
      furnitureXPctStart: ideal.xStart,
      furnitureXPctEnd: ideal.xEnd,
      furnitureYPct: ideal.yPct,
      wallYPct: 16
    });
  };

  // Direct drag on the dimension badge
  const handleBadgePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setIsDraggingLine(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: xStart,
      startEnd: xEnd,
      startY: sofaVerticalPct
    };
  };

  const handleBadgePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingLine || !dragStartRef.current) return;
    const container = (e.currentTarget.closest('.dimension-overlay-container') as HTMLElement) || e.currentTarget.parentElement;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const deltaXPct = ((e.clientX - dragStartRef.current.clientX) / rect.width) * 100;
    const deltaYPct = ((e.clientY - dragStartRef.current.clientY) / rect.height) * 100;

    const span = dragStartRef.current.startEnd - dragStartRef.current.startX;
    let nextStart = Math.max(1, Math.min(98 - span, dragStartRef.current.startX + deltaXPct));
    let nextEnd = nextStart + span;
    let nextY = Math.max(25, Math.min(85, dragStartRef.current.startY + deltaYPct));

    onUpdatePosition?.({
      furnitureXPctStart: Math.round(nextStart),
      furnitureXPctEnd: Math.round(nextEnd),
      furnitureYPct: Math.round(nextY)
    });
  };

  const handleBadgePointerUp = (e: React.PointerEvent) => {
    setIsDraggingLine(false);
    dragStartRef.current = null;
  };

  return (
    <>
      {/* Floating Toggle Pill Button (Top Center) */}
      <button
        type="button"
        onClick={onToggleVisible}
        className={`absolute top-3.5 left-1/2 -translate-x-1/2 z-35 flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md transition-all shadow-md cursor-pointer touch-manipulation pointer-events-auto ${isVisible
          ? 'bg-[#171717]/95 text-white border border-white/25 ring-2 ring-blue-500/30'
          : 'bg-white/95 text-[#171717] border border-[#d4d4d4] hover:border-[#171717] hover:bg-white shadow-sm'
          }`}
        title={isVisible ? 'Hide dimension markers' : 'Show architectural wall and furniture dimensions'}
      >
        <Ruler className={`w-3.5 h-3.5 ${isVisible ? 'text-blue-400' : 'text-[#0070f3]'}`} />
        <span>{isVisible ? 'Hide Dimensions' : 'Show Dimensions'}</span>
        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${isVisible ? 'bg-blue-600/40 text-blue-200' : 'bg-gray-100 text-[#4d4d4d]'
          }`}>
          {dimensionEstimate.estimatedWallWidthFormatted}
        </span>
      </button>

      {/* Full Dimension Markers Overlay */}
      {isVisible && (
        <div className="dimension-overlay-container absolute inset-0 pointer-events-none z-25 overflow-hidden animate-in fade-in duration-200 select-none">

          {/* Subtle blueprint grid effect */}
          <div className="absolute inset-0 bg-blue-950/10 pointer-events-none" />

          {/* ============================================================== */}
          {/* 1. TOP / BACK WALL DIMENSION LINE (STRICTLY EDGE TO EDGE)      */}
          {/* ============================================================== */}
          <div
            className="absolute left-0 right-0 w-full transition-all duration-300"
            style={{
              top: `${wallVerticalPct}%`,
            }}
          >
            {/* Full-width container from 0% to 100% */}
            <div className="relative w-full flex items-center">
              {/* Left Edge Boundary Line & Inward Tick */}
              <div className="absolute left-0 -top-4 bottom-0 flex flex-col items-start z-10">
                <div className="w-[3px] h-10 bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.9)]" />
                <span className="hidden sm:inline-block text-[9px] font-mono font-bold text-blue-300 bg-black/85 px-1.5 py-0.5 rounded -ml-0.5 mt-1 border border-blue-500/40 whitespace-nowrap shadow-md">
                  |◀ LEFT EDGE
                </span>
              </div>
              <div className="absolute left-0 w-0 h-0 border-y-[6px] border-y-transparent border-r-[10px] border-r-blue-400" />

              {/* Edge-to-Edge Dashed Connecting Line */}
              <div className="w-full h-[2px] border-t-2 border-dashed border-blue-400/90 shadow-[0_0_8px_rgba(59,130,246,0.7)]" />

              {/* Right Edge Boundary Line & Inward Tick */}
              <div className="absolute right-0 w-0 h-0 border-y-[6px] border-y-transparent border-l-[10px] border-l-blue-400" />
              <div className="absolute right-0 -top-4 bottom-0 flex flex-col items-end z-10">
                <div className="w-[3px] h-10 bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.9)]" />
                <span className="hidden sm:inline-block text-[9px] font-mono font-bold text-blue-300 bg-black/85 px-1.5 py-0.5 rounded -mr-0.5 mt-1 border border-blue-500/40 whitespace-nowrap shadow-md">
                  RIGHT EDGE ▶|
                </span>
              </div>

              {/* Center Floating Badge */}
              <div className="absolute left-1/2 -translate-x-1/2 -top-5 flex flex-col items-center z-20">
                <div className="bg-neutral-900/80 border border-blue-400/70 shadow-md px-3 py-0.5 sm:py-1 rounded-full flex items-center gap-1.5 backdrop-blur-md">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                  <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-tight text-white whitespace-nowrap">
                    Wall Width: {dimensionEstimate.estimatedWallWidthFormatted} ({Math.round(dimensionEstimate.estimatedWallWidthInches)}″)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ============================================================== */}
          {/* 2. FURNITURE DIMENSION LINE (DIRECTLY ON THE SOFA BODY)        */}
          {/* ============================================================== */}
          <div
            className="absolute transition-all duration-150"
            style={{
              top: `${sofaVerticalPct}%`,
              left: `${furnLeftPct}%`,
              width: `${furnWidthPct}%`
            }}
          >
            {/* Horizontal Line with Arrowheads and End Caps */}
            <div className="relative w-full flex items-center">
              {/* Left End-Cap Tick (Sofa Left Armrest Boundary) */}
              <div className="absolute left-0 -top-3.5 flex flex-col items-center z-10 -translate-x-1/2">
                <div className={`w-[2.5px] h-7 rounded-full ${isBed ? 'bg-[#a78bfa] shadow-[0_0_8px_rgba(167,139,250,0.9)]' : 'bg-[#fbbf24] shadow-[0_0_8px_rgba(251,191,36,0.9)]'}`} />
                <span className={`text-[8px] font-mono font-bold px-1 py-0.5 rounded mt-0.5 whitespace-nowrap bg-black/85 border shadow-sm ${isBed ? 'text-purple-300 border-purple-500/40' : 'text-amber-300 border-amber-500/40'}`}>
                  |◀ Left Edge
                </span>
              </div>
              {/* Left Arrowhead pointing outwards to the left edge */}
              <svg className={`absolute left-0 w-3 h-3 -translate-y-1/2 top-1/2 ${isBed ? 'text-[#a78bfa]' : 'text-[#fbbf24]'}`} viewBox="0 0 12 12" fill="currentColor">
                <path d="M0 6 L10 1 L10 11 Z" />
              </svg>

              {/* Continuous Connecting Line directly across sofa */}
              <div className={`w-full h-[2px] ${isBed ? 'bg-[#a78bfa] shadow-[0_0_8px_rgba(167,139,250,0.8)]' : 'bg-[#fbbf24] shadow-[0_0_8px_rgba(251,191,36,0.8)]'}`} />

              {/* Right Arrowhead pointing outwards to the right edge */}
              <svg className={`absolute right-0 w-3 h-3 -translate-y-1/2 top-1/2 ${isBed ? 'text-[#a78bfa]' : 'text-[#fbbf24]'}`} viewBox="0 0 12 12" fill="currentColor">
                <path d="M12 6 L2 1 L2 11 Z" />
              </svg>
              {/* Right End-Cap Tick (Sofa Right Armrest Boundary) */}
              <div className="absolute right-0 -top-3.5 flex flex-col items-center z-10 translate-x-1/2">
                <div className={`w-[2.5px] h-7 rounded-full ${isBed ? 'bg-[#a78bfa] shadow-[0_0_8px_rgba(167,139,250,0.9)]' : 'bg-[#fbbf24] shadow-[0_0_8px_rgba(251,191,36,0.9)]'}`} />
                <span className={`text-[8px] font-mono font-bold px-1 py-0.5 rounded mt-0.5 whitespace-nowrap bg-black/85 border shadow-sm ${isBed ? 'text-purple-300 border-purple-500/40' : 'text-amber-300 border-amber-500/40'}`}>
                  Right Edge ▶|
                </span>
              </div>

              {/* Center Floating Badge directly on the sofa - SLIM, GLASSMORPHIC, ZERO CLUTTER */}
              <div
                className="absolute left-1/2 -translate-x-1/2 -top-3.5 flex flex-col items-center z-20 pointer-events-auto cursor-grab active:cursor-grabbing"
                onPointerDown={handleBadgePointerDown}
                onPointerMove={handleBadgePointerMove}
                onPointerUp={handleBadgePointerUp}
                title="Drag to position dimension line directly on the sofa"
              >
                <div className={`border shadow-lg px-3 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-md transition-transform hover:scale-105 active:scale-95 ${isBed
                  ? 'bg-neutral-900/90 border-purple-400/80 text-purple-200 shadow-purple-950/40'
                  : 'bg-neutral-900/90 border-amber-400/80 text-amber-200 shadow-amber-950/40'
                  }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${isBed ? 'bg-purple-400 animate-pulse' : 'bg-amber-400 animate-pulse'}`} />
                  <span className="text-[11px] font-mono font-bold tracking-tight text-white whitespace-nowrap">
                    {isBed ? 'Bed Width:' : 'Sofa Length:'} {parsedFurn.lengthFormatted || parsedFurn.formatted}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Left Legend Badge */}
          <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-black/85 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/10 text-white text-[10px] font-mono shadow-md">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>Scale Ref: {isBed ? 'Bed 23″ H' : 'Sofa 17.5″ H'}</span>
            <span className="text-white/40">•</span>
            <span>Coverage: {fit.coveragePct}%</span>
            <span className="text-white/40">•</span>
            <span className="text-blue-300">Edge-to-Edge Wall</span>
          </div>

          {/* Bottom Right Floating Nudge & Alignment Toolbar */}
          <div className="absolute bottom-3 right-3 pointer-events-auto z-30 flex items-center gap-1.5 bg-black/85 backdrop-blur-md p-1.5 rounded-xl border border-white/20 text-white shadow-xl">
            <button
              type="button"
              onClick={() => setShowAdjustToolbar(!showAdjustToolbar)}
              className="px-2 py-1 bg-white/10 hover:bg-white/20 text-white text-[10px] font-semibold rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
              title="Open fine-tuning alignment controls"
            >
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span>{showAdjustToolbar ? 'Hide Controls' : 'Fine-Tune Alignment'}</span>
            </button>

            {showAdjustToolbar && (
              <div className="flex items-center gap-1.5 pl-1 border-l border-white/15 animate-in fade-in">
                {/* Vertical Up / Down */}
                <div className="flex items-center gap-0.5 bg-white/10 rounded-lg p-0.5" title="Move dimension line vertically">
                  <button
                    type="button"
                    onClick={() => handleNudgeY(-2)}
                    className="px-1.5 py-0.5 hover:bg-white/20 rounded text-[10px] font-mono cursor-pointer"
                  >
                    ▲ Up
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNudgeY(2)}
                    className="px-1.5 py-0.5 hover:bg-white/20 rounded text-[10px] font-mono cursor-pointer"
                  >
                    ▼ Down
                  </button>
                </div>

                {/* Horizontal Left / Right */}
                <div className="flex items-center gap-0.5 bg-white/10 rounded-lg p-0.5" title="Move dimension line horizontally">
                  <button
                    type="button"
                    onClick={() => handleNudgeX(-2)}
                    className="px-1.5 py-0.5 hover:bg-white/20 rounded text-[10px] font-mono cursor-pointer"
                  >
                    ◀
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNudgeX(2)}
                    className="px-1.5 py-0.5 hover:bg-white/20 rounded text-[10px] font-mono cursor-pointer"
                  >
                    ▶
                  </button>
                </div>

                {/* Width Span */}
                <div className="flex items-center gap-0.5 bg-white/10 rounded-lg p-0.5" title="Adjust dimension span width">
                  <button
                    type="button"
                    onClick={() => handleAdjustWidth(-2)}
                    className="px-1.5 py-0.5 hover:bg-white/20 rounded text-[10px] font-mono cursor-pointer"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdjustWidth(2)}
                    className="px-1.5 py-0.5 hover:bg-white/20 rounded text-[10px] font-mono cursor-pointer"
                  >
                    +
                  </button>
                </div>

                {/* Reset to Sofa */}
                <button
                  type="button"
                  onClick={handleResetToIdeal}
                  className="px-2 py-1 bg-amber-500/80 hover:bg-amber-500 text-black font-semibold rounded text-[10px] cursor-pointer flex items-center gap-0.5"
                  title="Snap back to default sofa geometry"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Snap</span>
                </button>
              </div>
            )}
          </div>

        </div>
      )}
    </>
  );
};
