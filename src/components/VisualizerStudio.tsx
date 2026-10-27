'use client';

import React from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { RoomUploader } from './RoomUploader';
import { SofaSelector } from './SofaSelector';
import { ResultViewer } from './ResultViewer';
import { Home, Armchair, Bed, Sparkles, Loader2, AlertCircle, ShieldCheck } from 'lucide-react';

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

  const isBed = mode === 'bed';
  const itemLabel = isBed ? 'Bed' : 'Sofa';
  const isProcessing = stage !== 'idle' && stage !== 'success' && stage !== 'error';

  return (
    <section id="studio" className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* If visualization result exists and user is viewing it */}
      {result && viewResultDirectly ? (
        <ResultViewer />
      ) : (
        <div className="space-y-8">
          {/* Primary Visualizer Mode Switcher Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#ebebeb]">
            <div className="inline-flex p-1 bg-[#f2f2f2] rounded-xl border border-[#ebebeb]">
              <button
                onClick={() => setMode('sofa')}
                className={`flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  mode === 'sofa'
                    ? 'bg-white text-[#171717] shadow-xs'
                    : 'text-[#8f8f8f] hover:text-[#171717]'
                }`}
              >
                <Armchair className="w-4 h-4" />
                <span>Sofa Visualizer</span>
              </button>
              <button
                onClick={() => setMode('bed')}
                className={`flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  mode === 'bed'
                    ? 'bg-white text-[#171717] shadow-xs'
                    : 'text-[#8f8f8f] hover:text-[#171717]'
                }`}
              >
                <Bed className="w-4 h-4" />
                <span>Bed Visualizer</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#8f8f8f]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-mono-eyebrow text-[11px] text-[#4d4d4d]">
                {isBed ? 'Bed Invariance Mode Active' : 'Sofa Invariance Mode Active'}
              </span>
            </div>
          </div>

          {/* Step Navigation Bar */}
          <div className="flex items-center justify-between border-b border-[#ebebeb] pb-4">
            <div className="flex items-center gap-2 sm:gap-6 overflow-x-auto scrollbar-none">
              {/* Step 1 Tab */}
              <button
                onClick={() => setActiveStep(1)}
                className={`flex items-center gap-2 pb-2 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
                  activeStep === 1
                    ? 'border-[#171717] text-[#171717]'
                    : 'border-transparent text-[#8f8f8f] hover:text-[#171717]'
                }`}
              >
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  activeStep === 1 ? 'bg-[#171717] text-white' : 'bg-[#ebebeb] text-[#4d4d4d]'
                }`}>
                  1
                </div>
                <span>1. Select Room</span>
                {roomImage && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                )}
              </button>

              {/* Step 2 Tab */}
              <button
                onClick={() => setActiveStep(2)}
                className={`flex items-center gap-2 pb-2 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
                  activeStep === 2
                    ? 'border-[#171717] text-[#171717]'
                    : 'border-transparent text-[#8f8f8f] hover:text-[#171717]'
                }`}
              >
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  activeStep === 2 ? 'bg-[#171717] text-white' : 'bg-[#ebebeb] text-[#4d4d4d]'
                }`}>
                  2
                </div>
                <span>2. Choose {itemLabel} & Visualize</span>
                {selectedSofa && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                )}
              </button>
            </div>

            {/* Quick jump to result if available */}
            {result && (
              <button
                onClick={() => useVisualizerStore.getState().setViewResultDirectly(true)}
                className="btn-square-sm text-xs text-[#0070f3]"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#0070f3]" />
                <span>View Previous Render</span>
              </button>
            )}
          </div>

          {/* Active Step Content */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Main Interactive Stage (Columns 1-7) */}
            <div className="lg:col-span-7 space-y-6">
              {activeStep === 1 && (
                <div className="hairline-card p-6 bg-white space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono-eyebrow text-[#0070f3] block mb-0.5">Step 1 of 2</span>
                      <h3 className="font-semibold text-base text-[#171717]">
                        Upload Customer Room
                      </h3>
                    </div>
                    <Home className="w-4 h-4 text-[#8f8f8f]" />
                  </div>
                  <RoomUploader />

                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => setActiveStep(2)}
                      className="btn-pill-primary text-xs"
                    >
                      Next: Choose {itemLabel} →
                    </button>
                  </div>
                </div>
              )}

              {activeStep === 2 && (
                <div className="hairline-card p-6 bg-white space-y-5">
                  <div className="flex items-center justify-between border-b border-[#ebebeb] pb-3">
                    <div>
                      <span className="font-mono-eyebrow text-[#0070f3] block mb-0.5">Step 2 of 2</span>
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

                  {/* Guaranteed Prompt Notice */}
                  <div className="p-3.5 rounded-lg bg-[#fafafa] border border-[#ebebeb] space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[#171717]">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="text-xs font-semibold">
                        Active AI Invariance Prompt ({isBed ? 'Bed Visualizer' : 'Sofa Visualizer'})
                      </span>
                    </div>
                    <p className="text-xs font-mono text-[#4d4d4d] bg-white p-2.5 rounded border border-[#ebebeb] line-clamp-3">
                      {isBed
                        ? '"You are a professional interior furniture visualization and photorealistic image-editing AI. Your task is to replace the existing Bed in the room shown in Image 1 with the exact Bed from Image 2. Enhance the aesthetics of the customer\'s uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded bed..."'
                        : '"You are a professional interior furniture visualization and photorealistic image-editing AI. Your task is to replace the existing sofa in the room shown in Image 1 with the exact sofa from Image 2. Enhance the aesthetics of the customer\'s uploaded room image by adding tasteful home decor and styling elements while preserving the original room and the exact appearance of the uploaded sofa..."'}
                    </p>
                  </div>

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

                  {/* Processing Status Banner */}
                  {isProcessing && (
                    <div className="p-4 bg-[#fafafa] border border-[#ebebeb] rounded-lg flex items-center gap-3 anim-pulse-glow">
                      <Loader2 className="w-5 h-5 text-[#0070f3] animate-spin shrink-0" />
                      <div className="flex flex-col">
                        <span className="text-xs font-medium text-[#171717]">
                          {statusMessage || 'Rendering composite image with OpenAI...'}
                        </span>
                        <span className="text-[11px] text-[#8f8f8f]">
                          Preserving original camera angle and room layout...
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Action Bar with Primary "Visualizer" Button */}
                  <div className="pt-4 flex items-center justify-between border-t border-[#ebebeb] gap-3">
                    <button
                      onClick={() => setActiveStep(1)}
                      className="btn-square-sm text-xs"
                    >
                      ← Back to Room
                    </button>

                    <button
                      onClick={runVisualizer}
                      disabled={isProcessing || !roomImage || !selectedSofa}
                      className="btn-pill-primary px-8 py-3 text-sm shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Generating Visualizer...</span>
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
              )}
            </div>

            {/* Live Session Summary Sidebar (Columns 8-12) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="hairline-card p-5 bg-white space-y-4 sticky top-24">
                <span className="font-mono-eyebrow text-[#8f8f8f] block">
                  VISUALIZATION BLUEPRINT
                </span>

                {/* Selected Room Preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8f8f8f]">Selected Room:</span>
                    <button
                      onClick={() => setActiveStep(1)}
                      className="text-[#0070f3] hover:underline font-medium text-[11px]"
                    >
                      Change
                    </button>
                  </div>
                  {roomImage ? (
                    <div className="flex items-center gap-3 p-2 rounded-lg bg-[#fafafa] border border-[#ebebeb]">
                      <img
                        src={roomImage.dataUrl}
                        alt="Room"
                        className="w-14 h-10 object-cover rounded bg-neutral-200"
                      />
                      <div className="overflow-hidden">
                        <p className="text-xs font-semibold text-[#171717] truncate">
                          {roomImage.name}
                        </p>
                        <p className="text-[11px] text-[#8f8f8f]">
                          {roomImage.isSample ? 'Sample Room' : 'Custom Upload'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-neutral-50 border border-dashed border-[#ebebeb] text-xs text-[#8f8f8f] text-center">
                      No room photo selected
                    </div>
                  )}
                </div>

                {/* Selected Furniture Preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8f8f8f]">Selected {itemLabel}:</span>
                    <button
                      onClick={() => setActiveStep(2)}
                      className="text-[#0070f3] hover:underline font-medium text-[11px]"
                    >
                      Change
                    </button>
                  </div>
                  {selectedSofa ? (
                    <div className="flex items-center gap-3 p-2 rounded-lg bg-[#fafafa] border border-[#ebebeb]">
                      <img
                        src={selectedSofa.imageUrl}
                        alt={itemLabel}
                        className="w-14 h-10 object-cover rounded bg-neutral-200"
                      />
                      <div className="overflow-hidden">
                        <p className="text-xs font-semibold text-[#171717] truncate">
                          {selectedSofa.name}
                        </p>
                        <p className="text-[11px] text-[#8f8f8f] truncate">
                          {selectedSofa.dimensions} • {selectedSofa.price}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-neutral-50 border border-dashed border-[#ebebeb] text-xs text-[#8f8f8f] text-center">
                      No {itemLabel.toLowerCase()} selected
                    </div>
                  )}
                </div>

                {/* Architectural Invariance Badges */}
                <div className="pt-2 border-t border-[#ebebeb] space-y-1.5">
                  <span className="font-mono-eyebrow text-[#171717] text-[10px] block">
                    INVARIANCE ENGINE
                  </span>
                  <div className="space-y-1 text-[11px] text-[#4d4d4d]">
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>Room layout & perspective unchanged</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>{itemLabel} color & design preserved</span>
                    </div>
                  </div>
                </div>

                {/* Ready to generate trigger */}
                {roomImage && selectedSofa && (
                  <button
                    onClick={runVisualizer}
                    disabled={isProcessing}
                    className="btn-pill-primary w-full text-sm mt-3 py-3 shadow-md disabled:opacity-50 cursor-pointer"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Generating Visualizer...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>Visualizer</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
