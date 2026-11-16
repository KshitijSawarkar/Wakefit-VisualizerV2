'use client';

import React from 'react';
import Link from 'next/link';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { Settings, Sparkles, Armchair, Bed, Database, HelpCircle } from 'lucide-react';

export const Header: React.FC = () => {
  const { mode, setMode, setSettingsOpen, setHelpOpen, userApiKey, isMockMode } = useVisualizerStore();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isBed = mode === 'bed';

  const scrollToStudio = (targetMode?: 'sofa' | 'bed') => {
    if (targetMode) setMode(targetMode);
    const el = document.getElementById('studio');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full bg-[#fafafa]/92 backdrop-blur-md border-b border-[#ebebeb] transition-all ${
        isBed ? 'border-t-2 border-t-indigo-500/80' : 'border-t-2 border-t-amber-500/80'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-8 h-15 flex items-center justify-between">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 text-left group cursor-pointer touch-manipulation"
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-all shrink-0 ${
              isBed ? 'bg-[#1e1b4b]' : 'bg-[#171717]'
            }`}>
              {isBed ? (
                <Bed className="w-4 h-4 text-indigo-300" />
              ) : (
                <Armchair className="w-4 h-4 text-amber-300" />
              )}
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-semibold text-sm sm:text-base text-[#171717] tracking-tight">
                  Wakefit Studio
                </span>
                <span className={`font-mono-eyebrow text-[9px] px-1.5 py-0.5 rounded-[4px] border shadow-2xs font-bold ${
                  isBed 
                    ? 'text-indigo-800 bg-indigo-50/70 border-indigo-200' 
                    : 'text-amber-800 bg-amber-50/70 border-amber-200'
                }`}>
                  {isBed ? 'BEDROOM SANCTUARY' : 'LIVING ROOM LOUNGE'}
                </span>
              </div>
              <span className="text-[10px] text-[#8f8f8f] hidden sm:inline -mt-0.5">
                {isBed ? 'Master Bedroom & Sleep Staging AI' : 'Photorealistic Living Room Invariance AI'}
              </span>
            </div>
          </button>
        </div>

        {/* Center Quick Navigation / Mode Switcher (Visible on Tablets & Desktops) */}
        <nav className="hidden md:flex items-center p-1 bg-[#f2f2f2] rounded-full border border-[#ebebeb]">
          <button
            onClick={() => scrollToStudio('sofa')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation ${
              !isBed
                ? 'bg-white text-[#171717] shadow-xs ring-1 ring-amber-500/25 font-semibold'
                : 'text-[#8f8f8f] hover:text-[#171717]'
            }`}
          >
            <Armchair className={`w-3.5 h-3.5 ${!isBed ? 'text-amber-600' : 'text-[#8f8f8f]'}`} />
            <span>Sofa Visualizer</span>
            {!isBed && (
              <span className="text-[9px] uppercase tracking-wider font-mono text-amber-700 bg-amber-50 px-1 py-0.2 rounded border border-amber-200/50 font-bold ml-0.5">
                Lounge
              </span>
            )}
          </button>
          <button
            onClick={() => scrollToStudio('bed')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation ${
              isBed
                ? 'bg-white text-[#171717] shadow-xs ring-1 ring-indigo-500/25 font-semibold'
                : 'text-[#8f8f8f] hover:text-[#171717]'
            }`}
          >
            <Bed className={`w-3.5 h-3.5 ${isBed ? 'text-indigo-600' : 'text-[#8f8f8f]'}`} />
            <span>Bed Visualizer</span>
            {isBed && (
              <span className="text-[9px] uppercase tracking-wider font-mono text-indigo-700 bg-indigo-50 px-1 py-0.2 rounded border border-indigo-200/50 font-bold ml-0.5">
                Sanctuary
              </span>
            )}
          </button>
        </nav>

        {/* Status pill & Quick Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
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

          {/* Engine Status Badge */}
          {mounted && isMockMode ? (
            <div
              className="flex items-center gap-1.5 text-[11px] sm:text-xs text-amber-900 bg-amber-50/90 border border-amber-300 px-2.5 sm:px-3 py-1.5 rounded-[6px]"
              title="Simulated studio mode active (Zero OpenAI cost)"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span className="font-semibold hidden lg:inline">Simulated Studio (Zero Cost)</span>
              <span className="font-semibold inline lg:hidden">Simulated</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-emerald-800 bg-emerald-50/80 border border-emerald-200/80 px-2.5 sm:px-3 py-1.5 rounded-[6px]">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="font-medium hidden lg:inline">
                OpenAI Spatial Engine {mounted && userApiKey ? `(BYOK: ...${userApiKey.slice(-4)})` : ''}
              </span>
              <span className="font-medium inline lg:hidden">
                Spatial AI
              </span>
            </div>
          )}

          {/* Help & Support Trigger */}
          <button
            onClick={() => setHelpOpen(true)}
            className="btn-square-sm py-1.5 touch-manipulation hover:border-[#171717] transition-all cursor-pointer"
            aria-label="Help & Support"
            title="Need help or have an issue? Contact support"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#0070f3]" />
            <span className="hidden sm:inline text-xs font-medium text-[#171717]">Help</span>
          </button>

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
