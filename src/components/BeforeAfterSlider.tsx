'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { ChevronsLeftRight, Split, Eye } from 'lucide-react';

interface BeforeAfterSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeImage,
  afterImage,
  beforeLabel = 'Original Room',
  afterLabel = 'AI Visualized Room'
}) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  }, []);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!isDragging) return;
    handleMove(e.touches[0].clientX);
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
      window.addEventListener('touchmove', handleTouchMove);
      window.addEventListener('touchend', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp, handleTouchMove]);

  // Keyboard accessibility
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      setSliderPosition((prev) => Math.max(0, prev - 5));
    } else if (e.key === 'ArrowRight') {
      setSliderPosition((prev) => Math.min(100, prev + 5));
    }
  };

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onMouseDown={() => setIsDragging(true)}
        onTouchStart={() => setIsDragging(true)}
        className="relative w-full aspect-16/10 rounded-xl overflow-hidden select-none cursor-ew-resize border border-[#ebebeb] shadow-md bg-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#171717]"
      >
        {/* After Image (Background layer - 100% width) */}
        <img
          src={afterImage}
          alt={afterLabel}
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
        />

        {/* Before Image (Foreground layer clipped by slider position) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ width: `${sliderPosition}%` }}
        >
          <img
            src={beforeImage}
            alt={beforeLabel}
            className="absolute inset-0 w-full h-full object-cover max-w-none"
            style={{
              width: containerRef.current ? `${containerRef.current.offsetWidth}px` : '100%',
              height: '100%'
            }}
            draggable={false}
          />
        </div>

        {/* Floating Labels */}
        <div className="absolute top-4 left-4 z-20 pointer-events-none">
          <span className="bg-black/80 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-[6px] border border-white/10 font-medium shadow-sm">
            {beforeLabel}
          </span>
        </div>

        <div className="absolute top-4 right-4 z-20 pointer-events-none">
          <span className="bg-[#171717]/90 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-[6px] border border-white/10 font-medium flex items-center gap-1.5 shadow-sm">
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

          {/* Center Circular Grab Knob */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white text-[#171717] shadow-2xl flex items-center justify-center border border-neutral-300">
            <ChevronsLeftRight className="w-4 h-4 text-[#171717]" />
          </div>
        </div>
      </div>

      {/* Snap quick-controls & indicator bar */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5 text-xs text-[#8f8f8f]">
          <Split className="w-3.5 h-3.5" />
          <span>Divider: {Math.round(sliderPosition)}%</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSliderPosition(0)}
            className="btn-square-sm text-[11px] py-1 px-2 text-[#4d4d4d]"
          >
            Show After
          </button>
          <button
            onClick={() => setSliderPosition(50)}
            className="btn-square-sm text-[11px] py-1 px-2 text-[#171717] font-semibold"
          >
            50/50 Split
          </button>
          <button
            onClick={() => setSliderPosition(100)}
            className="btn-square-sm text-[11px] py-1 px-2 text-[#4d4d4d]"
          >
            Show Before
          </button>
        </div>
      </div>
    </div>
  );
};

