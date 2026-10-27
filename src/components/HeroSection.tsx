'use client';

import React from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { Sparkles, ArrowDown, Armchair, Bed } from 'lucide-react';

interface HeroSectionProps {
  onStartClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onStartClick }) => {
  const { mode, setMode } = useVisualizerStore();

  const handleLaunchMode = (targetMode: 'sofa' | 'bed') => {
    setMode(targetMode);
    onStartClick();
  };

  return (
    <section className="relative pt-12 sm:pt-16 pb-12 sm:pb-16 px-4 sm:px-6 lg:px-8 overflow-hidden text-center">
      {/* Vercel Mesh Gradient Background */}
      <div className="vercel-mesh-gradient" />

      <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center">
        {/* Eyebrow badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[64px] bg-white border border-[#ebebeb] shadow-xs mb-5">
          <Sparkles className="w-3.5 h-3.5 text-[#0070f3]" />
          <span className="font-mono-eyebrow text-[#171717] text-[10px]">
            AI SPATIAL ROOM VISUALIZER
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        </div>

        {/* Display headline */}
        <h1 className="font-display-xl text-[#171717] tracking-tight mb-4 max-w-2xl">
          Preview sofas and beds in your room before you buy.
        </h1>

        {/* Lead subhead */}
        <p className="text-base sm:text-lg text-[#4d4d4d] max-w-xl leading-relaxed mb-7">
          Upload a photo of your living room or bedroom, select any design, and see it realistically placed in your room with true scale and lighting.
        </p>

        {/* Dual Mode Launch Pills */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => handleLaunchMode('sofa')}
            className={`btn-pill-primary text-sm cursor-pointer shadow-sm ${
              mode === 'sofa' ? 'ring-2 ring-offset-2 ring-[#171717]' : ''
            }`}
          >
            <Armchair className="w-4 h-4" />
            <span>Sofa Visualizer</span>
            <ArrowDown className="w-3.5 h-3.5 opacity-70" />
          </button>
          
          <button
            onClick={() => handleLaunchMode('bed')}
            className={`btn-pill-primary text-sm cursor-pointer shadow-sm ${
              mode === 'bed' ? 'ring-2 ring-offset-2 ring-[#171717]' : ''
            }`}
          >
            <Bed className="w-4 h-4" />
            <span>Bed Visualizer</span>
            <ArrowDown className="w-3.5 h-3.5 opacity-70" />
          </button>
        </div>
      </div>
    </section>
  );
};


