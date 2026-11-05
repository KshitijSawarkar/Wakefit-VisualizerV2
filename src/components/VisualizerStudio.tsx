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
  ArrowRight,
  Sun,
  Moon,
  CheckCircle2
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
  const spaceLabel = isBed ? 'Bedroom Sanctuary' : 'Living Room Space';
  const isProcessing = stage !== 'idle' && stage !== 'success' && stage !== 'error';

  // Realistic progressive status steps when running AI visualizer tailored to room type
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
    if (isBed) {
      if (progress < 30) return 'Analyzing bedroom geometry, wall depth & bedside lamp angles...';
      if (progress < 60) return 'Calibrating 3D floor plane with mattress scale & headboard height...';
      if (progress < 85) return 'Synthesizing acoustic fabric textures, linen drop & nightstand shadows...';
      return 'Compositing final high-resolution sleep sanctuary render...';
    } else {
      if (progress < 30) return 'Analyzing living room perspective, floorboards & daylight direction...';
      if (progress < 60) return 'Aligning 3D floor plane with modular sofa scale & seating depth...';
      if (progress < 85) return 'Synthesizing fabric weave, cushion contact shadows & coffee table occlusions...';
      return 'Compositing final high-resolution living room render...';
    }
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
                className={`flex items-center gap-2 pb-2 text-xs font-semibold border-b-2 transition-all cursor-pointer shrink-0 touch-manipulation ${
                  activeStep === 1
                    ? isBed
                      ? 'border-indigo-600 text-indigo-950 font-bold'
                      : 'border-amber-600 text-[#171717] font-bold'
                    : 'border-transparent text-[#8f8f8f] hover:text-[#171717]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-colors ${
                    activeStep === 1
                      ? isBed
                        ? 'bg-[#1e1b4b] text-white ring-2 ring-indigo-300'
                        : 'bg-[#171717] text-white ring-2 ring-amber-300'
                      : roomImage
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#ebebeb] text-[#4d4d4d]'
                  }`}
                >
                  {roomImage ? '✓' : '1'}
                </div>
                <span>1. Select {isBed ? 'Bedroom' : 'Living Room'}</span>
                {roomImage && (
                  <span className="text-[10px] text-emerald-600 font-mono hidden sm:inline">(Selected)</span>
                )}
              </button>

              {/* Step 2 Tab */}
              <button
                onClick={() => setActiveStep(2)}
                className={`flex items-center gap-2 pb-2 text-xs font-semibold border-b-2 transition-all cursor-pointer shrink-0 touch-manipulation ${
                  activeStep === 2
                    ? isBed
                      ? 'border-indigo-600 text-indigo-950 font-bold'
                      : 'border-amber-600 text-[#171717] font-bold'
                    : 'border-transparent text-[#8f8f8f] hover:text-[#171717]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-colors ${
                    activeStep === 2
                      ? isBed
                        ? 'bg-[#1e1b4b] text-white ring-2 ring-indigo-300'
                        : 'bg-[#171717] text-white ring-2 ring-amber-300'
                      : selectedSofa
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#ebebeb] text-[#4d4d4d]'
                  }`}
                >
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
                  className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation ${
                    !isBed
                      ? 'bg-[#171717] text-white shadow-xs font-semibold'
                      : 'text-[#8f8f8f] hover:text-[#171717]'
                  }`}
                >
                  <Armchair className={`w-3.5 h-3.5 ${!isBed ? 'text-amber-300' : 'text-[#8f8f8f]'}`} />
                  <span>Sofa Studio</span>
                </button>
                <button
                  onClick={() => setMode('bed')}
                  className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation ${
                    isBed
                      ? 'bg-[#1e1b4b] text-white shadow-xs font-semibold'
                      : 'text-[#8f8f8f] hover:text-[#171717]'
                  }`}
                >
                  <Bed className={`w-3.5 h-3.5 ${isBed ? 'text-indigo-300' : 'text-[#8f8f8f]'}`} />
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
                <div
                  className={`hairline-card p-5 sm:p-6 bg-white space-y-5 transition-all ${
                    isBed
                      ? 'border-indigo-100 shadow-[0_2px_12px_rgba(99,102,241,0.06)]'
                      : 'border-amber-100 shadow-[0_2px_12px_rgba(245,158,11,0.06)]'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-[#ebebeb] pb-3">
                    <div>
                      <span
                        className={`font-mono-eyebrow block mb-0.5 font-bold ${
                          isBed ? 'text-indigo-600' : 'text-amber-700'
                        }`}
                      >
                        {isBed ? 'BEDROOM SANCTUARY • STAGE 01' : 'LIVING ROOM LOUNGE • STAGE 01'}
                      </span>
                      <h3 className="font-semibold text-base text-[#171717]">
                        Upload or Select {isBed ? 'Bedroom Sanctuary' : 'Living Room Space'}
                      </h3>
                      <p className="text-xs text-[#8f8f8f] mt-0.5">
                        {isBed
                          ? 'Capture your master suite or pick a calming bedroom preset with balanced bedside lighting.'
                          : 'Capture your living space or pick a sunlit salon preset with natural architectural lighting.'}
                      </p>
                    </div>
                    {isBed ? (
                      <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                        <Moon className="w-4 h-4 text-indigo-600" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
                        <Sun className="w-4 h-4 text-amber-600" />
                      </div>
                    )}
                  </div>

                  <RoomUploader />

                  <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-[#ebebeb] gap-3">
                    <span className="text-xs text-[#8f8f8f]">
                      {roomImage ? `Room selected: ${roomImage.name}` : `Please upload or choose a ${isBed ? 'bedroom' : 'living room'}`}
                    </span>
                    <button
                      onClick={() => setActiveStep(2)}
                      disabled={!roomImage}
                      className={`text-xs disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation cursor-pointer ${
                        isBed ? 'btn-pill-primary bg-[#1e1b4b] hover:bg-[#151238]' : 'btn-pill-primary'
                      }`}
                    >
                      <span>Next: Select {itemLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {activeStep === 2 && (
                <div
                  className={`hairline-card p-5 sm:p-6 bg-white space-y-5 transition-all ${
                    isBed
                      ? 'border-indigo-100 shadow-[0_2px_12px_rgba(99,102,241,0.06)]'
                      : 'border-amber-100 shadow-[0_2px_12px_rgba(245,158,11,0.06)]'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-[#ebebeb] pb-3">
                    <div>
                      <span
                        className={`font-mono-eyebrow block mb-0.5 font-bold ${
                          isBed ? 'text-indigo-600' : 'text-amber-700'
                        }`}
                      >
                        {isBed ? 'BEDROOM SANCTUARY • STAGE 02' : 'LIVING ROOM LOUNGE • STAGE 02'}
                      </span>
                      <h3 className="font-semibold text-base text-[#171717]">
                        Select or Upload {isBed ? 'Bed & Headboard Style' : 'Sofa & Fabric Style'}
                      </h3>
                      <p className="text-xs text-[#8f8f8f] mt-0.5">
                        {isBed
                          ? 'Filter by bed size (Queen, King), storage type, and plush fabric finishes.'
                          : 'Filter by seater variant (1, 2, 3 seater, L-shape), fabric texture, and colorway.'}
                      </p>
                    </div>
                    {isBed ? (
                      <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                        <Bed className="w-4 h-4 text-indigo-600" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
                        <Armchair className="w-4 h-4 text-amber-600" />
                      </div>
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

                  {/* Processing Status Banner with Multi-stage Progress tailored to theme */}
                  {isProcessing && (
                    <div
                      className={`p-5 rounded-xl space-y-3 anim-pulse-glow border transition-all ${
                        isBed ? 'bg-indigo-50/40 border-indigo-200' : 'bg-amber-50/40 border-amber-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <Loader2
                            className={`w-4 h-4 animate-spin shrink-0 ${
                              isBed ? 'text-indigo-600' : 'text-amber-700'
                            }`}
                          />
                          <span className="text-xs font-semibold text-[#171717]">
                            {getProgressStageLabel(fakeProgress)}
                          </span>
                        </div>
                        <span
                          className={`font-mono text-xs font-bold ${
                            isBed ? 'text-indigo-700' : 'text-amber-800'
                          }`}
                        >
                          {fakeProgress}%
                        </span>
                      </div>

                      {/* Progress bar track */}
                      <div className="w-full h-2 bg-[#ebebeb] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ease-out ${
                            isBed
                              ? 'bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600'
                              : 'bg-gradient-to-r from-[#171717] via-amber-700 to-amber-600'
                          }`}
                          style={{ width: `${fakeProgress}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[#8f8f8f]">
                        <span>OpenAI Spatial Vision Pipeline</span>
                        <span>
                          {isBed
                            ? 'Headboard clearance & bedside lighting locked'
                            : 'Floor plane perspective & contact shadows locked'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Action Bar with Primary "Visualizer" Button */}
                  <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-[#ebebeb] gap-3">
                    <button
                      onClick={() => setActiveStep(1)}
                      className="btn-square-sm text-xs py-2 touch-manipulation cursor-pointer"
                    >
                      ← Back to {isBed ? 'Bedroom' : 'Living Room'}
                    </button>

                    <button
                      onClick={runVisualizer}
                      disabled={isProcessing || !roomImage || !selectedSofa}
                      className={`btn-pill-primary px-8 py-3 text-sm shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer touch-manipulation ${
                        isBed ? 'bg-[#1e1b4b] hover:bg-[#151238] ring-1 ring-indigo-400/30' : ''
                      }`}
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Rendering {itemLabel} ({fakeProgress}%)...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles
                            className={`w-4 h-4 ${isBed ? 'text-indigo-300' : 'text-amber-300'}`}
                          />
                          <span>Generate {isBed ? 'Bedroom' : 'Sofa'} Visualizer</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Live Session Summary Sidebar (Columns 8-12 on desktop) */}
            <div className="lg:col-span-5 space-y-4">
              <div
                className={`hairline-card p-5 bg-white space-y-4 lg:sticky lg:top-24 transition-all ${
                  isBed
                    ? 'border-indigo-100 shadow-[0_2px_12px_rgba(99,102,241,0.05)]'
                    : 'border-amber-100 shadow-[0_2px_12px_rgba(245,158,11,0.05)]'
                }`}
              >
                <div className="flex items-center justify-between border-b border-[#ebebeb] pb-2.5">
                  <span
                    className={`font-mono-eyebrow font-bold block ${
                      isBed ? 'text-indigo-700' : 'text-amber-800'
                    }`}
                  >
                    {isBed ? '🛏️ BEDROOM SANCTUARY BLUEPRINT' : '🛋️ LIVING ROOM SPATIAL BLUEPRINT'}
                  </span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                      isBed
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {isBed ? 'Sleep Studio' : 'Lounge Studio'}
                  </span>
                </div>

                {/* Selected Room Preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8f8f8f]">
                      Target {isBed ? 'Bedroom' : 'Living Space'}:
                    </span>
                    <button
                      onClick={() => setActiveStep(1)}
                      className={`hover:underline font-medium text-[11px] touch-manipulation cursor-pointer ${
                        isBed ? 'text-indigo-600' : 'text-amber-700'
                      }`}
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
                            ? `Interactive Studio (${roomImage.roomColor?.name || 'Custom Color'})`
                            : roomImage.isSample
                              ? isBed ? 'Curated Master Bedroom' : 'Curated Living Room'
                              : 'Custom Uploaded Photo'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => setActiveStep(1)}
                      className="p-3 rounded-lg bg-neutral-50 border border-dashed border-[#ebebeb] text-xs text-[#8f8f8f] text-center cursor-pointer hover:border-[#8f8f8f] touch-manipulation"
                    >
                      + Choose a {isBed ? 'bedroom photo' : 'living room photo'}
                    </div>
                  )}
                </div>

                {/* Selected Furniture Preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8f8f8f]">Selected {itemLabel}:</span>
                    <button
                      onClick={() => setActiveStep(2)}
                      className={`hover:underline font-medium text-[11px] touch-manipulation cursor-pointer ${
                        isBed ? 'text-indigo-600' : 'text-amber-700'
                      }`}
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
                      + Select a {itemLabel.toLowerCase()}
                    </div>
                  )}
                </div>

                {/* Quality Guarantee Tailored to Mode */}
                <div className="pt-3 border-t border-[#ebebeb] flex items-center gap-2 text-[11px] text-[#4d4d4d]">
                  <ShieldCheck
                    className={`w-3.5 h-3.5 shrink-0 ${isBed ? 'text-indigo-600' : 'text-amber-600'}`}
                  />
                  <span>
                    {isBed
                      ? 'Headboard scale, wall clearance & ambient shadow invariance guaranteed'
                      : 'Living room geometry, perspective & daylight direction 100% preserved'}
                  </span>
                </div>

                {/* Ready to generate trigger */}
                {roomImage && selectedSofa && (
                  <button
                    onClick={runVisualizer}
                    disabled={isProcessing}
                    className={`btn-pill-primary w-full text-sm mt-3 py-3 shadow-md disabled:opacity-50 cursor-pointer touch-manipulation ${
                      isBed ? 'bg-[#1e1b4b] hover:bg-[#151238] ring-1 ring-indigo-400/30' : ''
                    }`}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Rendering {itemLabel} ({fakeProgress}%)...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles
                          className={`w-4 h-4 ${isBed ? 'text-indigo-300' : 'text-amber-300'}`}
                        />
                        <span>Generate {isBed ? 'Bedroom' : 'Sofa'} Visualizer</span>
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
                className={`btn-pill-primary px-5 py-2.5 text-xs font-semibold shadow-md shrink-0 flex items-center gap-1.5 cursor-pointer touch-manipulation ${
                  isBed ? 'bg-[#1e1b4b]' : ''
                }`}
              >
                <Sparkles className={`w-3.5 h-3.5 ${isBed ? 'text-indigo-300' : 'text-amber-300'}`} />
                <span>Visualize {isBed ? 'Bedroom' : 'Living Room'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
