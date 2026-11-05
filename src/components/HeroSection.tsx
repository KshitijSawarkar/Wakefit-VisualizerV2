'use client';

import React from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { ArrowDown, Armchair, Bed, Moon, Sun, CheckCircle } from 'lucide-react';

interface HeroSectionProps {
  onStartClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onStartClick }) => {
  const { mode, setMode } = useVisualizerStore();

  const isBed = mode === 'bed';

  const handleLaunchMode = (targetMode: 'sofa' | 'bed') => {
    setMode(targetMode);
    onStartClick();
  };

  return (
    <section className="relative pt-10 sm:pt-14 pb-10 sm:pb-14 px-4 sm:px-6 lg:px-8 overflow-hidden text-center transition-colors">
      {/* Dynamic Theme Mesh Gradient Background */}
      {isBed ? (
        <div className="mesh-gradient-bed" />
      ) : (
        <div className="mesh-gradient-sofa" />
      )}

      <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center">
        {/* Eyebrow badge */}
        <div
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[64px] border shadow-xs mb-5 transition-all ${
            isBed
              ? 'bg-white/90 border-indigo-200 text-indigo-950'
              : 'bg-white/90 border-amber-200 text-amber-950'
          }`}
        >
          {isBed ? (
            <Moon className="w-3.5 h-3.5 text-indigo-600" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-amber-600" />
          )}
          <span className="font-mono-eyebrow text-[10px] font-bold tracking-wider">
            {isBed
              ? '🛏️ SLEEP SANCTUARY SPATIAL STUDIO • BED EDITION'
              : '🛋️ LIVING ROOM SPATIAL STUDIO • SOFA EDITION'}
          </span>
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isBed ? 'bg-indigo-500 animate-pulse' : 'bg-amber-500 animate-pulse'
            }`}
          />
        </div>

        {/* Display headline tailored to active theme */}
        <h1 className="font-display-xl text-[#171717] tracking-tight mb-4 max-w-2xl transition-all">
          {isBed ? (
            <>
              Preview designer beds & headboards in your{' '}
              <span className="underline decoration-indigo-300 underline-offset-4">
                bedroom sanctuary.
              </span>
            </>
          ) : (
            <>
              Preview luxury sofas & sectionals in your{' '}
              <span className="underline decoration-amber-300 underline-offset-4">
                exact living space.
              </span>
            </>
          )}
        </h1>

        {/* Lead subhead tailored to active theme */}
        <p className="text-base sm:text-lg text-[#4d4d4d] max-w-xl leading-relaxed mb-7">
          {isBed
            ? 'Photograph your master bedroom, customize hydraulic storage, platform wood frames, or plush bouclé headboards, and preview true bed scale with ambient nightstand shadows.'
            : 'Photograph your living room, customize Wakefit modular sectionals, 3-seaters, or recliners, and preview true fabric textures, proportions, and natural daylight illumination.'}
        </p>

        {/* Dual Mode Switcher & Launch Pills */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {/* Sofa Theme Pill */}
          <button
            onClick={() => handleLaunchMode('sofa')}
            className={`cursor-pointer transition-all ${
              !isBed
                ? 'btn-pill-primary ring-2 ring-offset-2 ring-amber-500 shadow-md font-semibold'
                : 'btn-pill-secondary hover:border-amber-400'
            }`}
          >
            <Armchair className={`w-4 h-4 ${!isBed ? 'text-amber-300' : 'text-[#8f8f8f]'}`} />
            <span>Sofa Visualizer</span>
            {!isBed ? (
              <span className="text-[10px] bg-amber-500/20 text-amber-200 px-1.5 py-0.5 rounded-full font-mono font-medium">
                Active Lounge
              </span>
            ) : (
              <ArrowDown className="w-3.5 h-3.5 opacity-50" />
            )}
          </button>
          
          {/* Bed Theme Pill */}
          <button
            onClick={() => handleLaunchMode('bed')}
            className={`cursor-pointer transition-all ${
              isBed
                ? 'btn-pill-primary bg-[#1e1b4b] hover:bg-[#17143a] ring-2 ring-offset-2 ring-indigo-500 shadow-md font-semibold'
                : 'btn-pill-secondary hover:border-indigo-400'
            }`}
          >
            <Bed className={`w-4 h-4 ${isBed ? 'text-indigo-300' : 'text-[#8f8f8f]'}`} />
            <span>Bed Visualizer</span>
            {isBed ? (
              <span className="text-[10px] bg-indigo-500/30 text-indigo-200 px-1.5 py-0.5 rounded-full font-mono font-medium">
                Active Sanctuary
              </span>
            ) : (
              <ArrowDown className="w-3.5 h-3.5 opacity-50" />
            )}
          </button>
        </div>

        {/* Theme Specification Tags */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-[11px] text-[#8f8f8f]">
          {isBed ? (
            <>
              <span className="flex items-center gap-1.5 bg-white/80 border border-[#ebebeb] px-2.5 py-1 rounded-full shadow-2xs">
                <CheckCircle className="w-3 h-3 text-indigo-600" />
                Headboard Wall Invariance
              </span>
              <span className="flex items-center gap-1.5 bg-white/80 border border-[#ebebeb] px-2.5 py-1 rounded-full shadow-2xs">
                <CheckCircle className="w-3 h-3 text-indigo-600" />
                Bedside Clearance Calibration
              </span>
              <span className="flex items-center gap-1.5 bg-white/80 border border-[#ebebeb] px-2.5 py-1 rounded-full shadow-2xs">
                <CheckCircle className="w-3 h-3 text-indigo-600" />
                Soft Ambient Nightstand Lighting
              </span>
            </>
          ) : (
            <>
              <span className="flex items-center gap-1.5 bg-white/80 border border-[#ebebeb] px-2.5 py-1 rounded-full shadow-2xs">
                <CheckCircle className="w-3 h-3 text-amber-600" />
                3D Living Floor Geometry
              </span>
              <span className="flex items-center gap-1.5 bg-white/80 border border-[#ebebeb] px-2.5 py-1 rounded-full shadow-2xs">
                <CheckCircle className="w-3 h-3 text-amber-600" />
                Window Daylight Alignment
              </span>
              <span className="flex items-center gap-1.5 bg-white/80 border border-[#ebebeb] px-2.5 py-1 rounded-full shadow-2xs">
                <CheckCircle className="w-3 h-3 text-amber-600" />
                Contact Shadow Occlusion
              </span>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
