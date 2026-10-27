'use client';

import React, { useState } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { Download, RefreshCw, Code2, Sparkles, Check, ArrowLeft, Wand2, ShieldCheck, Share2 } from 'lucide-react';

export const ResultViewer: React.FC = () => {
  const { mode, roomImage, selectedSofa, result, resetVisualizer, setViewResultDirectly } = useVisualizerStore();
  const [showPrompt, setShowPrompt] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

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
    link.download = `wakefit-${isBed ? 'bed' : 'sofa'}-staging-${selectedSofa.name.toLowerCase().replace(/\s+/g, '-')}.jpg`;
    link.target = '_blank';
    link.click();
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `Wakefit ${itemLabel} Staging Visualization`,
        text: `Check out how this ${selectedSofa.name} looks in the room with AI staging!`,
        url: window.location.href
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  };

  return (
    <div className="w-full hairline-card p-5 sm:p-7 bg-white space-y-6 shadow-sm">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ebebeb] pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setViewResultDirectly(false)}
            className="btn-square-sm text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Adjust Selection</span>
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-lg text-[#171717] leading-tight">
                Photorealistic Staging Result
              </h3>
              <span className="font-mono-eyebrow text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-[4px]">
                Preserved 1:1
              </span>
            </div>
            <p className="text-xs text-[#8f8f8f]">
              {selectedSofa.name} staged in {roomImage.name}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono text-[#4d4d4d] bg-[#fafafa] border border-[#ebebeb] px-2.5 py-1 rounded-[6px]">
            {result.isMock ? 'Simulated Spatial Composite' : 'OpenAI DALL-E 3'} • {result.executionTimeMs}ms
          </span>
          <button
            onClick={handleShare}
            className="btn-square-sm text-xs"
            title="Share staging link"
          >
            <Share2 className="w-3.5 h-3.5 text-[#4d4d4d]" />
            <span className="hidden sm:inline">{copiedShare ? 'Copied Link' : 'Share'}</span>
          </button>
        </div>
      </div>

      {/* Aesthetic Decor Enhancement Banner */}
      <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between gap-3 text-xs text-emerald-900">
        <div className="flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            <strong>Tasteful Interior Styling:</strong> Ambient decor harmonized with original walls, flooring, and lighting.
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[10px] text-emerald-700 bg-white/80 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
          <ShieldCheck className="w-3 h-3 text-emerald-600" />
          <span>Room Geometry Invariant</span>
        </div>
      </div>

      {/* Interactive Before & After Comparison Slider */}
      <div className="w-full">
        <BeforeAfterSlider
          beforeImage={roomImage.dataUrl}
          afterImage={result.resultImageUrl}
          beforeLabel="Original Room"
          afterLabel={`Staged: ${selectedSofa.name}`}
        />
        <p className="text-center text-[11px] text-[#8f8f8f] mt-2">
          ← Drag the vertical divider or use ← / → arrow keys to inspect the seamless spatial integration →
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
            <span>{showPrompt ? 'Hide AI Prompt' : 'Inspect AI Prompt'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setViewResultDirectly(false)}
            className="btn-pill-secondary text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Stage Another {itemLabel}</span>
          </button>

          <button
            onClick={handleDownload}
            className="btn-pill-primary text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download High-Res Render</span>
          </button>
        </div>
      </div>

      {/* AI Prompt Drawer */}
      {showPrompt && (
        <div className="p-4 rounded-xl bg-[#fafafa] border border-[#ebebeb] text-left space-y-2 animate-in fade-in duration-200">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <span className="font-mono-eyebrow text-[#171717] text-[11px]">
                OpenAI Spatial Invariance Prompt
              </span>
              <span className="text-[10px] text-emerald-600 font-mono bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Aesthetics Enhanced
              </span>
            </div>
            <button
              onClick={handleCopyPrompt}
              className="btn-square-sm text-[11px]"
            >
              {copiedPrompt ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span>Copied Prompt</span>
                </>
              ) : (
                <span>Copy Prompt</span>
              )}
            </button>
          </div>
          <pre className="font-mono text-xs text-[#4d4d4d] leading-relaxed bg-white p-3.5 rounded-lg border border-[#ebebeb] select-all whitespace-pre-wrap max-h-60 overflow-y-auto">
            {result.promptUsed}
          </pre>
        </div>
      )}
    </div>
  );
};

