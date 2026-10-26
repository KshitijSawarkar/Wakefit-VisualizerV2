'use client';

import React from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { PlacementOption } from '@/types/visualizer';
import { Sparkles, Loader2, Compass, AlertCircle } from 'lucide-react';

const PLACEMENT_OPTIONS: { label: string; value: PlacementOption; desc: string }[] = [
  { label: 'Center Room', value: 'center', desc: 'Central focal anchor' },
  { label: 'Left Wall', value: 'left_wall', desc: 'Flush against left wall' },
  { label: 'Right Wall', value: 'right_wall', desc: 'Flush against right wall' },
  { label: 'Near Window', value: 'near_window', desc: 'Parallel to window light' },
  { label: 'Under Light', value: 'under_light', desc: 'Beneath ceiling lighting' }
];

export const VisualizerControls: React.FC = () => {
  const {
    roomImage,
    selectedSofa,
    placementHint,
    setPlacementHint,
    customPrompt,
    setCustomPrompt,
    runVisualizer,
    stage,
    statusMessage,
    isMockMode
  } = useVisualizerStore();

  const isProcessing = stage !== 'idle' && stage !== 'success' && stage !== 'error';

  return (
    <div className="w-full hairline-card p-6 bg-white space-y-6">
      {/* Configuration Header */}
      <div className="flex items-center justify-between border-b border-[#ebebeb] pb-4">
        <div>
          <span className="font-mono-eyebrow text-[#0070f3] block mb-0.5">Step 3 of 3</span>
          <h3 className="font-semibold text-base text-[#171717]">
            Placement & AI Compositing
          </h3>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[#8f8f8f] bg-[#fafafa] border border-[#ebebeb] px-2.5 py-1 rounded-[6px]">
          <Compass className="w-3.5 h-3.5 text-[#0070f3]" />
          <span>Spatial Anchor</span>
        </div>
      </div>

      {/* Placement Options */}
      <div>
        <label className="block text-xs font-semibold text-[#171717] mb-2 uppercase tracking-wider">
          Room Placement Location
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          {PLACEMENT_OPTIONS.map((opt) => {
            const isSelected = placementHint === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => setPlacementHint(opt.value)}
                className={`p-3 rounded-lg border text-left transition-all ${
                  isSelected
                    ? 'border-[#171717] bg-[#f9f9f9] shadow-xs'
                    : 'border-[#ebebeb] hover:border-[#8f8f8f] bg-white'
                }`}
              >
                <span className="block text-xs font-semibold text-[#171717] mb-0.5">
                  {opt.label}
                </span>
                <span className="block text-[10px] text-[#8f8f8f] leading-tight">
                  {opt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Architectural Invariance Guarantees */}
      <div className="p-3.5 rounded-lg bg-[#fafafa] border border-[#ebebeb] space-y-2">
        <span className="font-mono-eyebrow text-[#171717] text-[10px] block">
          AI ARCHITECTURAL INVARIANCE ENGINE
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#4d4d4d]">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="text-[11px] font-medium">Camera Angle Locked (No Zoom)</span>
          </div>
          <div className="flex items-center gap-2 text-[#4d4d4d]">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="text-[11px] font-medium">Room Layout 100% Intact</span>
          </div>
          <div className="flex items-center gap-2 text-[#4d4d4d]">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="text-[11px] font-medium">Sofa Color & Silhouette Preserved</span>
          </div>
        </div>
      </div>

      {/* Custom Prompt Instructions (Optional) */}
      <div>
        <label className="block text-xs font-semibold text-[#171717] mb-1.5 uppercase tracking-wider">
          Optional Styling Prompts
        </label>
        <textarea
          value={customPrompt}
          onChange={(e) => setCustomPrompt(e.target.value)}
          placeholder="e.g. Include a low marble coffee table in front, keep morning window sunlight, add subtle textured area rug..."
          rows={2}
          className="w-full text-xs text-[#171717] bg-[#ffffff] border border-[#ebebeb] rounded-lg p-3 placeholder-[#a1a1a1] focus:outline-none focus:border-[#171717] transition-colors resize-none"
        />
      </div>

      {/* Status banner when processing or on error */}
      {stage === 'error' && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2.5 text-red-800 text-xs">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">Visualization Failed</span>
            <span>{statusMessage}</span>
          </div>
        </div>
      )}

      {isProcessing && (
        <div className="p-4 bg-[#fafafa] border border-[#ebebeb] rounded-lg flex items-center gap-3 anim-pulse-glow">
          <Loader2 className="w-5 h-5 text-[#0070f3] animate-spin shrink-0" />
          <div className="flex flex-col">
            <span className="text-xs font-medium text-[#171717]">
              {statusMessage || 'AI Engine is processing...'}
            </span>
            <span className="text-[11px] text-[#8f8f8f]">
              Synthesizing floor perspective, shadows, and fabric reflectance...
            </span>
          </div>
        </div>
      )}

      {/* Visualizer Trigger Button (per user request: "And there will be an button 'Visualizer'") */}
      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#ebebeb]">
        <div className="text-xs text-[#8f8f8f] flex items-center gap-2">
          <span>Active Config:</span>
          <span className="font-medium text-[#171717]">
            {selectedSofa ? selectedSofa.name : 'No sofa'} in {roomImage ? roomImage.name : 'No room'}
          </span>
        </div>

        <button
          onClick={runVisualizer}
          disabled={isProcessing || !roomImage || !selectedSofa}
          className="btn-pill-primary w-full sm:w-auto px-8 py-3 text-base shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Rendering Visualizer...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Visualizer</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
