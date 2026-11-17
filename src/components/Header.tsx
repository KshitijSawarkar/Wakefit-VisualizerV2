'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { Settings, Sparkles, Armchair, Bed, Database, HelpCircle } from 'lucide-react';

export const Header: React.FC = () => {
  const { mode, setMode, setSettingsOpen, setHelpOpen, userApiKey, isMockMode } = useVisualizerStore();
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isBed = mode === 'bed';

  const scrollToStudio = (targetMode?: 'sofa' | 'bed') => {
    if (targetMode) {
      setMode(targetMode);
    }
    if (typeof window !== 'undefined') {
      if (window.location.pathname === '/') {
        const el = document.getElementById('studio');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.location.href = '/#studio';
    }
  };

  const handleLogoClick = (e: React.MouseEvent) => {
    if (typeof window !== 'undefined' && window.location.pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full bg-[#fafafa]/95 backdrop-blur-md border-b border-[#ebebeb] transition-colors duration-200 ${
        isBed ? 'border-t-2 border-t-[#502880]' : 'border-t-2 border-t-[#ea580c]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 md:px-8 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/"
            onClick={handleLogoClick}
            className="flex items-center gap-2 sm:gap-2.5 text-left group cursor-pointer touch-manipulation"
            title="Wakefit AI Spatial Visualizer"
          >
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shadow-xs group-hover:scale-105 transition-all shrink-0 ${
                isBed ? 'bg-[#502880] text-purple-100' : 'bg-[#ea580c] text-amber-100'
              }`}
            >
              {isBed ? (
                <Bed className="w-4 h-4 text-purple-200" />
              ) : (
                <Armchair className="w-4 h-4 text-amber-200" />
              )}
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-sm sm:text-base text-[#171717] tracking-tight">
                  Wakefit Studio
                </span>
                {/* Responsive Eyebrow: Full on sm+, compact on mobile */}
                <span
                  className={`font-mono-eyebrow text-[9px] px-1.5 py-0.5 rounded-[4px] border shadow-2xs font-bold uppercase transition-colors ${
                    isBed
                      ? 'text-[#502880] bg-[#f5f2fb] border-[#ede7f6]'
                      : 'text-[#ea580c] bg-[#fff7ed] border-[#fed7aa]'
                  }`}
                >
                  <span className="hidden sm:inline">
                    {isBed ? 'Bedroom Sanctuary' : 'Living Room Lounge'}
                  </span>
                  <span className="inline sm:hidden">
                    {isBed ? 'Bed' : 'Sofa'}
                  </span>
                </span>
              </div>
              <span className="text-[10px] text-[#8f8f8f] hidden md:inline -mt-0.5">
                {isBed
                  ? 'Master Bedroom & Sleep Staging AI'
                  : 'Photorealistic Living Room Invariance AI'}
              </span>
            </div>
          </Link>
        </div>

        {/* Center Mode Switcher - Desktop & Tablet */}
        <nav
          aria-label="Studio Mode Selector"
          className="hidden md:flex items-center p-1 bg-[#f2f2f2] rounded-full border border-[#ebebeb]"
        >
          <button
            type="button"
            onClick={() => scrollToStudio('sofa')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation ${
              !isBed
                ? 'bg-white text-[#171717] shadow-xs ring-1 ring-[#ea580c]/30 font-semibold'
                : 'text-[#8f8f8f] hover:text-[#171717]'
            }`}
          >
            <Armchair className={`w-3.5 h-3.5 ${!isBed ? 'text-[#ea580c]' : 'text-[#8f8f8f]'}`} />
            <span>Sofa Visualizer</span>
            {!isBed && (
              <span className="text-[9px] uppercase tracking-wider font-mono text-[#ea580c] bg-[#fff7ed] px-1.5 py-0.5 rounded border border-[#fed7aa] font-bold ml-0.5">
                Lounge
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => scrollToStudio('bed')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation ${
              isBed
                ? 'bg-white text-[#171717] shadow-xs ring-1 ring-[#502880]/30 font-semibold'
                : 'text-[#8f8f8f] hover:text-[#171717]'
            }`}
          >
            <Bed className={`w-3.5 h-3.5 ${isBed ? 'text-[#502880]' : 'text-[#8f8f8f]'}`} />
            <span>Bed Visualizer</span>
            {isBed && (
              <span className="text-[9px] uppercase tracking-wider font-mono text-[#502880] bg-[#f5f2fb] px-1.5 py-0.5 rounded border border-[#ede7f6] font-bold ml-0.5">
                Sanctuary
              </span>
            )}
          </button>
        </nav>

        {/* Mobile Quick Mode Switcher (Visible only on < md) */}
        <div className="flex md:hidden items-center p-0.5 bg-[#f2f2f2] rounded-full border border-[#ebebeb]">
          <button
            type="button"
            onClick={() => scrollToStudio('sofa')}
            className={`p-1.5 rounded-full transition-all touch-manipulation ${
              !isBed
                ? 'bg-white text-[#ea580c] shadow-xs'
                : 'text-[#8f8f8f] hover:text-[#171717]'
            }`}
            title="Switch to Sofa Studio"
            aria-label="Switch to Sofa Studio"
          >
            <Armchair className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => scrollToStudio('bed')}
            className={`p-1.5 rounded-full transition-all touch-manipulation ${
              isBed
                ? 'bg-white text-[#502880] shadow-xs'
                : 'text-[#8f8f8f] hover:text-[#171717]'
            }`}
            title="Switch to Bed Studio"
            aria-label="Switch to Bed Studio"
          >
            <Bed className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Status pill & Quick Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Catalog Admin Link */}
          <Link
            href="/admin"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#4d4d4d] hover:text-[#171717] bg-white border border-[#ebebeb] hover:border-[#171717] rounded-[6px] transition-colors shadow-2xs touch-manipulation"
            title="Manage Sofa and Bed Catalog in Supabase"
          >
            <Database className="w-3.5 h-3.5 text-[#171717]" />
            <span className="font-medium hidden md:inline">Catalog Admin</span>
            <span className="font-medium md:hidden">Admin</span>
          </Link>

          {/* Engine Status Badge - Hydration Safe */}
          <div suppressHydrationWarning className="shrink-0">
            {mounted && isMockMode ? (
              <div
                className="flex items-center gap-1.5 text-[11px] sm:text-xs text-amber-900 bg-amber-50/90 border border-amber-300 px-2 sm:px-2.5 py-1.5 rounded-[6px]"
                title="Simulated studio mode active (Zero OpenAI cost)"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="font-semibold hidden lg:inline">Simulated Studio (Zero Cost)</span>
                <span className="font-semibold inline lg:hidden">Simulated</span>
              </div>
            ) : (
              <div
                className="flex items-center gap-1.5 text-[11px] sm:text-xs text-emerald-800 bg-emerald-50/80 border border-emerald-200/80 px-2 sm:px-2.5 py-1.5 rounded-[6px]"
                title="OpenAI Spatial compositing active"
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span className="font-medium hidden lg:inline" suppressHydrationWarning>
                  OpenAI Spatial Engine {mounted && userApiKey ? `(BYOK: ...${userApiKey.slice(-4)})` : ''}
                </span>
                <span className="font-medium inline lg:hidden">
                  Spatial AI
                </span>
              </div>
            )}
          </div>

          {/* Help & Support Trigger */}
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="btn-square-sm px-2 sm:px-2.5 py-1.5 touch-manipulation hover:border-[#171717] transition-all cursor-pointer"
            aria-label="Help & Support"
            title="Need help or have an issue? Contact support"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#0070f3] shrink-0" />
            <span className="hidden sm:inline text-xs font-medium text-[#171717]">Help</span>
          </button>

          {/* Settings Modal Trigger */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="btn-square-sm px-2 sm:px-2.5 py-1.5 touch-manipulation hover:border-[#171717] transition-all cursor-pointer"
            aria-label="Settings"
            title="Visualizer Settings & API Keys"
          >
            <Settings className="w-3.5 h-3.5 text-[#4d4d4d] shrink-0" />
            <span className="hidden sm:inline text-xs">Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
};
