'use client';

import React from 'react';
import { Layers, Database, Cpu, Sparkles, Server } from 'lucide-react';

export const TechArchitectureBanner: React.FC = () => {
  return (
    <section id="architecture" className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[64px] bg-[#ffffff] border border-[#ebebeb] mb-3">
          <Layers className="w-3.5 h-3.5 text-[#0070f3]" />
          <span className="font-mono-eyebrow text-[#171717]">SYSTEM ARCHITECTURE</span>
        </div>
        <h2 className="font-heading-lg text-[#171717] mb-3">
          Engineered for Clean Modularity
        </h2>
        <p className="text-sm text-[#4d4d4d]">
          Designed with clean boundary abstractions so user sessions, sofa catalogs, and generative rendering can effortlessly connect to PostgreSQL, Prisma, or Supabase in the next phase.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Module 1 */}
        <div className="hairline-card p-5 bg-white flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mb-3">
              <Cpu className="w-4 h-4 text-[#171717]" />
            </div>
            <span className="font-mono-eyebrow text-[#8f8f8f] block mb-1">01 / FRONTEND</span>
            <h4 className="text-sm font-semibold text-[#171717] mb-2">
              Zustand & HTML5 Canvas
            </h4>
            <p className="text-xs text-[#8f8f8f] leading-relaxed">
              Client-side image aspect normalization, drag-and-drop file ingestion, and reactive centralized session store.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#ebebeb] text-[11px] font-mono text-[#4d4d4d]">
            @store/useVisualizerStore
          </div>
        </div>

        {/* Module 2 */}
        <div className="hairline-card p-5 bg-white flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mb-3">
              <Server className="w-4 h-4 text-[#0070f3]" />
            </div>
            <span className="font-mono-eyebrow text-[#8f8f8f] block mb-1">02 / PROXY LAYER</span>
            <h4 className="text-sm font-semibold text-[#171717] mb-2">
              Next.js Node API Routes
            </h4>
            <p className="text-xs text-[#8f8f8f] leading-relaxed">
              Securely encapsulates secret OpenAI API credentials, executes payload validation, and handles rate limiting.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#ebebeb] text-[11px] font-mono text-[#4d4d4d]">
            /api/visualize & /api/catalog
          </div>
        </div>

        {/* Module 3 */}
        <div className="hairline-card p-5 bg-white flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mb-3">
              <Sparkles className="w-4 h-4 text-amber-500" />
            </div>
            <span className="font-mono-eyebrow text-[#8f8f8f] block mb-1">03 / AI ADAPTER</span>
            <h4 className="text-sm font-semibold text-[#171717] mb-2">
              IVisualizerService Pattern
            </h4>
            <p className="text-xs text-[#8f8f8f] leading-relaxed">
              Abstracted interface with zero-cost Mock Simulator and live OpenAI DALL-E 3 image synthesis engines.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#ebebeb] text-[11px] font-mono text-[#4d4d4d]">
            @services/ai/IVisualizerService
          </div>
        </div>

        {/* Module 4 */}
        <div className="hairline-card p-5 bg-white flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mb-3">
              <Database className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="font-mono-eyebrow text-[#8f8f8f] block mb-1">04 / DB READINESS</span>
            <h4 className="text-sm font-semibold text-[#171717] mb-2">
              PostgreSQL & Prisma Ready
            </h4>
            <p className="text-xs text-[#8f8f8f] leading-relaxed">
              Strongly typed contracts for Rooms, Products, and Render Sessions ready to wire directly into ORM entities.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#ebebeb] text-[11px] font-mono text-[#4d4d4d]">
            @types/visualizer.ts
          </div>
        </div>
      </div>
    </section>
  );
};
