'use client';

import React from 'react';
import Link from 'next/link';
import { Database } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#fafafa] border-t border-[#ebebeb] mt-16 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-[#171717] flex items-center justify-center text-white font-bold text-xs shadow-xs">
            W
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-[#171717]">Wakefit Spatial Studio</span>
              <span className="font-mono-eyebrow text-[9px] text-[#8f8f8f] bg-[#f2f2f2] px-1.5 py-0.5 rounded border border-[#ebebeb]">
                v2.0
              </span>
            </div>
            <p className="text-xs text-[#8f8f8f]">
              AI Spatial Diffusion for Living Room & Bedroom Staging
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#8f8f8f]">
          <Link
            href="/admin"
            className="flex items-center gap-1.5 hover:text-[#171717] transition-colors py-1 px-2.5 rounded-md hover:bg-[#f2f2f2]"
          >
            <Database className="w-3.5 h-3.5 text-[#171717]" />
            <span>Catalog Admin Dashboard</span>
          </Link>
          <span>•</span>
          <span>© {new Date().getFullYear()} Wakefit Innovations. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
};
