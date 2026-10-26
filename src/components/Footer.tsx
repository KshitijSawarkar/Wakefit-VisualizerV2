'use client';

import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#fafafa] border-t border-[#ebebeb] mt-20 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-[#171717] flex items-center justify-center text-white font-bold text-xs">
            S
          </div>
          <div>
            <span className="font-semibold text-sm text-[#171717]">SofaStudio Visualizer</span>
            <p className="text-xs text-[#8f8f8f]">
              Modular Spatial Diffusion for Interior Furnishing
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-[#4d4d4d]">
          <span className="font-mono text-[11px] text-[#8f8f8f]">
            Stack: Next.js • React 19 • Tailwind v4 • Zustand • OpenAI API
          </span>
          <span className="text-[#8f8f8f]">|</span>
          <span className="text-[11px] text-[#8f8f8f]">
            © {new Date().getFullYear()} SofaStudio Inc.
          </span>
        </div>
      </div>
    </footer>
  );
};
