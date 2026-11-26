'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { ChevronsLeftRight, Split } from 'lucide-react';

interface BeforeAfterSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
  children?: React.ReactNode;
  sliderPosition?: number;
  onSliderPositionChange?: (pos: number) => void;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeImage,
  afterImage,
  beforeLabel = 'Original Room',
  afterLabel = 'AI Visualized Room',
  children,
  sliderPosition: controlledPosition,
  onSliderPositionChange
}) => {
  const [internalPosition, setInternalPosition] = useState(50);
  const sliderPosition = typeof controlledPosition === 'number' ? controlledPosition : internalPosition;

  const setPosition = useCallback((newPos: number | ((prev: number) => number)) => {
    const computed = typeof newPos === 'function' ? newPos(sliderPosition) : newPos;
    const clamped = Math.max(0, Math.min(100, computed));
    setInternalPosition(clamped);
    onSliderPositionChange?.(clamped);
  }, [sliderPosition, onSliderPositionChange]);
  const [isDragging, setIsDragging] = useState(false);
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Tablet & responsive resize observer for flawless image alignment across orientations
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

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setPosition(percentage);
  }, [setPosition]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!isDragging) return;
    if (e.touches.length > 0) {
      handleMove(e.touches[0].clientX);
    }
  }, [isDragging, handleMove]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging) return;
    handleMove(e.clientX);
  }, [isDragging, handleMove]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleMouseUp);
      window.addEventListener('touchcancel', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
      window.removeEventListener('touchcancel', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp, handleTouchMove]);

  // Keyboard accessibility
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      setPosition((prev) => Math.max(0, prev - 5));
    } else if (e.key === 'ArrowRight') {
      setPosition((prev) => Math.min(100, prev + 5));
    }
  };

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        role="slider"
        aria-label="Before and after comparison slider. Use left and right arrow keys to adjust divider."
        aria-valuenow={Math.round(sliderPosition)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${Math.round(sliderPosition)} percent before image`}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onMouseDown={(e) => {
          setIsDragging(true);
          handleMove(e.clientX);
        }}
        onTouchStart={(e) => {
          setIsDragging(true);
          if (e.touches.length > 0) {
            handleMove(e.touches[0].clientX);
          }
        }}
        className="relative w-full aspect-4/3 sm:aspect-16/10 rounded-xl overflow-hidden select-none cursor-ew-resize border border-[#ebebeb] shadow-md bg-neutral-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] focus-visible:ring-offset-2 touch-none"
      >
        {/* After Image (Background layer - 100% width) */}
        <img
          src={afterImage}
          alt={afterLabel}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          draggable={false}
        />

        {/* Before Image (Foreground layer clipped by slider position) */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ width: `${sliderPosition}%` }}
        >
          <img
            src={beforeImage}
            alt={beforeLabel}
            className="absolute inset-0 w-full h-full object-cover max-w-none pointer-events-none"
            style={{
              width: containerWidth ? `${containerWidth}px` : (containerRef.current ? `${containerRef.current.offsetWidth}px` : '100%'),
              height: '100%'
            }}
            draggable={false}
          />
        </div>

        {/* Floating Labels */}
        <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 z-20 pointer-events-none">
          <span className="bg-black/80 backdrop-blur-md text-white text-[11px] sm:text-xs px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-[6px] border border-white/10 font-medium shadow-sm">
            {beforeLabel}
          </span>
        </div>

        <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 pointer-events-none">
          <span className="bg-[#171717]/90 backdrop-blur-md text-white text-[11px] sm:text-xs px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-[6px] border border-white/10 font-medium flex items-center gap-1.5 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {afterLabel}
          </span>
        </div>

        {/* Draggable Divider Line & Knob */}
        <div
          className="absolute top-0 bottom-0 z-30 pointer-events-none"
          style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
        >
          {/* Vertical line */}
          <div className="w-[2px] h-full bg-white shadow-[0_0_12px_rgba(0,0,0,0.6)]" />

          {/* Center Circular Grab Knob with enhanced touch target */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-white text-[#171717] shadow-2xl flex items-center justify-center border-2 border-white ring-2 ring-black/10 transition-transform active:scale-110">
            <ChevronsLeftRight className="w-4 h-4 text-[#171717]" />
          </div>
        </div>

        {/* Injected Overlay Elements (e.g. Architectural Dimension Markers) */}
        {children}
      </div>

      {/* Snap quick-controls & indicator bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-1.5 text-xs text-[#8f8f8f]">
          <Split className="w-3.5 h-3.5" />
          <span>Divider: {Math.round(sliderPosition)}%</span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setPosition(0)}
            className="btn-square-sm text-[11px] py-1.5 px-2.5 text-[#4d4d4d] touch-manipulation cursor-pointer"
          >
            Show After
          </button>
          <button
            type="button"
            onClick={() => setPosition(50)}
            className="btn-square-sm text-[11px] py-1.5 px-2.5 text-[#171717] font-semibold bg-white border-[#171717]/30 touch-manipulation cursor-pointer"
          >
            50/50 Split
          </button>
          <button
            type="button"
            onClick={() => setPosition(100)}
            className="btn-square-sm text-[11px] py-1.5 px-2.5 text-[#4d4d4d] touch-manipulation cursor-pointer"
          >
            Show Before
          </button>
        </div>
      </div>
    </div>
  );
};
