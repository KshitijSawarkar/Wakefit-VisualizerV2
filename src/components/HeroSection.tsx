'use client';

import React from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import {
  Armchair,
  Bed,
  ExternalLink,
  Truck,
  ShieldCheck,
  CreditCard,
  Ruler,
  ChevronRight
} from 'lucide-react';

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
    <section className="relative pt-5 sm:pt-7 md:pt-9 pb-5 sm:pb-7 md:pb-8 px-3 sm:px-6 lg:px-8 overflow-hidden text-center transition-colors bg-[#fffaf8] border-b border-[#ebebeb]">
      {/* Wakefit Dusk & Dawn Mesh Backdrop */}
      {isBed ? (
        <div className="mesh-gradient-bed" />
      ) : (
        <div className="mesh-gradient-sofa" />
      )}

      <div className="relative z-10 max-w-5xl mx-auto flex flex-col items-center">
        {/* Wakefit.co Breadcrumb Extension Pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 border border-[#e7e2f4] shadow-2xs mb-3 text-[11px] text-[#4d4d4d]">
          <a
            href="https://www.wakefit.co/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#433487] hover:underline lowercase"
          >
            wakefit.co
          </a>
          <ChevronRight className="w-3 h-3 text-[#a1a1a1]" />
          <span className="text-[#8f8f8f] hidden xs:inline">Infinity Home</span>
          <ChevronRight className="w-3 h-3 text-[#a1a1a1] hidden xs:inline" />
          <span className={`font-semibold ${isBed ? 'text-[#433487]' : 'text-[#D24B39]'}`}>
            {isBed ? 'Bedroom Visualizer' : 'Living Room Visualizer'}
          </span>
        </div>

        {/* Display Headline conforming to DESIGN.md tightly-tracked Geist 600 */}
        <h1 className="text-2xl sm:text-4xl md:text-[44px] font-semibold text-[#171717] tracking-[-0.04em] leading-[1.08] mb-2.5 sm:mb-3.5 max-w-3xl">
          {isBed ? (
            <>
              See Wakefit beds in your{' '}
              <span className="text-[#433487] underline decoration-[#F39293] underline-offset-4">
                own bedroom
              </span>{' '}
              before you buy.
            </>
          ) : (
            <>
              See Wakefit sofas in your{' '}
              <span className="text-[#433487] underline decoration-[#F39293] underline-offset-4">
                own living room
              </span>{' '}
              before you buy.
            </>
          )}
        </h1>

        {/* Concise Value Copy */}
        <p className="text-xs sm:text-sm md:text-base text-[#4d4d4d] max-w-2xl leading-relaxed mb-4 sm:mb-6 px-2">
          {isBed
            ? 'Snap your bedroom, compare Wakefit solid wood & upholstered storage beds with live pricing, and check exact wall clearance in seconds.'
            : 'Snap your living room, compare Wakefit sofas, sectionals & fabrics with live pricing, and check true-to-scale wall fit in seconds.'}
        </p>

        {/* Primary Marketing Pills (rounded.pill 100px per DESIGN.md) */}
        <div
          role="tablist"
          aria-label="Visualizer Category Selection"
          className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 w-full max-w-xl px-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isBed}
            aria-label="Launch Sofa Visualizer"
            onClick={() => handleLaunchMode('sofa')}
            className={`min-h-[42px] sm:min-h-[44px] cursor-pointer transition-all flex items-center justify-center gap-2 px-5 sm:px-6 text-xs sm:text-sm font-semibold rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#433487] active:scale-[0.98] touch-manipulation ${
              !isBed
                ? 'bg-[#433487] hover:bg-[#332163] text-white shadow-md ring-2 ring-offset-2 ring-[#F39293]'
                : 'bg-white hover:bg-[#FFF1E5] text-[#171717] border border-[#ebebeb] hover:border-[#433487]'
            }`}
          >
            <Armchair className={`w-4 h-4 ${!isBed ? 'text-[#F39293]' : 'text-[#D24B39]'}`} aria-hidden="true" />
            <span>Visualize Sofas</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={isBed}
            aria-label="Launch Bed Visualizer"
            onClick={() => handleLaunchMode('bed')}
            className={`min-h-[42px] sm:min-h-[44px] cursor-pointer transition-all flex items-center justify-center gap-2 px-5 sm:px-6 text-xs sm:text-sm font-semibold rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#433487] active:scale-[0.98] touch-manipulation ${
              isBed
                ? 'bg-[#433487] hover:bg-[#332163] text-white shadow-md ring-2 ring-offset-2 ring-[#d8ccf1]'
                : 'bg-white hover:bg-[#f5f2ff] text-[#171717] border border-[#ebebeb] hover:border-[#433487]'
            }`}
          >
            <Bed className={`w-4 h-4 ${isBed ? 'text-[#F39293]' : 'text-[#433487]'}`} aria-hidden="true" />
            <span>Visualize Beds</span>
          </button>

          <a
            href={isBed ? 'https://www.wakefit.co/wooden-beds' : 'https://www.wakefit.co/sofa-set'}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex min-h-[44px] items-center justify-center gap-1.5 px-5 rounded-full bg-white hover:bg-[#f5f2ff] text-[#433487] border border-[#e7e2f4] hover:border-[#433487] text-xs sm:text-sm font-semibold transition-all"
          >
            <span>Explore wakefit.co</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#926BA3]" />
          </a>
        </div>

        {/* Wakefit Shopping Promise Strip */}
        <div className="mt-5 sm:mt-7 grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 w-full max-w-4xl text-left">
          <div className="bg-white/95 border border-[#ebebeb] rounded-xl px-3 py-2.5 flex items-center gap-2.5 shadow-2xs">
            <div className="w-7 h-7 rounded-lg bg-[#f5f2ff] text-[#433487] flex items-center justify-center shrink-0">
              <Truck className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#171717] truncate">Free Delivery</p>
              <p className="text-[10px] text-[#8f8f8f] truncate">&amp; Doorstep Assembly</p>
            </div>
          </div>

          <div className="bg-white/95 border border-[#ebebeb] rounded-xl px-3 py-2.5 flex items-center gap-2.5 shadow-2xs">
            <div className="w-7 h-7 rounded-lg bg-[#FFF1E5] text-[#D24B39] flex items-center justify-center shrink-0">
              <CreditCard className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#171717] truncate">No-Cost EMI</p>
              <p className="text-[10px] text-[#8f8f8f] truncate">Instant Bank Offers</p>
            </div>
          </div>

          <div className="bg-white/95 border border-[#ebebeb] rounded-xl px-3 py-2.5 flex items-center gap-2.5 shadow-2xs">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#171717] truncate">3-Yr Warranty</p>
              <p className="text-[10px] text-[#8f8f8f] truncate">Direct from Factory</p>
            </div>
          </div>

          <div className="bg-white/95 border border-[#ebebeb] rounded-xl px-3 py-2.5 flex items-center gap-2.5 shadow-2xs">
            <div className="w-7 h-7 rounded-lg bg-[#f5f2ff] text-[#5A31DD] flex items-center justify-center shrink-0">
              <Ruler className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#171717] truncate">1:1 True Scale</p>
              <p className="text-[10px] text-[#8f8f8f] truncate">Calibrated Wall Fit</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
