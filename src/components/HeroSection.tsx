'use client';

import React from 'react';
import { Sparkles, ArrowDown } from 'lucide-react';

interface HeroSectionProps {
  onStartClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onStartClick }) => {
  return (
    <section className="relative pt-16 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden text-center">
      {/* Vercel Mesh Gradient Background */}
      <div className="vercel-mesh-gradient" />

      <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center">
        {/* Eyebrow badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[64px] bg-[#ffffff] border border-[#ebebeb] shadow-xs mb-6">
          <Sparkles className="w-3.5 h-3.5 text-[#0070f3]" />
          <span className="font-mono-eyebrow text-[#171717]">
            NEXT-GEN SPATIAL INTERIOR DIFFUSION
          </span>
        </div>

        {/* Display headline */}
        <h1 className="font-display-xl text-[#171717] tracking-tight mb-5 max-w-3xl">
          Visualize any sofa in your home before you buy.
        </h1>

        {/* Lead subhead */}
        <p className="text-base sm:text-lg text-[#4d4d4d] max-w-2xl leading-relaxed mb-8">
          Upload a photo of your living room, choose an artisan sofa design from the catalog, and let our OpenAI spatial compositing engine render realistic perspective, scale, and floor contact shadows.
        </p>

        {/* Primary marketing pill CTA */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onStartClick}
            className="btn-pill-primary text-base shadow-sm"
          >
            <span>Launch Visualizer Studio</span>
            <ArrowDown className="w-4 h-4" />
          </button>
          
          <a
            href="#architecture"
            className="btn-pill-secondary text-base"
          >
            <span>System Architecture</span>
          </a>
        </div>

        {/* Feature specs strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12 pt-8 border-t border-[#ebebeb]/70 w-full max-w-2xl text-left">
          <div>
            <span className="font-mono-eyebrow text-[#8f8f8f] block mb-1">Perspective</span>
            <span className="text-xs sm:text-sm font-medium text-[#171717]">Floor-Plane Horizon Sync</span>
          </div>
          <div>
            <span className="font-mono-eyebrow text-[#8f8f8f] block mb-1">Lighting</span>
            <span className="text-xs sm:text-sm font-medium text-[#171717]">Ambient Occlusion Shadows</span>
          </div>
          <div>
            <span className="font-mono-eyebrow text-[#8f8f8f] block mb-1">Scale</span>
            <span className="text-xs sm:text-sm font-medium text-[#171717]">Room Ratio Alignment</span>
          </div>
          <div>
            <span className="font-mono-eyebrow text-[#8f8f8f] block mb-1">Engine</span>
            <span className="text-xs sm:text-sm font-medium text-[#171717]">OpenAI DALL-E / Vision</span>
          </div>
        </div>
      </div>
    </section>
  );
};
