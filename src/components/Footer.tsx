'use client';

import React from 'react';
import Link from 'next/link';
import { Database, ExternalLink, Linkedin } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#fafafa] border-t border-[#ebebeb] mt-16 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col items-center gap-8">
        {/* Top Row: Brand & Catalog Admin */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#171717] flex items-center justify-center text-white font-bold text-xs shadow-xs shrink-0">
              W
            </div>
            <div>
              <div className="flex items-center justify-center sm:justify-start gap-2">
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
              className="flex items-center gap-1.5 hover:text-[#171717] transition-colors py-1.5 px-3 rounded-md hover:bg-[#f2f2f2] border border-transparent hover:border-[#ebebeb]"
            >
              <Database className="w-3.5 h-3.5 text-[#171717]" />
              <span>Catalog Admin Dashboard</span>
            </Link>
          </div>
        </div>

        {/* Center Highlighted Tab: Creator Highlight */}
        <div className="flex justify-center w-full py-1">
          <a
            href="https://www.linkedin.com/in/kshitijas"
            target="_blank"
            rel="noopener noreferrer"
            className="group relative inline-flex items-center gap-3 px-6 py-2.5 bg-white border border-[#d4d4d4] hover:border-[#171717] rounded-full shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer"
            title="Connect with Kshitij Sawarkar on LinkedIn"
          >
            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#0077b5]/10 text-[#0077b5] group-hover:bg-[#0077b5] group-hover:text-white transition-colors shrink-0">
              <Linkedin className="w-3.5 h-3.5 fill-current" />
            </span>
            <span className="text-xs text-[#4d4d4d] group-hover:text-[#171717] font-medium transition-colors">
              Designed and Developed by{' '}
              <strong className="text-[#171717] font-semibold underline underline-offset-4 decoration-[#ebebeb] group-hover:decoration-[#171717] transition-colors">
                Kshitij Sawarkar
              </strong>
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-[#8f8f8f] group-hover:text-[#171717] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
          </a>
        </div>

        {/* Bottom Row: Copyright & Studio Meta */}
        <div className="w-full pt-6 border-t border-[#ebebeb] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#8f8f8f] text-center sm:text-left">
          <p>© {new Date().getFullYear()} Wakefit Innovations. All rights reserved.</p>
          <p className="text-[11px] text-[#a1a1a1]">
            Wakefit Visualizer • Built with Next.js & Cloudflare
          </p>
        </div>
      </div>
    </footer>
  );
};
