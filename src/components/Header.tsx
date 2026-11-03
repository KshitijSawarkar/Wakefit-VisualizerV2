'use client';

import React from 'react';
import Link from 'next/link';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { Settings, Sparkles, CheckCircle2, Armchair, Bed, Cpu, Database } from 'lucide-react';

export const Header: React.FC = () => {
  const { mode, setMode, setSettingsOpen, userApiKey } = useVisualizerStore();

  const scrollToStudio = (targetMode?: 'sofa' | 'bed') => {
    if (targetMode) setMode(targetMode);
    const el = document.getElementById('studio');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#fafafa]/90 backdrop-blur-md border-b border-[#ebebeb] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-8 h-15 flex items-center justify-between">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 text-left group cursor-pointer touch-manipulation"
          >
            <div className="w-8 h-8 rounded-lg bg-[#171717] flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-semibold text-sm sm:text-base text-[#171717] tracking-tight">
                  Wakefit Studio
                </span>
                <span className="font-mono-eyebrow text-[9px] text-[#171717] bg-white px-1.5 py-0.5 rounded-[4px] border border-[#ebebeb] shadow-2xs">
                  AI 2.0
                </span>
              </div>
              <span className="text-[10px] text-[#8f8f8f] hidden sm:inline -mt-0.5">
                Photorealistic Room Invariance
              </span>
            </div>
          </button>
        </div>

        {/* Center Quick Navigation / Mode Switcher (Visible on Tablets & Desktops) */}
        <nav className="hidden md:flex items-center p-1 bg-[#f2f2f2] rounded-full border border-[#ebebeb]">
          <button
            onClick={() => scrollToStudio('sofa')}
            className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation ${
              mode === 'sofa'
                ? 'bg-white text-[#171717] shadow-xs'
                : 'text-[#8f8f8f] hover:text-[#171717]'
            }`}
          >
            <Armchair className="w-3.5 h-3.5" />
            <span>Sofa Visualizer</span>
          </button>
          <button
            onClick={() => scrollToStudio('bed')}
            className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation ${
              mode === 'bed'
                ? 'bg-white text-[#171717] shadow-xs'
                : 'text-[#8f8f8f] hover:text-[#171717]'
            }`}
          >
            <Bed className="w-3.5 h-3.5" />
            <span>Bed Visualizer</span>
          </button>
        </nav>

        {/* Status pill & Quick Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Catalog Admin Link */}
          <Link
            href="/admin"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#4d4d4d] hover:text-[#171717] bg-white border border-[#ebebeb] hover:border-[#171717] rounded-[6px] transition-colors shadow-2xs touch-manipulation"
            title="Manage 11 Sofa Models, SKUs & Variants in Supabase"
          >
            <Database className="w-3.5 h-3.5 text-[#171717]" />
            <span className="font-medium hidden md:inline">Catalog Admin</span>
            <span className="font-medium md:hidden">Admin</span>
          </Link>

          {/* Engine Status Badge */}
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-emerald-800 bg-emerald-50/80 border border-emerald-200/80 px-2.5 sm:px-3 py-1.5 rounded-[6px]">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="font-medium hidden lg:inline">
              OpenAI Spatial Engine {userApiKey ? '(BYOK)' : ''}
            </span>
            <span className="font-medium inline lg:hidden">
              Spatial AI
            </span>
          </div>

          {/* Settings Modal Trigger */}
          <button
            onClick={() => setSettingsOpen(true)}
            className="btn-square-sm py-1.5 touch-manipulation"
            aria-label="Settings"
          >
            <Settings className="w-3.5 h-3.5 text-[#4d4d4d]" />
            <span className="hidden sm:inline text-xs">Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
};
