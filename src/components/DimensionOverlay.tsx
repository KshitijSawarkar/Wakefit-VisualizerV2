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

  // Calculate furniture span as a percentage of the total edge-to-edge wall
  let furnWidthPctOfContainer = (parsedFurn.widthInches / dimensionEstimate.estimatedWallWidthInches) * 100;
  furnWidthPctOfContainer = Math.max(30, Math.min(85, furnWidthPctOfContainer));

  // Determine horizontal positioning of the furniture dimension line
  let furnLeftPct = 50 - (furnWidthPctOfContainer / 2);
  if (alignment === 'left') {
    furnLeftPct = 4;
  } else if (alignment === 'right') {
    furnLeftPct = 100 - furnWidthPctOfContainer - 4;
  }

  // Vertical position: Sofa dimension line sits directly ON the sofa cushions/seat
  const sofaVerticalPct = dimensionEstimate.furnitureYPct || 65;
  // Wall vertical position: upper wall
  const wallVerticalPct = dimensionEstimate.wallYPct || 16;

  return (
    <>
      {/* Floating Toggle Pill Button (Top Center) */}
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
        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
          isVisible ? 'bg-blue-600/40 text-blue-200' : 'bg-gray-100 text-[#4d4d4d]'
        }`}>
          {dimensionEstimate.estimatedWallWidthFormatted} (Edge-to-Edge)
        </span>
      </button>

      {/* Full Dimension Markers Overlay */}
      {isVisible && (
        <div className="absolute inset-0 pointer-events-none z-25 overflow-hidden animate-in fade-in duration-200 select-none">
          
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
              <div className="absolute left-1/2 -translate-x-1/2 -top-6 flex flex-col items-center z-20">
                <div className="bg-[#171717]/95 border border-blue-400/80 shadow-2xl px-3 sm:px-4 py-1 sm:py-1.5 rounded-full flex items-center gap-2 backdrop-blur-md">
                  <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
                  <span className="text-[10px] sm:text-[12px] font-mono font-bold tracking-tight text-white whitespace-nowrap">
                    WALL WIDTH (EDGE TO EDGE): {dimensionEstimate.estimatedWallWidthFormatted} ({Math.round(dimensionEstimate.estimatedWallWidthInches)}″)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ============================================================== */}
          {/* 2. FURNITURE DIMENSION LINE (DIRECTLY ON THE SOFA BODY)        */}
          {/* ============================================================== */}
          <div
            className="absolute transition-all duration-300"
            style={{
              top: `${sofaVerticalPct}%`,
              left: `${furnLeftPct}%`,
              width: `${furnWidthPctOfContainer}%`
            }}
          >
            {/* Horizontal Line with Arrowheads and End Caps */}
            <div className="relative w-full flex items-center">
              {/* Left End-Cap Tick (Sofa Left End) */}
              <div className="absolute -left-1 -top-4 flex flex-col items-center z-10">
                <div className={`w-[3px] h-10 ${isBed ? 'bg-[#8b5cf6] shadow-[0_0_10px_rgba(139,92,246,0.9)]' : 'bg-[#f59e0b] shadow-[0_0_10px_rgba(245,158,11,0.9)]'}`} />
                <span className={`hidden sm:inline-block text-[8px] font-mono font-bold px-1.5 py-0.2 rounded mt-1 whitespace-nowrap bg-black/85 border shadow-sm ${isBed ? 'text-purple-300 border-purple-500/40' : 'text-amber-300 border-amber-500/40'}`}>
                  |◀ Left End
                </span>
              </div>
              {/* Left Arrowhead */}
              <div className={`absolute left-0 w-0 h-0 border-y-[6px] border-y-transparent ${isBed ? 'border-r-[10px] border-r-[#a78bfa]' : 'border-r-[10px] border-r-[#fbbf24]'}`} />

              {/* Dashed Connecting Line directly across sofa */}
              <div className={`w-full h-[2.5px] border-t-2 border-dashed ${isBed ? 'border-[#a78bfa] shadow-[0_0_8px_rgba(139,92,246,0.8)]' : 'border-[#fbbf24] shadow-[0_0_8px_rgba(245,158,11,0.8)]'}`} />

              {/* Right Arrowhead */}
              <div className={`absolute right-0 w-0 h-0 border-y-[6px] border-y-transparent ${isBed ? 'border-l-[10px] border-l-[#a78bfa]' : 'border-l-[10px] border-l-[#fbbf24]'}`} />
              {/* Right End-Cap Tick (Sofa Right End) */}
              <div className="absolute -right-1 -top-4 flex flex-col items-center z-10">
                <div className={`w-[3px] h-10 ${isBed ? 'bg-[#8b5cf6] shadow-[0_0_10px_rgba(139,92,246,0.9)]' : 'bg-[#f59e0b] shadow-[0_0_10px_rgba(245,158,11,0.9)]'}`} />
                <span className={`hidden sm:inline-block text-[8px] font-mono font-bold px-1.5 py-0.2 rounded mt-1 whitespace-nowrap bg-black/85 border shadow-sm ${isBed ? 'text-purple-300 border-purple-500/40' : 'text-amber-300 border-amber-500/40'}`}>
                  Right End ▶|
                </span>
              </div>

              {/* Center Floating Badge directly on the sofa */}
              <div className="absolute left-1/2 -translate-x-1/2 -top-7 flex flex-col items-center z-20">
                <div className={`border shadow-2xl px-3 sm:px-4 py-1 sm:py-1.5 rounded-full flex items-center gap-2 backdrop-blur-md ${
                  isBed
                    ? 'bg-[#171717]/95 border-purple-400/80 shadow-purple-950/40 text-purple-200'
                    : 'bg-[#171717]/95 border-amber-400/80 shadow-amber-950/40 text-amber-300'
                }`}>
                  <span className={`w-2 h-2 rounded-full animate-ping ${isBed ? 'bg-purple-400' : 'bg-amber-400'}`} />
                  <span className="text-[10px] sm:text-[12px] font-mono font-bold tracking-tight text-white whitespace-nowrap">
                    {isBed ? 'EXACT BED WIDTH:' : 'EXACT SOFA LENGTH:'} {parsedFurn.lengthFormatted || parsedFurn.formatted}
                  </span>
                  {parsedFurn.fullSpecs && (
                    <span className="hidden sm:inline-block text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-white/90 border border-white/15">
                      {parsedFurn.fullSpecs}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ============================================================== */}
          {/* 3. SIDE CLEARANCE PILL BADGES (LEFT & RIGHT OF SOFA)           */}
          {/* ============================================================== */}
          {fit.totalClearanceInches > 12 && (
            <>
              {/* Left Clearance */}
              {fit.leftClearanceInches > 6 && (
                <div
                  className="hidden sm:flex absolute items-center gap-1 px-2.5 py-1 rounded-full bg-black/85 border border-white/20 text-white text-[10px] font-mono backdrop-blur-md shadow-lg"
                  style={{
                    top: `${sofaVerticalPct}%`,
                    left: `${Math.max(1, furnLeftPct / 2 - 3)}%`,
                    transform: 'translateY(-50%)'
                  }}
                >
                  <span className="text-emerald-400">◀</span>
                  <span>{fit.leftClearanceFormatted}</span>
                  <span className="text-emerald-400">▶</span>
                </div>
              )}

              {/* Right Clearance */}
              {fit.rightClearanceInches > 6 && (
                <div
                  className="hidden sm:flex absolute items-center gap-1 px-2.5 py-1 rounded-full bg-black/85 border border-white/20 text-white text-[10px] font-mono backdrop-blur-md shadow-lg"
                  style={{
                    top: `${sofaVerticalPct}%`,
                    left: `${Math.min(92, (furnLeftPct + furnWidthPctOfContainer + 100) / 2 - 4)}%`,
                    transform: 'translateY(-50%)'
                  }}
                >
                  <span className="text-emerald-400">◀</span>
                  <span>{fit.rightClearanceFormatted}</span>
                  <span className="text-emerald-400">▶</span>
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
            <span className="text-white/40">•</span>
            <span className="text-blue-300">Edge-to-Edge Wall</span>
          </div>

        </div>
      )}
    </>
  );
};
