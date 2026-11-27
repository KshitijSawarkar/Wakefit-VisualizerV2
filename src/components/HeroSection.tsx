'use client';

import React from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { ArrowDown, Armchair, Bed, Moon, Sun, CheckCircle } from 'lucide-react';

interface HeroSectionProps {
  onStartClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onStartClick }) => {
  const { mode, setMode, isAuthenticated, setAuthModalOpen } = useVisualizerStore();

  const isBed = mode === 'bed';

  const handleLaunchMode = (targetMode: 'sofa' | 'bed') => {
    setMode(targetMode);
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    onStartClick();
  };

  return (
    <section className="relative pt-6 sm:pt-14 pb-6 sm:pb-14 px-3 sm:px-6 lg:px-8 overflow-hidden text-center transition-colors">
      {/* Dynamic Theme Mesh Gradient Background */}
      {isBed ? (
        <div className="mesh-gradient-bed" />
      ) : (
        <div className="mesh-gradient-sofa" />
      )}

      <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center">
        {/* Eyebrow badge */}
        <div
          className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-[64px] border shadow-xs mb-3.5 sm:mb-5 transition-all ${
            isBed
              ? 'bg-white/90 border-indigo-200 text-indigo-950'
              : 'bg-white/90 border-amber-200 text-amber-950'
          }`}
        >
          {isBed ? (
            <Moon className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-indigo-600" />
          ) : (
            <Sun className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-600" />
          )}
          <span className="font-mono-eyebrow text-[10px] sm:text-[11px] font-bold tracking-wider uppercase">
            {isBed ? 'AI Bedroom Visualizer' : 'AI Living Room Visualizer'}
          </span>
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isBed ? 'bg-indigo-500 animate-pulse' : 'bg-amber-500 animate-pulse'
            }`}
          />
        </div>

        {/* Display headline tailored to active theme */}
        <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-[#171717] tracking-tight mb-2.5 sm:mb-4 max-w-2xl transition-all leading-tight">
          {isBed ? (
            <>
              Preview designer beds in your{' '}
              <span className="underline decoration-indigo-300 underline-offset-4">
                bedroom space.
              </span>
            </>
          ) : (
            <>
              Preview Wakefit sofas in your{' '}
              <span className="underline decoration-amber-300 underline-offset-4">
                living room.
              </span>
            </>
          )}
        </h1>

        {/* Lead subhead tailored to active theme */}
        <p className="text-xs sm:text-base text-[#4d4d4d] max-w-xl leading-relaxed mb-4 sm:mb-7 px-2">
          {isBed
            ? 'Photograph your bedroom, select any Wakefit bed, and preview true proportions with realistic lighting.'
            : 'Photograph your living room, select any Wakefit sofa, and preview true dimensions, fabrics, and natural daylight.'}
        </p>

        {/* Dual Mode Switcher & Launch Pills */}
        <div
          role="tablist"
          aria-label="Visualizer Category Selection"
          className="flex flex-row items-center justify-center gap-2 sm:gap-3 w-full max-w-sm sm:max-w-none px-2"
        >
          {/* Sofa Theme Pill */}
          <button
            type="button"
            role="tab"
            aria-selected={!isBed}
            aria-label="Launch Sofa Visualizer"
            onClick={() => handleLaunchMode('sofa')}
            className={`flex-1 sm:flex-initial sm:w-auto justify-center min-h-[42px] sm:min-h-[44px] cursor-pointer transition-all flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 text-xs sm:text-sm font-semibold rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#ea580c] active:scale-[0.98] touch-manipulation ${
              !isBed
                ? 'btn-pill-primary ring-2 ring-offset-2 ring-amber-500 shadow-md font-semibold'
                : 'btn-pill-secondary hover:border-amber-400'
            }`}
          >
            <Armchair className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${!isBed ? 'text-amber-300' : 'text-[#8f8f8f]'}`} aria-hidden="true" />
            <span>Sofa Studio</span>
          </button>
          
          {/* Bed Theme Pill */}
          <button
            type="button"
            role="tab"
            aria-selected={isBed}
            aria-label="Launch Bed Visualizer"
            onClick={() => handleLaunchMode('bed')}
            className={`flex-1 sm:flex-initial sm:w-auto justify-center min-h-[42px] sm:min-h-[44px] cursor-pointer transition-all flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 text-xs sm:text-sm font-semibold rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#502880] active:scale-[0.98] touch-manipulation ${
              isBed
                ? 'btn-pill-primary bg-[#1e1b4b] hover:bg-[#17143a] ring-2 ring-offset-2 ring-indigo-500 shadow-md font-semibold'
                : 'btn-pill-secondary hover:border-indigo-400'
            }`}
          >
            <Bed className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isBed ? 'text-indigo-300' : 'text-[#8f8f8f]'}`} aria-hidden="true" />
            <span>Bed Studio</span>
          </button>
        </div>

        {/* Theme Specification Tags */}
        <div className="mt-4 sm:mt-6 flex flex-wrap items-center justify-center gap-1.5 sm:gap-4 text-[10px] sm:text-[11px] text-[#737373]">
          <span className="flex items-center gap-1 bg-white/80 border border-[#ebebeb] px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full shadow-2xs">
            <CheckCircle className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${isBed ? 'text-indigo-600' : 'text-amber-600'}`} />
            True Dimensions
          </span>
          <span className="flex items-center gap-1 bg-white/80 border border-[#ebebeb] px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full shadow-2xs">
            <CheckCircle className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${isBed ? 'text-indigo-600' : 'text-amber-600'}`} />
            Realistic Lighting
          </span>
          <span className="flex items-center gap-1 bg-white/80 border border-[#ebebeb] px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full shadow-2xs">
            <CheckCircle className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${isBed ? 'text-indigo-600' : 'text-amber-600'}`} />
            Wakefit Catalog
          </span>
        </div>
      </div>
    </section>
  );
};
