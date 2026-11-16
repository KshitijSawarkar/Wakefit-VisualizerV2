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
  Key,
  ExternalLink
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
    statusMessage,
    setMockMode,
    setSettingsOpen,
    userApiKey,
    isMockMode
  } = useVisualizerStore();

  const [fakeProgress, setFakeProgress] = useState(15);

  const isBed = mode === 'bed';
  const itemLabel = isBed ? 'Bed' : 'Sofa';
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

              {/* Step 2 Tab with Dynamic Highlight when Room is Selected */}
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
                      : roomImage && activeStep === 1
                        ? isBed
                          ? 'bg-indigo-600 text-white ring-2 ring-indigo-400 animate-pulse'
                          : 'bg-amber-500 text-white ring-2 ring-amber-400 animate-pulse'
                        : selectedSofa
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#ebebeb] text-[#4d4d4d]'
                  }`}
                >
                  {selectedSofa ? '✓' : '2'}
                </div>
                <span>2. Select {itemLabel}</span>
                {roomImage && activeStep === 1 ? (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full text-white animate-pulse shadow-xs hidden sm:inline ${
                      isBed ? 'bg-indigo-600' : 'bg-amber-600'
                    }`}
                  >
                    Next: Pick {itemLabel} →
                  </span>
                ) : selectedSofa ? (
                  <span className="text-[10px] text-emerald-600 font-mono hidden sm:inline">(Selected)</span>
                ) : null}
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

          {/* Universal Error & Balance Notification Banner */}
          {stage === 'error' && (
            <div className="p-4 sm:p-5 bg-red-50/95 border-2 border-red-300 rounded-2xl space-y-3.5 text-red-950 text-xs shadow-sm animate-in fade-in duration-200">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-red-100 flex items-center justify-center shrink-0 text-red-600 mt-0.5">
                  <AlertCircle className="w-4 h-4" />
                </div>
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-sm text-red-950">
                      OpenAI API Notification: Credential / Quota Issue
                    </span>
                    {userApiKey ? (
                      <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-red-200 text-red-900 font-semibold">
                        Key Active: {userApiKey.length > 10 ? `${userApiKey.slice(0, 7)}...${userApiKey.slice(-4)}` : 'Set'}
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-red-200 text-neutral-600">
                        Using Default Server Key
                      </span>
                    )}
                  </div>
                  <p className="text-red-900 leading-relaxed text-xs font-medium">
                    {statusMessage}
                  </p>

                  {(statusMessage.toLowerCase().includes('credit') || statusMessage.toLowerCase().includes('quota') || statusMessage.toLowerCase().includes('balance')) && (
                    <div className="bg-white/80 p-3 rounded-xl border border-red-200/80 space-y-1.5 text-[11px] text-red-900">
                      <span className="font-semibold text-red-950 block">Why this error appears even if you have $7 balance on OpenAI:</span>
                      <ul className="list-disc pl-4 space-y-1">
                        <li>
                          <strong>Project Limits:</strong> In OpenAI's new Project structure, individual Projects can have a $0 monthly budget limit. Check <a href="https://platform.openai.com/settings/organization/limits" target="_blank" rel="noopener noreferrer" className="underline font-bold text-red-950">platform.openai.com/settings/organization/limits</a>.
                        </li>
                        <li>
                          <strong>Organization Mismatch:</strong> Your $7 balance may belong to a different Organization than the one this API key was generated under. Check the top-left Organization selector at <a href="https://platform.openai.com/settings/organization/billing" target="_blank" rel="noopener noreferrer" className="underline font-bold text-red-950">platform.openai.com</a>.
                        </li>
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {/* Instant Solution Actions */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-red-200">
                <button
                  type="button"
                  onClick={() => {
                    setMockMode(true);
                    runVisualizer();
                  }}
                  className="btn-pill-primary bg-[#171717] hover:bg-black text-white text-xs px-4 py-2 flex items-center gap-2 shadow-sm cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span className="font-semibold">Switch to Simulated Studio (Zero Cost) & Generate Now</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="btn-square-sm text-xs px-3.5 py-2 text-red-950 hover:text-black border-red-300 hover:border-red-500 bg-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Key className="w-3.5 h-3.5 text-[#0070f3]" />
                  <span>Configure API Key in Settings</span>
                </button>

                <a
                  href="https://platform.openai.com/settings/organization/billing"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-800 hover:underline px-2 py-1 ml-auto"
                >
                  <span>OpenAI Prepaid Billing</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}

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

                  {/* Stage 01 Footer with Highlighted Next Button */}
                  <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-[#ebebeb] gap-3">
                    <span className="text-xs text-[#8f8f8f]">
                      {roomImage ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                          <span>Room selected: <strong>{roomImage.name}</strong></span>
                        </span>
                      ) : (
                        `Please upload or choose a ${isBed ? 'bedroom' : 'living room'}`
                      )}
                    </span>
                    <button
                      onClick={() => setActiveStep(2)}
                      disabled={!roomImage}
                      className={`text-xs disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation cursor-pointer flex items-center justify-center gap-2 py-2.5 px-6 font-semibold transition-all ${
                        roomImage
                          ? isBed
                            ? 'btn-pill-primary bg-[#1e1b4b] hover:bg-[#151238] ring-4 ring-indigo-400/40 ring-offset-2 border border-indigo-400 shadow-md scale-[1.02]'
                            : 'btn-pill-primary bg-[#171717] hover:bg-black ring-4 ring-amber-400/40 ring-offset-2 border border-amber-400 shadow-md scale-[1.02]'
                          : 'btn-pill-primary'
                      }`}
                    >
                      {isBed ? (
                        <>
                          <Bed className="w-3.5 h-3.5 text-indigo-300" />
                          <span>Next: Select Bed</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          <Armchair className="w-3.5 h-3.5 text-amber-300" />
                          <span>Next: Select Sofa</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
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

                  {/* AI Generation Mode Indicator & Fast Switcher */}
                  <div className="p-2.5 rounded-xl bg-[#fafafa] border border-[#ebebeb] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isMockMode ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`} />
                      <span className="font-semibold text-[#171717]">
                        Engine: {isMockMode ? 'Simulated Studio (Zero Cost)' : 'Live OpenAI API Model'}
                      </span>
                      {userApiKey && !isMockMode && (
                        <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 font-medium">
                          Key: ...{userApiKey.slice(-4)}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setMockMode(!isMockMode)}
                      className={`text-[11px] font-semibold underline cursor-pointer transition-colors ${
                        isMockMode ? 'text-[#0070f3] hover:text-blue-800' : 'text-[#8f8f8f] hover:text-[#171717]'
                      }`}
                    >
                      {isMockMode ? '⚡ Switch to Live OpenAI API →' : 'Switch to Zero-Cost Simulated Mode'}
                    </button>
                  </div>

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
                      <div className="overflow-hidden flex-1">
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

                {/* Selected Furniture Preview with Highlighted "Select Sofa / Bed" Button */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8f8f8f]">Selected {itemLabel}:</span>
                    <button
                      onClick={() => setActiveStep(2)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold border transition-all cursor-pointer shadow-xs ${
                        roomImage && activeStep === 1
                          ? isBed
                            ? 'bg-indigo-600 text-white border-indigo-700 animate-pulse ring-2 ring-indigo-300'
                            : 'bg-amber-500 text-white border-amber-600 animate-pulse ring-2 ring-amber-300'
                          : isBed
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                            : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                      }`}
                    >
                      {isBed ? (
                        <>
                          <Bed className="w-3 h-3 text-current" />
                          <span>Select Bed →</span>
                        </>
                      ) : (
                        <>
                          <Armchair className="w-3 h-3 text-current" />
                          <span>Select Sofa →</span>
                        </>
                      )}
                    </button>
                  </div>
                  {selectedSofa ? (
                    <div
                      onClick={() => setActiveStep(2)}
                      className={`group flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-all ${
                        roomImage && activeStep === 1
                          ? isBed
                            ? 'bg-indigo-50/50 border-indigo-400 ring-2 ring-indigo-300/60 shadow-xs'
                            : 'bg-amber-50/50 border-amber-400 ring-2 ring-amber-300/60 shadow-xs'
                          : isBed
                            ? 'bg-[#fafafa] border-[#ebebeb] hover:border-indigo-400'
                            : 'bg-[#fafafa] border-[#ebebeb] hover:border-amber-400'
                      }`}
                      title={`Click to choose or customize a different ${itemLabel.toLowerCase()}`}
                    >
                      <img
                        src={selectedSofa.selectedVariant?.cutoutImage || selectedSofa.imageUrl}
                        alt={itemLabel}
                        className="w-16 h-12 object-cover rounded bg-neutral-200 shrink-0 group-hover:scale-102 transition-transform"
                      />
                      <div className="overflow-hidden flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-xs font-semibold text-[#171717] truncate">
                            {selectedSofa.name}
                          </p>
                          <span
                            className={`text-[10px] font-bold ${
                              roomImage && activeStep === 1
                                ? isBed ? 'text-indigo-700 underline' : 'text-amber-800 underline'
                                : isBed ? 'text-indigo-600' : 'text-amber-700'
                            }`}
                          >
                            Customize →
                          </span>
                        </div>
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

                {/* ACTION GROUP: Highlighted Select Sofa/Bed Option + Direct Generate Option */}
                {roomImage && (
                  <div className="space-y-2.5 pt-2">
                    {/* When in Stage 1, present prominently highlighted "Select Sofa / Bed" CTA */}
                    {activeStep === 1 ? (
                      <>
                        {/* High-visibility Callout Notice above highlighted button */}
                        <div
                          className={`flex items-center justify-between p-2.5 rounded-lg border text-xs font-semibold shadow-xs animate-in fade-in duration-200 ${
                            isBed
                              ? 'bg-indigo-50/90 border-indigo-300 text-indigo-950'
                              : 'bg-amber-50/90 border-amber-300 text-amber-950'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className={`w-2.5 h-2.5 rounded-full animate-ping shrink-0 ${isBed ? 'bg-indigo-600' : 'bg-amber-600'}`} />
                            <span>Room Ready! Next, select your {itemLabel}:</span>
                          </span>
                          <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-bold ${
                            isBed ? 'bg-indigo-200 text-indigo-900' : 'bg-amber-200 text-amber-900'
                          }`}>
                            Step 2
                          </span>
                        </div>

                        {/* Highly Highlighted Select Sofa / Bed Button */}
                        <button
                          onClick={() => setActiveStep(2)}
                          className={`w-full text-xs sm:text-sm py-3.5 px-4 rounded-full font-bold cursor-pointer touch-manipulation flex items-center justify-center gap-2 shadow-lg transition-all scale-[1.01] hover:scale-[1.03] active:scale-[0.99] ${
                            isBed
                              ? 'bg-[#1e1b4b] hover:bg-[#151238] text-white ring-4 ring-indigo-400/40 ring-offset-2 border-2 border-indigo-400 shadow-indigo-500/25'
                              : 'bg-[#171717] hover:bg-black text-white ring-4 ring-amber-400/40 ring-offset-2 border-2 border-amber-400 shadow-amber-500/25'
                          }`}
                        >
                          {isBed ? (
                            <>
                              <Bed className="w-4 h-4 text-indigo-300" />
                              <span>Select Bed & Customize Variant</span>
                              <ArrowRight className="w-4 h-4 ml-auto" />
                            </>
                          ) : (
                            <>
                              <Armchair className="w-4 h-4 text-amber-300" />
                              <span>Select Sofa & Customize Variant</span>
                              <ArrowRight className="w-4 h-4 ml-auto" />
                            </>
                          )}
                        </button>

                        {/* Secondary Quick Direct Generate Button */}
                        {selectedSofa && (
                          <button
                            onClick={runVisualizer}
                            disabled={isProcessing}
                            className="btn-pill-secondary w-full text-xs py-2 shadow-2xs hover:shadow-xs flex items-center justify-center gap-1.5 cursor-pointer border border-[#ebebeb] hover:border-[#171717] transition-all opacity-85 hover:opacity-100"
                            title={`Directly render with currently selected ${selectedSofa.name}`}
                          >
                            {isProcessing ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Generating ({fakeProgress}%)...</span>
                              </>
                            ) : (
                              <>
                                <Sparkles
                                  className={`w-3.5 h-3.5 ${isBed ? 'text-indigo-600' : 'text-amber-600'}`}
                                />
                                <span className="text-[#4d4d4d] hover:text-[#171717] font-medium truncate max-w-[240px]">
                                  Or Directly Generate with {selectedSofa.name}
                                </span>
                              </>
                            )}
                          </button>
                        )}
                      </>
                    ) : (
                      /* When already in Stage 2 (Customizing Sofa/Bed), Primary CTA is Generate */
                      <>
                        {/* Sidebar Mode Toggle */}
                        <div className="p-2 rounded-lg bg-[#fafafa] border border-[#ebebeb] flex items-center justify-between text-[11px]">
                          <span className="flex items-center gap-1.5 font-medium text-[#171717]">
                            <span className={`w-2 h-2 rounded-full ${isMockMode ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`} />
                            <span>{isMockMode ? 'Simulated Studio' : 'Live OpenAI API'}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setMockMode(!isMockMode)}
                            className="font-bold text-[#0070f3] hover:underline cursor-pointer"
                          >
                            {isMockMode ? 'Use Live API →' : 'Use Simulated'}
                          </button>
                        </div>

                        <button
                          onClick={runVisualizer}
                          disabled={isProcessing || !selectedSofa}
                          className={`btn-pill-primary w-full text-sm py-3 shadow-md disabled:opacity-50 cursor-pointer touch-manipulation ${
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

                        <button
                          onClick={() => setActiveStep(1)}
                          className="w-full text-center text-xs text-[#8f8f8f] hover:text-[#171717] py-1 cursor-pointer transition-colors"
                        >
                          ← Change {isBed ? 'Bedroom' : 'Living Room'} Photo
                        </button>
                      </>
                    )}
                  </div>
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
