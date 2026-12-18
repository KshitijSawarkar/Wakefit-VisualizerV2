'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { SlidersHorizontal } from 'lucide-react';

export interface BeforeAfterSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
  children?: React.ReactNode;
  sliderPosition?: number;
  onSliderPositionChange?: (pos: number) => void;
  accentColor?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeImage,
  afterImage,
  beforeLabel = 'Original Room',
  afterLabel = 'AI Staged Room',
  children,
  sliderPosition: controlledPosition,
  onSliderPositionChange,
  accentColor = '#ea580c'
}) => {
  // sliderPosition represents percentage of staged reveal (0 = 100% Original, 100 = 100% Staged)
  const [internalPosition, setInternalPosition] = useState(100);
  const sliderPosition = typeof controlledPosition === 'number' ? controlledPosition : internalPosition;

  const setPosition = useCallback((newPos: number | ((prev: number) => number)) => {
    const computed = typeof newPos === 'function' ? newPos(sliderPosition) : newPos;
    const clamped = Math.max(0, Math.min(100, Math.round(computed)));
    setInternalPosition(clamped);
    onSliderPositionChange?.(clamped);
  }, [sliderPosition, onSliderPositionChange]);

  // Dragging state for the horizontal slider ONLY
  const [isScrubbing, setIsScrubbing] = useState(false);
  const scrubberTrackRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Helper to calculate percentage from clientX relative to scrubber track
  const handleScrubMove = useCallback((clientX: number) => {
    if (!scrubberTrackRef.current) return;
    const rect = scrubberTrackRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setPosition(pct);
  }, [setPosition]);

  const handleScrubStart = useCallback((clientX: number) => {
    setIsScrubbing(true);
    handleScrubMove(clientX);
  }, [handleScrubMove]);

  // Global mouse & touch listeners for dragging the horizontal slider
  useEffect(() => {
    if (!isScrubbing) return;

    const onMouseMove = (e: MouseEvent) => {
      handleScrubMove(e.clientX);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        handleScrubMove(e.touches[0].clientX);
      }
    };

    const onEnd = () => {
      setIsScrubbing(false);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
  }, [isScrubbing, handleScrubMove]);

  // Keyboard accessibility on the slider
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPosition((prev) => Math.max(0, prev - 5));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPosition((prev) => Math.min(100, prev + 5));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setPosition(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setPosition(100);
    }
  };

  return (
    <div
      className="space-y-2 select-none"
      onKeyDown={handleKeyDown}
      role="region"
      aria-label="Room Comparison Viewer"
    >
      {/* 1. GENERATED COMPARISON IMAGE VIEWPORT (Auto-sized to exact image aspect ratio & capped to viewport height) */}
      <div className="w-full flex justify-center bg-[#f5f5f7] rounded-2xl border border-[#ebebeb] p-1 sm:p-1.5">
        <div
          ref={containerRef}
          className="relative inline-block max-w-full rounded-xl overflow-hidden shadow-md border border-[#ebebeb] bg-neutral-900 cursor-default select-none pointer-events-auto"
        >
          {/* Invisible sizing spacer ensures container matches the exact generated image aspect ratio & never exceeds viewport height */}
          <img
            src={afterImage || beforeImage}
            alt=""
            aria-hidden="true"
            className="block max-h-[54vh] sm:max-h-[58vh] lg:max-h-[62vh] w-auto max-w-full h-auto opacity-0 pointer-events-none select-none"
            draggable={false}
          />

          {/* Layer 1: Base Image (Original Room - full width background) */}
          <img
            src={beforeImage}
            alt={beforeLabel}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            draggable={false}
          />

          {/* Layer 2: Top Image (AI Staged Room - clipped cleanly at sliderPosition% with zero distortion) */}
          <img
            src={afterImage}
            alt={afterLabel}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
            style={{
              clipPath: `inset(0 ${Math.max(0, 100 - sliderPosition)}% 0 0)`
            }}
            draggable={false}
          />

        {/* Vertical Divider Hairline on the Image (Follows sliderPosition% smoothly) */}
        {sliderPosition > 0 && sliderPosition < 100 && (
          <div
            className="absolute top-0 bottom-0 z-30 pointer-events-none"
            style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
          >
            {/* Luminous vertical split hairline */}
            <div className="w-[2px] h-full bg-white shadow-[0_0_12px_rgba(0,0,0,0.8),0_0_4px_rgba(255,255,255,1)]" />

            {/* Subtle top indicator pip */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white text-[#171717] shadow-md flex items-center justify-center border border-black/20 text-[8px] font-bold">
              ⋮
            </div>
            {/* Subtle bottom indicator pip */}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white text-[#171717] shadow-md flex items-center justify-center border border-black/20 text-[8px] font-bold">
              ⋮
            </div>
          </div>
        )}

        {/* Floating Labels on Image */}
        <div className="absolute top-3.5 left-3.5 z-20 pointer-events-none">
          <span className="bg-[#171717]/85 backdrop-blur-md text-white text-[11px] sm:text-xs px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border border-white/15 font-semibold shadow-sm flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>{afterLabel}</span>
          </span>
        </div>

        <div className="absolute top-3.5 right-3.5 z-20 pointer-events-none">
          <span className="bg-black/75 backdrop-blur-md text-white text-[11px] sm:text-xs px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border border-white/10 font-semibold shadow-sm flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span>{beforeLabel}</span>
          </span>
        </div>

        {/* Injected Overlay Elements (e.g. Architectural Dimension Markers) */}
        {children}
        </div>
      </div>

      {/* 2. COMPACT SINGLE-ROW HORIZONTAL COMPARISON SCRUBBER BAR */}
      <div className="bg-white border border-[#ebebeb] rounded-xl px-3 py-2 shadow-2xs flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
        {/* Left: Status Badge */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-6 h-6 rounded-md bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center text-[#171717]">
            <SlidersHorizontal className="w-3 h-3" />
          </div>
          <span className="font-mono text-[11px] font-semibold text-[#171717] bg-[#fafafa] border border-[#ebebeb] px-2 py-0.5 rounded-md whitespace-nowrap">
            {sliderPosition === 0
              ? 'Original (0%)'
              : sliderPosition === 100
                ? 'AI Staged (100%)'
                : sliderPosition === 50
                  ? '50 / 50 Split'
                  : `${sliderPosition}% Staged`}
          </span>
        </div>

        {/* Center: Interactive Slider Track */}
        <div className="order-3 md:order-2 w-full md:flex-1 flex items-center gap-2 min-w-[160px]">
          <button
            type="button"
            onClick={() => setPosition(0)}
            className="text-[10px] font-medium text-[#8f8f8f] hover:text-[#171717] shrink-0 cursor-pointer hidden sm:inline"
          >
            Original
          </button>
          <div
            ref={scrubberTrackRef}
            role="slider"
            aria-label="Horizontal comparison slider. Move slider to compare original room with AI staged room."
            aria-valuenow={Math.round(sliderPosition)}
            aria-valuemin={0}
            aria-valuemax={100}
            tabIndex={0}
            onMouseDown={(e) => handleScrubStart(e.clientX)}
            onTouchStart={(e) => {
              if (e.touches.length > 0) {
                handleScrubStart(e.touches[0].clientX);
              }
            }}
            className="relative flex-1 h-7 flex items-center cursor-ew-resize touch-none select-none group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#433487] rounded-full"
          >
            <div className="w-full h-2.5 bg-[#f2f2f2] rounded-full overflow-hidden border border-[#ebebeb] shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D24B39] via-[#9658C1] to-[#433487] transition-none"
                style={{ width: `${sliderPosition}%` }}
              />
            </div>
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-none transition-transform duration-75 group-hover:scale-110 group-active:scale-125"
              style={{ left: `${sliderPosition}%` }}
            >
              <div className="w-5 h-5 rounded-full bg-white border-2 border-[#433487] shadow-md flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-[#433487]" />
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPosition(100)}
            className="text-[10px] font-medium text-[#8f8f8f] hover:text-[#171717] shrink-0 cursor-pointer hidden sm:inline"
          >
            Staged
          </button>
        </div>

        {/* Right: Quick Jump Buttons */}
        <div className="order-2 md:order-3 flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setPosition(0)}
            className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
              sliderPosition === 0
                ? 'bg-[#433487] text-white shadow-2xs'
                : 'bg-[#fafafa] text-[#4d4d4d] hover:text-[#171717] border border-[#ebebeb]'
            }`}
          >
            Original
          </button>
          <button
            type="button"
            onClick={() => setPosition(50)}
            className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
              sliderPosition === 50
                ? 'bg-[#433487] text-white shadow-2xs'
                : 'bg-[#fafafa] text-[#4d4d4d] hover:text-[#171717] border border-[#ebebeb]'
            }`}
          >
            50 / 50
          </button>
          <button
            type="button"
            onClick={() => setPosition(100)}
            className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
              sliderPosition === 100
                ? 'bg-[#433487] text-white shadow-2xs'
                : 'bg-[#fafafa] text-[#4d4d4d] hover:text-[#171717] border border-[#ebebeb]'
            }`}
          >
            Staged
          </button>
        </div>
      </div>
    </div>
  );
};
