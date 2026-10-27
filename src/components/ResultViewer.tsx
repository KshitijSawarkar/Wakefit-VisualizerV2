'use client';

import React, { useState } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { Download, RefreshCw, Code2, Sparkles, Check, ArrowLeft } from 'lucide-react';

export const ResultViewer: React.FC = () => {
  const { mode, roomImage, selectedSofa, result, resetVisualizer, setViewResultDirectly } = useVisualizerStore();
  const [showPrompt, setShowPrompt] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  if (!result || !roomImage || !selectedSofa) return null;

  const isBed = mode === 'bed';
  const itemLabel = isBed ? 'Bed' : 'Sofa';

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(result.promptUsed);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = result.resultImageUrl;
    link.download = `${isBed ? 'bed' : 'sofa'}-visualization-${selectedSofa.name.toLowerCase().replace(/\s+/g, '-')}.jpg`;
    link.target = '_blank';
    link.click();
  };

  return (
    <div className="w-full hairline-card p-6 bg-white space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ebebeb] pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setViewResultDirectly(false)}
            className="btn-square-sm text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Adjust Settings</span>
          </button>
          <div>
            <h3 className="font-semibold text-lg text-[#171717] leading-tight">
              Visualization Result
            </h3>
            <p className="text-xs text-[#8f8f8f]">
              {selectedSofa.name} in {roomImage.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-[#8f8f8f] bg-[#fafafa] border border-[#ebebeb] px-2 py-1 rounded-[6px]">
            {result.isMock ? 'Simulated AI Composite' : 'OpenAI DALL-E 3 Render'} ({result.executionTimeMs}ms)
          </span>
        </div>
      </div>

      {/* Interactive Before & After Comparison Slider */}
      <div className="w-full">
        <BeforeAfterSlider
          beforeImage={roomImage.dataUrl}
          afterImage={result.resultImageUrl}
          beforeLabel="Original Room"
          afterLabel={`${selectedSofa.name}`}
        />
        <p className="text-center text-[11px] text-[#8f8f8f] mt-2">
          ← Drag the divider line horizontally to compare the before and after transformation →
        </p>
      </div>

      {/* Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#ebebeb]">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPrompt(!showPrompt)}
            className="btn-square-sm text-xs"
          >
            <Code2 className="w-3.5 h-3.5 text-[#0070f3]" />
            <span>{showPrompt ? 'Hide Prompt' : 'View AI Prompt'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewResultDirectly(false)}
            className="btn-pill-secondary text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Another {itemLabel}</span>
          </button>

          <button
            onClick={handleDownload}
            className="btn-pill-primary text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Visualization</span>
          </button>
        </div>
      </div>

      {/* AI Prompt Drawer */}
      {showPrompt && (
        <div className="p-4 rounded-lg bg-[#fafafa] border border-[#ebebeb] text-left">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono-eyebrow text-[#171717] text-[11px]">
              AI Diffusion Prompt
            </span>
            <button
              onClick={handleCopyPrompt}
              className="btn-square-sm text-[11px]"
            >
              {copiedPrompt ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <span>Copy Prompt</span>
              )}
            </button>
          </div>
          <p className="font-mono text-xs text-[#4d4d4d] leading-relaxed bg-white p-3 rounded border border-[#ebebeb] select-all">
            {result.promptUsed}
          </p>
        </div>
      )}
    </div>
  );
};
