'use client';

import React from 'react';
import { Ruler } from 'lucide-react';
import { DimensionEstimate, parseFurnitureDimensions, calculateWallFit } from '@/utils/dimensionEstimator';
import { SofaItem, AlignmentOption } from '@/types/visualizer';

interface DimensionOverlayProps {
  dimensionEstimate?: DimensionEstimate | null;
  sofaItem?: SofaItem | null;
  alignment?: AlignmentOption;
  isBed?: boolean;
  isVisible: boolean;
  onToggleVisible: () => void;
}

export const DimensionOverlay: React.FC<DimensionOverlayProps> = ({
  dimensionEstimate,
  sofaItem,
  alignment = 'center',
  isBed = false,
  isVisible,
  onToggleVisible
}) => {
  if (!dimensionEstimate || !sofaItem) return null;

  const parsedFurn = parseFurnitureDimensions(sofaItem, isBed);
  const fit = calculateWallFit(dimensionEstimate.estimatedWallWidthInches, parsedFurn.widthInches, alignment);

  // Calculate furniture span as a percentage of the back wall
  const wallSpanPct = dimensionEstimate.wallXPctEnd - dimensionEstimate.wallXPctStart; // e.g. 76%
  let furnWidthPctOfContainer = (parsedFurn.widthInches / dimensionEstimate.estimatedWallWidthInches) * wallSpanPct;
  furnWidthPctOfContainer = Math.max(30, Math.min(88, furnWidthPctOfContainer));

  // Determine horizontal positioning of the furniture dimension line
  let furnLeftPct = 50 - (furnWidthPctOfContainer / 2);
  if (alignment === 'left') {
    furnLeftPct = dimensionEstimate.wallXPctStart + 2;
  } else if (alignment === 'right') {
    furnLeftPct = dimensionEstimate.wallXPctEnd - furnWidthPctOfContainer - 2;
  }

  return (
    <>
      {/* Floating Toggle Pill Button (Top Left or Top Center) */}
      <button
        type="button"
        onClick={onToggleVisible}
        className={`absolute top-3.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md transition-all shadow-md cursor-pointer touch-manipulation ${
          isVisible
            ? 'bg-[#171717]/95 text-white border border-white/25 ring-2 ring-blue-500/30'
            : 'bg-white/90 text-[#171717] border border-[#d4d4d4] hover:bg-white'
        }`}
        title="Toggle architectural wall & furniture dimension markers"
      >
        <Ruler className={`w-3.5 h-3.5 ${isVisible ? 'text-blue-400' : 'text-[#0070f3]'}`} />
        <span>Dimensions {isVisible ? 'ON' : 'OFF'}</span>
        <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
          isVisible ? 'bg-blue-600/40 text-blue-200' : 'bg-gray-100 text-[#4d4d4d]'
        }`}>
          {dimensionEstimate.estimatedWallWidthFormatted}
        </span>
      </button>

      {/* Full Dimension Markers Overlay */}
      {isVisible && (
        <div className="absolute inset-0 pointer-events-none z-25 overflow-hidden animate-in fade-in duration-200">
          
          {/* Subtle blueprint grid effect */}
          <div className="absolute inset-0 bg-blue-950/10 pointer-events-none" />

          {/* ============================================================== */}
          {/* 1. TOP / BACK WALL DIMENSION LINE                             */}
          {/* ============================================================== */}
          <div
            className="absolute transition-all duration-300"
            style={{
              top: `${dimensionEstimate.wallYPct}%`,
              left: `${dimensionEstimate.wallXPctStart}%`,
              right: `${100 - dimensionEstimate.wallXPctEnd}%`,
            }}
          >
            {/* Horizontal Line with Arrowheads and End Caps */}
            <div className="relative w-full flex items-center">
              {/* Left End-Cap Tick */}
              <div className="absolute -left-1 -top-3 w-[2px] h-7 bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
              {/* Left Arrowhead */}
              <div className="absolute left-0 w-0 h-0 border-y-[5px] border-y-transparent border-r-[8px] border-r-blue-400" />

              {/* Dashed Connecting Line */}
              <div className="w-full h-[2px] border-t-2 border-dashed border-blue-400/90 shadow-[0_0_6px_rgba(59,130,246,0.6)]" />

              {/* Right Arrowhead */}
              <div className="absolute right-0 w-0 h-0 border-y-[5px] border-y-transparent border-l-[8px] border-l-blue-400" />
              {/* Right End-Cap Tick */}
              <div className="absolute -right-1 -top-3 w-[2px] h-7 bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />

              {/* Center Floating Badge */}
              <div className="absolute left-1/2 -translate-x-1/2 -top-5 flex flex-col items-center">
                <div className="bg-[#171717]/95 border border-blue-400/60 shadow-xl px-3 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-md">
                  <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
                  <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-tight text-white whitespace-nowrap">
                    ESTIMATED WALL WIDTH: {dimensionEstimate.estimatedWallWidthFormatted} ({Math.round(dimensionEstimate.estimatedWallWidthInches)}″)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ============================================================== */}
          {/* 2. BOTTOM / NEW FURNITURE DIMENSION LINE                      */}
          {/* ============================================================== */}
          <div
            className="absolute transition-all duration-300"
            style={{
              bottom: '12%',
              left: `${furnLeftPct}%`,
              width: `${furnWidthPctOfContainer}%`
            }}
          >
            {/* Horizontal Line with Arrowheads and End Caps */}
            <div className="relative w-full flex items-center">
              {/* Left End-Cap Tick */}
              <div className={`absolute -left-1 -top-3 w-[2px] h-7 ${isBed ? 'bg-[#502880] shadow-[0_0_8px_rgba(80,40,128,0.9)]' : 'bg-[#ea580c] shadow-[0_0_8px_rgba(234,88,12,0.9)]'}`} />
              {/* Left Arrowhead */}
              <div className={`absolute left-0 w-0 h-0 border-y-[5px] border-y-transparent ${isBed ? 'border-r-[8px] border-r-[#502880]' : 'border-r-[8px] border-r-[#ea580c]'}`} />

              {/* Dashed Connecting Line */}
              <div className={`w-full h-[2px] border-t-2 border-dashed ${isBed ? 'border-[#502880]/90 shadow-[0_0_6px_rgba(80,40,128,0.6)]' : 'border-[#ea580c]/90 shadow-[0_0_6px_rgba(234,88,12,0.6)]'}`} />

              {/* Right Arrowhead */}
              <div className={`absolute right-0 w-0 h-0 border-y-[5px] border-y-transparent ${isBed ? 'border-l-[8px] border-l-[#502880]' : 'border-l-[8px] border-l-[#ea580c]'}`} />
              {/* Right End-Cap Tick */}
              <div className={`absolute -right-1 -top-3 w-[2px] h-7 ${isBed ? 'bg-[#502880] shadow-[0_0_8px_rgba(80,40,128,0.9)]' : 'bg-[#ea580c] shadow-[0_0_8px_rgba(234,88,12,0.9)]'}`} />

              {/* Center Floating Badge */}
              <div className="absolute left-1/2 -translate-x-1/2 -top-5 flex flex-col items-center">
                <div className={`border shadow-xl px-3 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-md ${
                  isBed
                    ? 'bg-[#502880]/95 border-purple-300/60 shadow-purple-950/30'
                    : 'bg-[#ea580c]/95 border-orange-300/60 shadow-orange-950/30'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${isBed ? 'bg-purple-200' : 'bg-orange-200'}`} />
                  <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-tight text-white whitespace-nowrap">
                    NEW {isBed ? 'BED' : 'SOFA'}: {sofaItem.name.toUpperCase()} • {parsedFurn.formatted}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ============================================================== */}
          {/* 3. SIDE CLEARANCE PILL BADGES (LEFT & RIGHT)                   */}
          {/* ============================================================== */}
          {fit.totalClearanceInches > 12 && (
            <>
              {/* Left Clearance */}
              {fit.leftClearanceInches > 6 && (
                <div
                  className="hidden sm:flex absolute items-center gap-1 px-2 py-0.5 rounded bg-black/75 border border-white/20 text-white text-[9px] font-mono backdrop-blur-sm"
                  style={{
                    bottom: '12%',
                    left: `${Math.max(2, (dimensionEstimate.wallXPctStart + furnLeftPct) / 2 - 4)}%`,
                    transform: 'translateY(-50%)'
                  }}
                >
                  <span>◀ {fit.leftClearanceFormatted} ▶</span>
                </div>
              )}

              {/* Right Clearance */}
              {fit.rightClearanceInches > 6 && (
                <div
                  className="hidden sm:flex absolute items-center gap-1 px-2 py-0.5 rounded bg-black/75 border border-white/20 text-white text-[9px] font-mono backdrop-blur-sm"
                  style={{
                    bottom: '12%',
                    left: `${Math.min(90, (furnLeftPct + furnWidthPctOfContainer + dimensionEstimate.wallXPctEnd) / 2 - 4)}%`,
                    transform: 'translateY(-50%)'
                  }}
                >
                  <span>◀ {fit.rightClearanceFormatted} ▶</span>
                </div>
              )}
            </>
          )}

          {/* Bottom Left Legend Badge */}
          <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-black/85 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/10 text-white text-[10px] font-mono shadow-md">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>Scale Ref: {isBed ? 'Bed 23″ H' : 'Sofa 17.5″ H'}</span>
            <span className="text-white/40">•</span>
            <span>Coverage: {fit.coveragePct}%</span>
          </div>

        </div>
      )}
    </>
  );
};

