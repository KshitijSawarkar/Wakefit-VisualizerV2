'use client';

import React, { useState, useEffect } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { RoomUploader } from './RoomUploader';
import { SofaSelector } from './SofaSelector';
import { ResultViewer } from './ResultViewer';
import {
  Home,
  Armchair,
  Bed,
  Sparkles,
  Loader2,
  AlertCircle,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';

export const VisualizerStudio: React.FC = () => {
  const {
    mode,
    setMode,
    roomImage,
    selectedSofa,
    result,
    viewResultDirectly,
    activeStep,
    setActiveStep,
    runVisualizer,
    stage,
    statusMessage
  } = useVisualizerStore();

  const [fakeProgress, setFakeProgress] = useState(15);

  const isBed = mode === 'bed';
  const itemLabel = isBed ? 'Bed' : 'Sofa';
  const isProcessing = stage !== 'idle' && stage !== 'success' && stage !== 'error';

  // Realistic progressive status steps when running AI visualizer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isProcessing) {
      setFakeProgress(15);
      interval = setInterval(() => {
        setFakeProgress((prev) => (prev < 90 ? prev + Math.floor(Math.random() * 12) + 5 : prev));
      }, 900);
    } else {
      setFakeProgress(100);
    }
    return () => clearInterval(interval);
  }, [isProcessing]);

  const getProgressStageLabel = (progress: number) => {
    if (progress < 30) return 'Analyzing room perspective & lighting direction...';
    if (progress < 60) return `Aligning 3D floor plane & ${itemLabel.toLowerCase()} volume scale...`;
    if (progress < 85) return 'Synthesizing ambient occlusion shadows & contact reflections...';
    return 'Compositing final high-resolution photorealistic render...';
  };

  return (
    <section id="studio" className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-8 py-6 sm:py-10">
      {/* If visualization result exists and user is viewing it */}
      {result && viewResultDirectly ? (
        <ResultViewer />
      ) : (
        <div className="space-y-6">
          {/* Integrated Mode Switcher & Step Navigation Bar (Tablet Responsive) */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#ebebeb] pb-4">
            {/* Step Navigation Tabs */}
            <div className="flex items-center gap-3 sm:gap-6 overflow-x-auto scrollbar-none pb-1 md:pb-0">
              {/* Step 1 Tab */}
              <button
                onClick={() => setActiveStep(1)}
                className={`flex items-center gap-2 pb-2 text-xs font-semibold border-b-2 transition-all cursor-pointer shrink-0 touch-manipulation ${activeStep === 1
                    ? 'border-[#171717] text-[#171717]'
                    : 'border-transparent text-[#8f8f8f] hover:text-[#171717]'
                  }`}
              >
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${activeStep === 1
                    ? 'bg-[#171717] text-white'
                    : roomImage
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#ebebeb] text-[#4d4d4d]'
                  }`}>
                  {roomImage ? '✓' : '1'}
                </div>
                <span>1. Select Room</span>
                {roomImage && (
                  <span className="text-[10px] text-emerald-600 font-mono hidden sm:inline">(Selected)</span>
                )}
              </button>

              {/* Step 2 Tab */}
              <button
                onClick={() => setActiveStep(2)}
                className={`flex items-center gap-2 pb-2 text-xs font-semibold border-b-2 transition-all cursor-pointer shrink-0 touch-manipulation ${activeStep === 2
                    ? 'border-[#171717] text-[#171717]'
                    : 'border-transparent text-[#8f8f8f] hover:text-[#171717]'
                  }`}
              >
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${activeStep === 2
                    ? 'bg-[#171717] text-white'
                    : selectedSofa
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#ebebeb] text-[#4d4d4d]'
                  }`}>
                  {selectedSofa ? '✓' : '2'}
                </div>
                <span>2. Choose {itemLabel}</span>
                {selectedSofa && (
                  <span className="text-[10px] text-emerald-600 font-mono hidden sm:inline">(Selected)</span>
                )}
              </button>
            </div>

            {/* Mode Toggle Pills & Result Trigger */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="inline-flex p-1 bg-[#f2f2f2] rounded-full border border-[#ebebeb]">
                <button
                  onClick={() => setMode('sofa')}
                  className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation ${mode === 'sofa'
                      ? 'bg-white text-[#171717] shadow-xs'
                      : 'text-[#8f8f8f] hover:text-[#171717]'
                    }`}
                >
                  <Armchair className="w-3.5 h-3.5" />
                  <span>Sofa Studio</span>
                </button>
                <button
                  onClick={() => setMode('bed')}
                  className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation ${mode === 'bed'
                      ? 'bg-white text-[#171717] shadow-xs'
                      : 'text-[#8f8f8f] hover:text-[#171717]'
                    }`}
                >
                  <Bed className="w-3.5 h-3.5" />
                  <span>Bed Studio</span>
                </button>
              </div>

              {result && (
                <button
                  onClick={() => useVisualizerStore.getState().setViewResultDirectly(true)}
                  className="btn-square-sm text-xs text-[#0070f3] touch-manipulation"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#0070f3]" />
                  <span className="hidden sm:inline">Previous Result</span>
                  <span className="sm:hidden">Result</span>
                </button>
              )}
            </div>
          </div>

          {/* Active Step Content */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Main Interactive Stage (Columns 1-7 on desktop, 12 on tablet) */}
            <div className="lg:col-span-7 space-y-6">
              {activeStep === 1 && (
                <div className="hairline-card p-5 sm:p-6 bg-white space-y-5">
                  <div className="flex items-center justify-between border-b border-[#ebebeb] pb-3">
                    <div>
                      <span className="font-mono-eyebrow text-[#0070f3] block mb-0.5">Stage 01</span>
                      <h3 className="font-semibold text-base text-[#171717]">
                        Upload or Select {isBed ? 'Bedroom' : 'Living Room'}
                      </h3>
                    </div>
                    <Home className="w-4 h-4 text-[#8f8f8f]" />
                  </div>

                  <RoomUploader />

                  <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-[#ebebeb] gap-3">
                    <span className="text-xs text-[#8f8f8f]">
                      {roomImage ? `Room selected: ${roomImage.name}` : 'Please upload or choose a room'}
                    </span>
                    <button
                      onClick={() => setActiveStep(2)}
                      disabled={!roomImage}
                      className="btn-pill-primary text-xs disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
                    >
                      <span>Next: Select {itemLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {activeStep === 2 && (
                <div className="hairline-card p-5 sm:p-6 bg-white space-y-5">
                  <div className="flex items-center justify-between border-b border-[#ebebeb] pb-3">
                    <div>
                      <span className="font-mono-eyebrow text-[#0070f3] block mb-0.5">Stage 02</span>
                      <h3 className="font-semibold text-base text-[#171717]">
                        Select or Upload {itemLabel}
                      </h3>
                    </div>
                    {isBed ? (
                      <Bed className="w-4 h-4 text-[#8f8f8f]" />
                    ) : (
                      <Armchair className="w-4 h-4 text-[#8f8f8f]" />
                    )}
                  </div>

                  <SofaSelector />

                  {/* Error Notification Banner */}
                  {stage === 'error' && (
                    <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2.5 text-red-800 text-xs">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold block">Visualization Notice</span>
                        <span>{statusMessage}</span>
                      </div>
                    </div>
                  )}

                  {/* Processing Status Banner with Multi-stage Progress */}
                  {isProcessing && (
                    <div className="p-5 bg-[#fafafa] border border-[#ebebeb] rounded-xl space-y-3 anim-pulse-glow">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <Loader2 className="w-4 h-4 text-[#0070f3] animate-spin shrink-0" />
                          <span className="text-xs font-semibold text-[#171717]">
                            {getProgressStageLabel(fakeProgress)}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-[#0070f3] font-semibold">
                          {fakeProgress}%
                        </span>
                      </div>

                      {/* Progress bar track */}
                      <div className="w-full h-1.5 bg-[#ebebeb] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#171717] rounded-full transition-all duration-500 ease-out"
                          style={{ width: `${fakeProgress}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[#8f8f8f]">
                        <span>OpenAI Spatial Vision Pipeline</span>
                        <span>Contact occlusion & lighting locked</span>
                      </div>
                    </div>
                  )}

                  {/* Action Bar with Primary "Visualizer" Button */}
                  <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-[#ebebeb] gap-3">
                    <button
                      onClick={() => setActiveStep(1)}
                      className="btn-square-sm text-xs py-2 touch-manipulation"
                    >
                      ← Back to Room
                    </button>

                    <button
                      onClick={runVisualizer}
                      disabled={isProcessing || !roomImage || !selectedSofa}
                      className="btn-pill-primary px-8 py-3 text-sm shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer touch-manipulation"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Generating Visualizer ({fakeProgress}%)...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-amber-300" />
                          <span>Generate Visualizer</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Live Session Summary Sidebar (Columns 8-12 on desktop) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="hairline-card p-5 bg-white space-y-4 lg:sticky lg:top-24">
                <span className="font-mono-eyebrow text-[#8f8f8f] block">
                  VISUALIZATION BLUEPRINT
                </span>

                {/* Selected Room Preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8f8f8f]">Target Room:</span>
                    <button
                      onClick={() => setActiveStep(1)}
                      className="text-[#0070f3] hover:underline font-medium text-[11px] touch-manipulation"
                    >
                      Change
                    </button>
                  </div>
                  {roomImage ? (
                    <div className="flex items-center gap-3 p-2.5 rounded-lg bg-[#fafafa] border border-[#ebebeb]">
                      <img
                        src={roomImage.dataUrl}
                        alt="Room"
                        className="w-16 h-12 object-cover rounded bg-neutral-200 shrink-0"
                      />
                      <div className="overflow-hidden">
                        <p className="text-xs font-semibold text-[#171717] truncate">
                          {roomImage.name}
                        </p>
                        <p className="text-[11px] text-[#8f8f8f]">
                          {roomImage.isDummyRoom
                            ? `Custom Color (${roomImage.roomColor?.name || 'Studio Room'})`
                            : roomImage.isSample
                              ? 'Curated Sample Room'
                              : 'Custom Uploaded Photo'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => setActiveStep(1)}
                      className="p-3 rounded-lg bg-neutral-50 border border-dashed border-[#ebebeb] text-xs text-[#8f8f8f] text-center cursor-pointer hover:border-[#8f8f8f] touch-manipulation"
                    >
                      + Click to choose a room photo
                    </div>
                  )}
                </div>

                {/* Selected Furniture Preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8f8f8f]">Selected {itemLabel}:</span>
                    <button
                      onClick={() => setActiveStep(2)}
                      className="text-[#0070f3] hover:underline font-medium text-[11px] touch-manipulation"
                    >
                      Change
                    </button>
                  </div>
                  {selectedSofa ? (
                    <div className="flex items-center gap-3 p-2.5 rounded-lg bg-[#fafafa] border border-[#ebebeb]">
                      <img
                        src={selectedSofa.selectedVariant?.cutoutImage || selectedSofa.imageUrl}
                        alt={itemLabel}
                        className="w-16 h-12 object-cover rounded bg-neutral-200 shrink-0"
                      />
                      <div className="overflow-hidden">
                        <p className="text-xs font-semibold text-[#171717] truncate">
                          {selectedSofa.name}
                        </p>
                        <p className="text-[11px] text-[#8f8f8f] truncate font-mono">
                          {selectedSofa.dimensions} • {selectedSofa.price}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => setActiveStep(2)}
                      className="p-3 rounded-lg bg-neutral-50 border border-dashed border-[#ebebeb] text-xs text-[#8f8f8f] text-center cursor-pointer hover:border-[#8f8f8f] touch-manipulation"
                    >
                      + Click to select a {itemLabel.toLowerCase()}
                    </div>
                  )}
                </div>

                {/* Quality Guarantee */}
                <div className="pt-3 border-t border-[#ebebeb] flex items-center gap-2 text-[11px] text-[#4d4d4d]">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Room geometry, perspective & lighting 100% preserved</span>
                </div>

                {/* Ready to generate trigger */}
                {roomImage && selectedSofa && (
                  <button
                    onClick={runVisualizer}
                    disabled={isProcessing}
                    className="btn-pill-primary w-full text-sm mt-3 py-3 shadow-md disabled:opacity-50 cursor-pointer touch-manipulation"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Generating Visualizer ({fakeProgress}%)...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>Generate Visualizer</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Tablet & Mobile Floating Action Bar for effortless generation */}
          {activeStep === 2 && roomImage && selectedSofa && !isProcessing && (
            <div className="lg:hidden fixed bottom-4 inset-x-4 z-40 max-w-lg mx-auto bg-white/95 backdrop-blur-md p-3 rounded-2xl border border-[#171717]/15 shadow-2xl flex items-center justify-between gap-3 animate-in slide-in-from-bottom duration-300">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-[#ebebeb] shrink-0 bg-neutral-100">
                  <img
                    src={selectedSofa.selectedVariant?.cutoutImage || selectedSofa.imageUrl}
                    alt={selectedSofa.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#171717] truncate leading-tight">
                    {selectedSofa.name}
                  </p>
                  <p className="text-[11px] font-mono font-bold text-[#171717]">
                    {selectedSofa.price}
                  </p>
                </div>
              </div>

              <button
                onClick={runVisualizer}
                className="btn-pill-primary px-5 py-2.5 text-xs font-semibold shadow-md shrink-0 flex items-center gap-1.5 cursor-pointer touch-manipulation"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Visualize Room</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
