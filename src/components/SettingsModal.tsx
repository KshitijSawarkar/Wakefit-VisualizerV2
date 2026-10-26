'use client';

import React, { useState } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { X, Key, ShieldCheck, Sparkles, Check } from 'lucide-react';

export const SettingsModal: React.FC = () => {
  const {
    isSettingsOpen,
    setSettingsOpen,
    isMockMode,
    setMockMode,
    userApiKey,
    setUserApiKey
  } = useVisualizerStore();

  const [tempKey, setTempKey] = useState(userApiKey);
  const [saved, setSaved] = useState(false);

  if (!isSettingsOpen) return null;

  const handleSave = () => {
    setUserApiKey(tempKey);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setSettingsOpen(false);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white rounded-xl border border-[#ebebeb] shadow-2xl p-6 relative animate-in fade-in zoom-in-95 duration-150">
        {/* Close Button */}
        <button
          onClick={() => setSettingsOpen(false)}
          className="absolute top-4 right-4 p-1.5 rounded-md text-[#8f8f8f] hover:text-[#171717] hover:bg-[#fafafa]"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Title */}
        <div className="flex items-center gap-2 mb-1">
          <Key className="w-4 h-4 text-[#0070f3]" />
          <h3 className="font-semibold text-base text-[#171717]">
            Visualizer Settings
          </h3>
        </div>
        <p className="text-xs text-[#8f8f8f] mb-5">
          Configure AI provider and execution simulator.
        </p>

        {/* Mock Mode Toggle */}
        <div className="p-4 rounded-lg bg-[#fafafa] border border-[#ebebeb] mb-5 flex items-center justify-between">
          <div className="pr-4">
            <div className="flex items-center gap-1.5 mb-0.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-xs font-semibold text-[#171717]">
                Simulator Mode
              </span>
            </div>
            <p className="text-[11px] text-[#8f8f8f]">
              Use instant photorealistic presets without calling paid OpenAI credits.
            </p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={isMockMode}
              onChange={(e) => setMockMode(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-10 h-5 bg-neutral-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#171717]" />
          </label>
        </div>

        {/* OpenAI Key Input (BYOK) */}
        <div className="space-y-2 mb-5">
          <label className="block text-xs font-semibold text-[#171717]">
            OpenAI API Key (Optional BYOK)
          </label>
          <input
            type="password"
            value={tempKey}
            onChange={(e) => setTempKey(e.target.value)}
            placeholder="sk-..."
            className="w-full text-xs font-mono bg-white border border-[#ebebeb] rounded-lg p-2.5 text-[#171717] placeholder-[#a1a1a1] focus:outline-none focus:border-[#171717]"
          />
          <div className="flex items-start gap-1.5 text-[11px] text-[#8f8f8f] pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Your key is kept locally in browser memory and passed only to the Next.js API route. You can also specify <code>OPENAI_API_KEY</code> in <code>.env</code>.
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ebebeb]">
          <button
            onClick={() => setSettingsOpen(false)}
            className="btn-square-sm text-xs"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="btn-pill-primary text-xs"
          >
            {saved ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Saved</span>
              </>
            ) : (
              <span>Save Changes</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
