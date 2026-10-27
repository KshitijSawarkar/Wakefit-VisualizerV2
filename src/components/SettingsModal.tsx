'use client';

import React, { useState } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { X, Key, ShieldCheck, Check, Info } from 'lucide-react';

export const SettingsModal: React.FC = () => {
  const {
    isSettingsOpen,
    setSettingsOpen,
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
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white rounded-xl border border-[#ebebeb] shadow-2xl p-6 relative animate-in fade-in zoom-in-95 duration-150">
        {/* Close Button */}
        <button
          onClick={() => setSettingsOpen(false)}
          className="absolute top-4 right-4 p-1.5 rounded-md text-[#8f8f8f] hover:text-[#171717] hover:bg-[#fafafa] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Title */}
        <div className="flex items-center gap-2 mb-1">
          <div className="w-7 h-7 rounded-md bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center">
            <Key className="w-3.5 h-3.5 text-[#0070f3]" />
          </div>
          <h3 className="font-semibold text-base text-[#171717]">
            Visualizer Settings
          </h3>
        </div>
        <p className="text-xs text-[#8f8f8f] mb-5">
          Configure local OpenAI API credentials for testing spatial diffusion.
        </p>

        {/* OpenAI Key Input (BYOK) */}
        <div className="space-y-2 mb-5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-[#171717]">
              OpenAI API Key (BYOK)
            </label>
            <span className="text-[10px] text-[#8f8f8f] font-mono">Optional</span>
          </div>
          <input
            type="password"
            value={tempKey}
            onChange={(e) => setTempKey(e.target.value)}
            placeholder="sk-proj-..."
            className="w-full text-xs font-mono bg-[#fafafa] border border-[#ebebeb] rounded-lg p-2.5 text-[#171717] placeholder-[#a1a1a1] focus:outline-none focus:border-[#171717] focus:bg-white transition-colors"
          />
          <div className="p-2.5 rounded-lg bg-[#fafafa] border border-[#ebebeb] flex items-start gap-2 text-[11px] text-[#8f8f8f] pt-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span className="leading-relaxed">
              Your key remains strictly in browser memory or can be configured via <code>.dev.vars</code> (Cloudflare Pages) or <code>.env.local</code> (Next.js).
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#ebebeb]">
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
                <span>Saved Settings</span>
              </>
            ) : (
              <span>Save Credentials</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

