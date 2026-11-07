'use client';

import React from 'react';
import Link from 'next/link';
import { Database, ExternalLink, Linkedin, HelpCircle } from 'lucide-react';
import { useVisualizerStore } from '@/store/useVisualizerStore';

export const Footer: React.FC = () => {
  const { setHelpOpen } = useVisualizerStore();
  return (
    <footer className="w-full bg-[#fafafa] border-t border-[#ebebeb] mt-8 py-4 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col lg:grid lg:grid-cols-[1fr_auto_1fr] items-center gap-3 text-xs text-[#8f8f8f]">
        
        {/* Left: Brand Identity */}
        <div className="flex items-center justify-center lg:justify-start gap-2.5">
          <div className="w-6 h-6 rounded-md bg-[#171717] flex items-center justify-center text-white font-bold text-[11px] shadow-xs shrink-0">
            W
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-[#171717]">Wakefit Spatial Studio</span>
            <span className="font-mono text-[9px] text-[#8f8f8f] bg-[#f2f2f2] px-1.5 py-0.5 rounded border border-[#ebebeb]">
              v2.0
            </span>
          </div>
        </div>

        {/* Center: Highlighted Creator Tab */}
        <div className="flex items-center justify-center">
          <a
            href="https://www.linkedin.com/in/kshitijas"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 px-3.5 py-1.5 bg-white border border-[#d4d4d4] hover:border-[#171717] rounded-full shadow-xs hover:shadow-sm text-xs text-[#4d4d4d] hover:text-[#171717] transition-all cursor-pointer"
            title="Connect with Kshitij Sawarkar on LinkedIn"
          >
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#0077b5]/10 text-[#0077b5] group-hover:bg-[#0077b5] group-hover:text-white transition-colors shrink-0">
              <Linkedin className="w-3 h-3 fill-current" />
            </span>
            <span className="font-normal">
              Designed and Developed by{' '}
              <strong className="text-[#171717] font-semibold underline underline-offset-2 decoration-[#ebebeb] group-hover:decoration-[#171717] transition-colors">
                Kshitij Sawarkar
              </strong>
            </span>
            <ExternalLink className="w-3 h-3 text-[#8f8f8f] group-hover:text-[#171717] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
          </a>
        </div>

        {/* Right: Catalog Admin Link, Help & Copyright */}
        <div className="flex items-center justify-center lg:justify-end gap-3 text-[11px]">
          <button
            onClick={() => setHelpOpen(true)}
            className="flex items-center gap-1.5 text-[#4d4d4d] hover:text-[#171717] transition-colors py-1 px-2 rounded-md hover:bg-[#f2f2f2] border border-transparent hover:border-[#ebebeb] cursor-pointer"
            title="Report an issue or get help"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#0070f3]" />
            <span>Help & Support</span>
          </button>
          <span className="text-[#d4d4d4]">•</span>
          <Link
            href="/admin"
            className="flex items-center gap-1.5 text-[#4d4d4d] hover:text-[#171717] transition-colors py-1 px-2 rounded-md hover:bg-[#f2f2f2] border border-transparent hover:border-[#ebebeb]"
          >
            <Database className="w-3.5 h-3.5 text-[#171717]" />
            <span>Catalog Admin</span>
          </Link>
          <span className="text-[#d4d4d4]">•</span>
          <span>© {new Date().getFullYear()} Wakefit</span>
        </div>

      </div>
    </footer>
  );
};
