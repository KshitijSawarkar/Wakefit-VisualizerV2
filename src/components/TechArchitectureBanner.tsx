'use client';

import React from 'react';
import { Layers, Database, Cpu, Sparkles, Server, Terminal, ShieldCheck } from 'lucide-react';

export const TechArchitectureBanner: React.FC = () => {
  return (
    <section id="architecture" className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-[#ebebeb]">
      <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[64px] bg-white border border-[#ebebeb] mb-3 shadow-2xs">
          <Layers className="w-3.5 h-3.5 text-[#0070f3]" />
          <span className="font-mono-eyebrow text-[#171717] text-[11px]">SYSTEM ARCHITECTURE</span>
        </div>
        <h2 className="font-heading-lg text-[#171717] mb-3">
          Engineered for Clean Modularity
        </h2>
        <p className="text-sm sm:text-base text-[#4d4d4d] leading-relaxed">
          Built with strict boundary abstractions separating UI state, spatial diffusion orchestration, and catalog services so rooms, products, and staging sessions integrate seamlessly.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Module 1 */}
        <div className="hairline-card p-5 bg-white flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mb-3">
              <Cpu className="w-4 h-4 text-[#171717]" />
            </div>
            <span className="font-mono-eyebrow text-[#8f8f8f] block mb-1 text-[10px]">01 / CLIENT ENGINE</span>
            <h4 className="text-sm font-semibold text-[#171717] mb-1.5">
              Zustand & HTML5 Canvas
            </h4>
            <p className="text-xs text-[#8f8f8f] leading-relaxed">
              Client-side downscaling to 1024px, zero-latency reactive state management, and memory-safe image buffer handling.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#ebebeb] text-[11px] font-mono text-[#4d4d4d] flex items-center justify-between">
            <span>useVisualizerStore</span>
            <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">Zustand</span>
          </div>
        </div>

        {/* Module 2 */}
        <div className="hairline-card p-5 bg-white flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mb-3">
              <Server className="w-4 h-4 text-[#0070f3]" />
            </div>
            <span className="font-mono-eyebrow text-[#8f8f8f] block mb-1 text-[10px]">02 / EDGE RUNTIME</span>
            <h4 className="text-sm font-semibold text-[#171717] mb-1.5">
              Cloudflare Pages Functions
            </h4>
            <p className="text-xs text-[#8f8f8f] leading-relaxed">
              Securely encapsulates secret OpenAI API credentials, validates payloads, and streams responses at global edge POPs.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#ebebeb] text-[11px] font-mono text-[#4d4d4d] flex items-center justify-between">
            <span>/api/visualize</span>
            <span className="text-[10px] text-[#0070f3] bg-[#0070f3]/10 px-1.5 py-0.5 rounded border border-[#0070f3]/20">Edge</span>
          </div>
        </div>

        {/* Module 3 */}
        <div className="hairline-card p-5 bg-white flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mb-3">
              <Sparkles className="w-4 h-4 text-amber-500" />
            </div>
            <span className="font-mono-eyebrow text-[#8f8f8f] block mb-1 text-[10px]">03 / DIFFUSION ADAPTER</span>
            <h4 className="text-sm font-semibold text-[#171717] mb-1.5">
              OpenAI Spatial Pipeline
            </h4>
            <p className="text-xs text-[#8f8f8f] leading-relaxed">
              Multi-modal Vision prompt engineering enforcing perspective invariance, contact shadows, and decor styling.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#ebebeb] text-[11px] font-mono text-[#4d4d4d] flex items-center justify-between">
            <span>IVisualizerService</span>
            <span className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">DALL-E 3</span>
          </div>
        </div>

        {/* Module 4 */}
        <div className="hairline-card p-5 bg-white flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mb-3">
              <Database className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="font-mono-eyebrow text-[#8f8f8f] block mb-1 text-[10px]">04 / PERSISTENCE READY</span>
            <h4 className="text-sm font-semibold text-[#171717] mb-1.5">
              PostgreSQL & Prisma
            </h4>
            <p className="text-xs text-[#8f8f8f] leading-relaxed">
              Domain models for Rooms, Sofas, Beds, and Render Sessions ready to map directly into relational schema.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#ebebeb] text-[11px] font-mono text-[#4d4d4d] flex items-center justify-between">
            <span>visualizer.ts</span>
            <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">Schema</span>
          </div>
        </div>
      </div>
    </section>
  );
};

