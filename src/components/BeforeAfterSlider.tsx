'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Sparkles, Image as ImageIcon, SlidersHorizontal } from 'lucide-react';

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
  const [containerWidth, setContainerWidth] = useState<number>(0);

  // ResizeObserver for flawless image width matching
  useEffect(() => {
    if (!containerRef.current) return;

    const updateDimensions = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth);
      }
    };

    updateDimensions();

    const resizeObserver = new ResizeObserver(() => {
      updateDimensions();
    });
    resizeObserver.observe(containerRef.current);

    window.addEventListener('resize', updateDimensions);
    window.addEventListener('orientationchange', updateDimensions);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateDimensions);
      window.removeEventListener('orientationchange', updateDimensions);
    };
  }, []);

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
      className="space-y-3 select-none"
      onKeyDown={handleKeyDown}
      role="region"
      aria-label="Room Comparison Viewer"
    >
      {/* 1. GENERATED COMPARISON IMAGE VIEWPORT (Pure Viewport - No dragging on photo) */}
      <div
        ref={containerRef}
        className="relative w-full aspect-4/3 sm:aspect-16/10 rounded-2xl overflow-hidden shadow-md border border-[#ebebeb] bg-neutral-900 cursor-default select-none pointer-events-auto"
      >
        {/* Layer 1: Base Image (Original Room - full width background) */}
        <img
          src={beforeImage}
          alt={beforeLabel}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          draggable={false}
        />

        {/* Layer 2: Top Image (AI Staged Room - revealed from left up to sliderPosition%) */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none transition-none"
          style={{ width: `${sliderPosition}%` }}
        >
          <img
            src={afterImage}
            alt={afterLabel}
            className="absolute inset-0 w-full h-full object-cover max-w-none pointer-events-none"
            style={{
              width: containerWidth ? `${containerWidth}px` : (containerRef.current ? `${containerRef.current.offsetWidth}px` : '100%'),
              height: '100%'
            }}
            draggable={false}
          />
        </div>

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

      {/* 2. DEDICATED HORIZONTAL SLIDER DIRECTLY BELOW GENERATED IMAGE (Sole control for moving slider) */}
      <div className="bg-white border border-[#ebebeb] rounded-xl p-3.5 sm:p-4 shadow-xs space-y-3">
        {/* Top Header: Comparison Status & Quick Jump Presets */}
        <div className="flex items-center justify-between text-xs gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center text-[#171717] shadow-2xs">
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </div>

            {/* Position Status Badge */}
            <span className="font-mono text-[11px] font-semibold text-[#171717] bg-[#fafafa] border border-[#ebebeb] px-2.5 py-1 rounded-md">
              {sliderPosition === 0
                ? '100% Original Room'
                : sliderPosition === 100
                  ? '100% AI Staged Room'
                  : sliderPosition === 50
                    ? '50 / 50 Comparison'
                    : `${sliderPosition}% Staged / ${100 - sliderPosition}% Original`}
            </span>
          </div>

          {/* Quick Jump Buttons */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => setPosition(0)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                sliderPosition === 0
                  ? 'bg-[#171717] text-white shadow-2xs'
                  : 'bg-[#fafafa] text-[#4d4d4d] hover:text-[#171717] border border-[#ebebeb]'
              }`}
            >
              Original
            </button>
            <button
              type="button"
              onClick={() => setPosition(50)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                sliderPosition === 50
                  ? 'bg-[#171717] text-white shadow-2xs'
                  : 'bg-[#fafafa] text-[#4d4d4d] hover:text-[#171717] border border-[#ebebeb]'
              }`}
            >
              50 / 50
            </button>
            <button
              type="button"
              onClick={() => setPosition(100)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                sliderPosition === 100
                  ? 'bg-[#171717] text-white shadow-2xs'
                  : 'bg-[#fafafa] text-[#4d4d4d] hover:text-[#171717] border border-[#ebebeb]'
              }`}
            >
              Staged
            </button>
          </div>
        </div>

        {/* The Full-Width Horizontal Scrubber Slider (The ONLY way to move the slider) */}
        <div className="relative pt-1 pb-1">
          {/* Track Labels */}
          <div className="flex items-center justify-between text-[11px] text-[#8f8f8f] mb-1.5 font-medium">
            <button
              type="button"
              onClick={() => setPosition(0)}
              className="flex items-center gap-1 hover:text-[#171717] transition-colors cursor-pointer"
            >
              <ImageIcon className="w-3 h-3 text-amber-500" />
              <span>Original Room (0%)</span>
            </button>
            <button
              type="button"
              onClick={() => setPosition(100)}
              className="flex items-center gap-1 hover:text-[#171717] transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-emerald-500" />
              <span>AI Staged Room (100%)</span>
            </button>
          </div>

          {/* Interactive Slider Track (Click or drag anywhere to slide) */}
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
            className="relative h-9 flex items-center cursor-ew-resize touch-none select-none group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] rounded-full"
          >
            {/* Background Rail */}
            <div className="w-full h-3 bg-[#f2f2f2] rounded-full overflow-hidden border border-[#ebebeb] shadow-inner">
              {/* Active Progress Gradient Rail (Moves in sync with sliderPosition%) */}
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-500 transition-none"
                style={{ width: `${sliderPosition}%` }}
              />
            </div>

            {/* Slider Playhead / Scrubber Thumb Knob (Positioned at exact sliderPosition%) */}
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-none transition-transform duration-75 group-hover:scale-110 group-active:scale-125"
              style={{ left: `${sliderPosition}%` }}
            >
              <div className="w-6 h-6 rounded-full bg-white border-2 border-[#171717] shadow-lg flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-[#171717]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
