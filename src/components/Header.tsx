'use client';

import React from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { Settings, Sparkles, CheckCircle2 } from 'lucide-react';

export const Header: React.FC = () => {
  const { isMockMode, setSettingsOpen, userApiKey } = useVisualizerStore();

  return (
    <header className="sticky top-0 z-40 w-full bg-[#fafafa]/90 backdrop-blur-md border-b border-[#ebebeb]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#171717] flex items-center justify-center text-white font-bold text-base shadow-sm">
            S
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-base text-[#171717] tracking-tight">SofaStudio</span>
              <span className="font-mono-eyebrow text-[10px] text-[#8f8f8f] bg-[#f2f2f2] px-1.5 py-0.5 rounded-[4px] border border-[#ebebeb]">
                AI 2.0
              </span>
            </div>
            <span className="text-[11px] text-[#8f8f8f] hidden sm:inline">Interior Compositing Engine</span>
          </div>
        </div>

        {/* Status pill & Quick Controls */}
        <div className="flex items-center gap-3">
          {/* Mode Indicator */}
          <button
            onClick={() => setSettingsOpen(true)}
            className={`btn-square-sm text-xs transition-colors ${
              isMockMode
                ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
            }`}
            title="Click to change AI settings"
          >
            {isMockMode ? (
              <>
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Simulator Mode</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>OpenAI Live {userApiKey ? '(BYOK)' : ''}</span>
              </>
            )}
          </button>

          {/* Settings Modal Trigger */}
          <button
            onClick={() => setSettingsOpen(true)}
            className="btn-square-sm"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4 text-[#4d4d4d]" />
            <span className="hidden md:inline">Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
};
