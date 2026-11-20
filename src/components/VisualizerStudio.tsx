'use client';

import React, { useState, useEffect } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { RoomUploader } from './RoomUploader';
import { SofaSelector } from './SofaSelector';
import { ResultViewer } from './ResultViewer';
import { GeneratingLoadingScreen } from './GeneratingLoadingScreen';
import {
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

  // Differentiated Theme Styling for Bed (Imperial Purple) vs Sofa (Sunset Amber)
  const theme = isBed ? {
    primaryColor: '#502880',
    primaryText: 'text-[#502880]',
    primaryBg: 'bg-[#502880]',
    primaryHoverBg: 'hover:bg-[#381c5a]',
    primaryBorder: 'border-[#502880]',
    primaryRing: 'ring-[#502880]/30',
    softBg: 'bg-[#f5f2fb]',
    softBorder: 'border-[#ede7f6]',
    activeTab: 'border-[#502880] text-[#502880] font-bold',
    activeTabBorder: 'border-[#502880] text-[#502880]',
    stepBadge: 'bg-[#502880] text-white ring-2 ring-[#502880]/30',
    pulseBadge: 'bg-[#502880] text-white ring-2 ring-[#502880]/40',
    sidebarCard: 'border-[#ede7f6] shadow-[0_2px_12px_rgba(80,40,128,0.06)]',
    sidebarHeader: 'text-[#502880]',
    sidebarBadge: 'bg-[#f5f2fb] text-[#502880] border-[#ede7f6]',
    noticeBox: 'bg-[#f5f2fb] border-[#ede7f6] text-[#502880]',
    noticePill: 'bg-[#502880] text-white',
    btnPrimary: 'bg-[#502880] hover:bg-[#381c5a] text-white',
    btnClass: 'btn-wakefit-primary',
    btnSecondaryClass: 'btn-wakefit-secondary',
    btnNext: 'bg-[#502880] hover:bg-[#381c5a] text-white ring-4 ring-[#502880]/25 ring-offset-2 border-2 border-[#502880] shadow-purple-900/25',
    btnGenerate: 'bg-[#502880] hover:bg-[#381c5a] text-white ring-1 ring-purple-300/40',
    btnFloating: 'bg-[#502880] hover:bg-[#381c5a] text-white',
    sparkleColor: 'text-purple-300',
    cardBorder: 'border-[#ede7f6]',
    cardTint: 'bg-[#faf8fd]',
    nextBadge: 'bg-[#f87614] text-white',
    accentColor: '#502880',
    studioName: 'WAKEFIT BEDROOM STUDIO',
    iconColor: 'text-[#502880]',
    progressGradient: 'from-[#502880] via-[#7c3aed] to-[#a855f7]',
  } : {
    primaryColor: '#ea580c',
    primaryText: 'text-[#ea580c]',
    primaryBg: 'bg-[#ea580c]',
    primaryHoverBg: 'hover:bg-[#c2410c]',
    primaryBorder: 'border-[#ea580c]',
    primaryRing: 'ring-[#ea580c]/30',
    softBg: 'bg-[#fff7ed]',
    softBorder: 'border-[#fed7aa]',
    activeTab: 'border-[#ea580c] text-[#ea580c] font-bold',
    activeTabBorder: 'border-[#ea580c] text-[#ea580c]',
    stepBadge: 'bg-[#ea580c] text-white ring-2 ring-[#ea580c]/30',
    pulseBadge: 'bg-[#ea580c] text-white ring-2 ring-[#ea580c]/40',
    sidebarCard: 'border-[#fed7aa] shadow-[0_2px_12px_rgba(234,88,12,0.06)]',
    sidebarHeader: 'text-[#ea580c]',
    sidebarBadge: 'bg-[#fff7ed] text-[#ea580c] border-[#fed7aa]',
    noticeBox: 'bg-[#fff7ed] border-[#fed7aa] text-[#ea580c]',
    noticePill: 'bg-[#ea580c] text-white',
    btnPrimary: 'bg-[#ea580c] hover:bg-[#c2410c] text-white',
    btnClass: 'btn-wakefit-orange',
    btnSecondaryClass: 'btn-wakefit-sofa-secondary',
    btnNext: 'bg-[#ea580c] hover:bg-[#c2410c] text-white ring-4 ring-[#ea580c]/25 ring-offset-2 border-2 border-[#ea580c] shadow-orange-900/25',
    btnGenerate: 'bg-[#ea580c] hover:bg-[#c2410c] text-white ring-1 ring-orange-300/40',
    btnFloating: 'bg-[#ea580c] hover:bg-[#c2410c] text-white',
    sparkleColor: 'text-amber-300',
    cardBorder: 'border-[#fed7aa]',
    cardTint: 'bg-[#fffaf5]',
    nextBadge: 'bg-[#502880] text-white',
    accentColor: '#ea580c',
    studioName: 'WAKEFIT LIVING ROOM STUDIO',
    iconColor: 'text-[#ea580c]',
    progressGradient: 'from-[#c2410c] via-[#ea580c] to-[#f59e0b]',
  };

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

  const handleGenerateClick = () => {
    const el = document.getElementById('studio');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
    runVisualizer();
  };

  return (
    <section id="studio" className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-8 py-6 sm:py-10">
      {/* 1. Loading Page Screen while image is being generated */}
      {isProcessing ? (
        <GeneratingLoadingScreen progress={fakeProgress} />
      ) : result && viewResultDirectly ? (
        /* 2. Visualizer Result Viewer when synthesis is complete */
        <ResultViewer />
      ) : (
        /* 3. Interactive Studio Configuration & Staging Form */
        <div className="space-y-6">
          {/* Integrated Mode Switcher & Step Navigation Bar (Tablet Responsive) */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#e9ecef] pb-4">
            {/* Step Navigation Tabs */}
            <div className="flex items-center gap-3 sm:gap-6 overflow-x-auto scrollbar-none pb-1 md:pb-0">
              {/* Step 1 Tab */}
              <button
                onClick={() => setActiveStep(1)}
                className={`flex items-center gap-2 pb-2 text-xs font-semibold border-b-2 transition-all cursor-pointer shrink-0 touch-manipulation ${
                  activeStep === 1
                    ? theme.activeTab
                    : 'border-transparent text-[#8f8f8f] hover:text-[#171717]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-colors ${
                    activeStep === 1
                      ? theme.stepBadge
                      : roomImage
                        ? 'bg-emerald-600 text-white'
                        : `${theme.softBg} ${theme.primaryText}`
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
                    ? theme.activeTab
                    : 'border-transparent text-[#8f8f8f] hover:text-[#171717]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-colors ${
                    activeStep === 2
                      ? theme.stepBadge
                      : roomImage && activeStep === 1
                        ? `${theme.pulseBadge} animate-pulse`
                        : selectedSofa
                          ? 'bg-emerald-600 text-white'
                          : `${theme.softBg} ${theme.primaryText}`
                    }`}
                >
                  {selectedSofa ? '✓' : '2'}
                </div>
                <span>2. Select {itemLabel}</span>
                {roomImage && activeStep === 1 ? (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full text-white animate-pulse shadow-xs hidden sm:inline ${theme.primaryBg}`}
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
              <div className={`inline-flex p-1 rounded-full border transition-colors ${isBed ? 'bg-[#f5f2fb] border-[#ede7f6]' : 'bg-[#fff7ed] border-[#fed7aa]'
                }`}>
                <button
                  onClick={() => setMode('sofa')}
                  className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation ${
                    !isBed
                      ? 'bg-[#ea580c] text-white shadow-xs font-semibold'
                      : 'text-[#8f8f8f] hover:text-[#171717]'
                  }`}
                >
                  <Armchair className={`w-3.5 h-3.5 ${!isBed ? 'text-amber-200' : 'text-[#8f8f8f]'}`} />
                  <span>Sofa Studio</span>
                </button>
                <button
                  onClick={() => setMode('bed')}
                  className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation ${
                    isBed
                      ? 'bg-[#502880] text-white shadow-xs font-semibold'
                      : 'text-[#8f8f8f] hover:text-[#171717]'
                  }`}
                >
                  <Bed className={`w-3.5 h-3.5 ${isBed ? 'text-purple-200' : 'text-[#8f8f8f]'}`} />
                  <span>Bed Studio</span>
                </button>
              </div>

              {result && (
                <button
                  onClick={() => useVisualizerStore.getState().setViewResultDirectly(true)}
                  className={`text-xs border bg-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-medium transition-colors cursor-pointer touch-manipulation shadow-2xs ${isBed
                      ? 'text-[#502880] border-[#ede7f6] hover:bg-[#f5f2fb]'
                      : 'text-[#ea580c] border-[#fed7aa] hover:bg-[#fff7ed]'
                    }`}
                >
                  <Sparkles className={`w-3.5 h-3.5 ${theme.iconColor}`} />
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 relative">
            {/* Main Interactive Stage (Columns 1-8 on desktop - Scrollable with Big Room) */}
            <div className="lg:col-span-8 xl:col-span-8 2xl:col-span-9 space-y-6 min-w-0">
              {activeStep === 1 && (
                <div className={`hairline-card p-5 sm:p-6 bg-white space-y-5 rounded-2xl border shadow-sm transition-all ${theme.cardBorder}`}>
                  <div className="flex items-center justify-between border-b border-[#e9ecef] pb-3">
                    <div>
                      <span className={`font-mono-eyebrow block mb-0.5 font-bold ${theme.primaryText}`}>
                        {theme.studioName} • STAGE 01
                      </span>
                      <h3 className="font-bold text-base text-[#101137]">
                        Upload or Select {isBed ? 'Bedroom Sanctuary' : 'Living Room Space'}
                      </h3>
                      <p className="text-xs text-[#737373] mt-0.5">
                        {isBed
                          ? 'Capture your master suite or pick a calming bedroom preset with balanced bedside lighting.'
                          : 'Capture your living space or pick a sunlit salon preset with natural architectural lighting.'}
                      </p>
                    </div>
                    {isBed ? (
                      <div className="w-8 h-8 rounded-full bg-[#f5f2fb] border border-[#ede7f6] flex items-center justify-center shrink-0">
                        <Moon className="w-4 h-4 text-[#502880]" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#fff7ed] border border-[#fed7aa] flex items-center justify-center shrink-0">
                        <Sun className="w-4 h-4 text-[#ea580c]" />
                      </div>
                    )}
                  </div>

                  <RoomUploader />

                  {/* Stage 01 Footer with Highlighted Next Button */}
                  <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-[#e9ecef] gap-3">
                    <span className="text-xs text-[#737373]">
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
                      className={`text-xs disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation cursor-pointer flex items-center justify-center gap-2 py-2.5 px-6 font-semibold rounded-full transition-all ${roomImage
                        ? `${theme.primaryBg} ${theme.primaryHoverBg} text-white ring-4 ${theme.primaryRing} ring-offset-2 border ${theme.primaryBorder} shadow-md scale-[1.02]`
                        : 'bg-neutral-200 text-neutral-500'
                        }`}
                    >
                      {isBed ? (
                        <>
                          <Bed className="w-3.5 h-3.5 text-amber-300" />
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
                <div className={`hairline-card p-5 sm:p-6 bg-white space-y-5 rounded-2xl border shadow-sm transition-all ${theme.cardBorder}`}>
                  <div className="flex items-center justify-between border-b border-[#e9ecef] pb-3">
                    <div>
                      <span className={`font-mono-eyebrow block mb-0.5 font-bold ${theme.primaryText}`}>
                        {theme.studioName} • STAGE 02
                      </span>
                      <h3 className="font-bold text-base text-[#101137]">
                        Select or Upload {isBed ? 'Bed & Headboard Style' : 'Sofa & Fabric Style'}
                      </h3>
                      <p className="text-xs text-[#737373] mt-0.5">
                        {isBed
                          ? 'Filter by bed size (Queen, King), storage type, and plush fabric finishes.'
                          : 'Filter by seater variant (1, 2, 3 seater, L-shape), fabric texture, and colorway.'}
                      </p>
                    </div>
                    {isBed ? (
                      <div className="w-8 h-8 rounded-full bg-[#f5f2fb] border border-[#ede7f6] flex items-center justify-center shrink-0">
                        <Bed className="w-4 h-4 text-[#502880]" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#fff7ed] border border-[#fed7aa] flex items-center justify-center shrink-0">
                        <Armchair className="w-4 h-4 text-[#ea580c]" />
                      </div>
                    )}
                  </div>

                  {/* Top Action & Immediate Generate Bar (Always visible upfront without any scrolling) */}
                  <div className={`p-3.5 sm:p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 shadow-xs transition-all ${theme.softBg} ${theme.cardBorder}`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        onClick={() => setActiveStep(1)}
                        className={`px-3 py-1.5 rounded-lg border bg-white text-xs font-semibold touch-manipulation cursor-pointer transition-colors shadow-2xs ${
                          isBed
                            ? 'border-[#ede7f6] text-[#502880] hover:bg-[#f5f2fb]'
                            : 'border-[#fed7aa] text-[#ea580c] hover:bg-[#fff7ed]'
                        }`}
                      >
                        ← Back to {isBed ? 'Bedroom' : 'Living Room'}
                      </button>
                      {selectedSofa ? (
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-white border border-[#ebebeb] p-0.5 shrink-0 overflow-hidden flex items-center justify-center shadow-2xs">
                            <img
                              src={selectedSofa.selectedVariant?.cutoutImage || selectedSofa.imageUrl}
                              alt={selectedSofa.name}
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-[#101137] truncate">{selectedSofa.name}</span>
                              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded border bg-white ${theme.primaryText}`}>
                                {selectedSofa.selectedVariant?.attributes?.['Variant'] || selectedSofa.selectedVariant?.attributes?.['Size'] || 'Standard'}
                              </span>
                            </div>
                            <span className={`text-xs font-mono font-bold ${theme.primaryText}`}>{selectedSofa.price}</span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-[#737373] italic">Select a {isBed ? 'bed' : 'sofa'} below to visualize</span>
                      )}
                    </div>

                    {/* Prominent Instant Generate Button - Visible upfront without any scrolling */}
                    <button
                      onClick={handleGenerateClick}
                      disabled={isProcessing || !roomImage || !selectedSofa}
                      className={`btn-pill-primary px-6 py-2.5 text-xs sm:text-sm font-bold shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer touch-manipulation transition-all flex items-center gap-2 ${theme.btnPrimary}`}
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Rendering ({fakeProgress}%)...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className={`w-4 h-4 ${theme.sparkleColor}`} />
                          <span>Generate {isBed ? 'Bedroom' : 'Sofa'} Visualizer</span>
                        </>
                      )}
                    </button>
                  </div>

                  <SofaSelector />

                  {/* Processing Status Banner with Multi-stage Progress tailored to theme */}
                  {isProcessing && (
                    <div className={`p-5 rounded-xl space-y-3 anim-pulse-glow border transition-all ${isBed ? 'border-[#ede7f6] bg-[#f5f2fb]' : 'border-[#fed7aa] bg-[#fff7ed]'
                      }`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <Loader2 className={`w-4 h-4 animate-spin shrink-0 ${theme.primaryText}`} />
                          <span className="text-xs font-semibold text-[#101137]">
                            {getProgressStageLabel(fakeProgress)}
                          </span>
                        </div>
                        <span className={`font-mono text-xs font-bold ${theme.primaryText}`}>
                          {fakeProgress}%
                        </span>
                      </div>

                      {/* Progress bar track */}
                      <div className="w-full h-2 bg-[#e9ecef] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ease-out bg-gradient-to-r ${theme.progressGradient}`}
                          style={{ width: `${fakeProgress}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[#737373]">
                        <span>Wakefit Spatial Staging Pipeline</span>
                        <span>
                          {isBed
                            ? 'Headboard clearance & bedside lighting locked'
                            : 'Floor plane perspective & contact shadows locked'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* AI Generation Mode Indicator & Fast Switcher */}
                  <div className="p-2.5 rounded-xl bg-[#faf8fd] border border-[#ede7f6] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isMockMode ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`} />
                      <span className="font-semibold text-[#101137]">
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
                      className={`text-[11px] font-semibold underline cursor-pointer transition-colors ${isMockMode ? 'text-[#502880] hover:text-[#381c5a]' : 'text-[#737373] hover:text-[#101137]'
                        }`}
                    >
                      {isMockMode ? '⚡ Switch to Live OpenAI API →' : 'Switch to Zero-Cost Simulated Mode'}
                    </button>
                  </div>

                  {/* Action Bar with Primary "Visualizer" Button */}
                  <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-[#e9ecef] gap-3">
                    <button
                      onClick={() => setActiveStep(1)}
                      className={`px-4 py-2 rounded-lg border bg-white text-xs font-semibold touch-manipulation cursor-pointer transition-colors shadow-2xs ${isBed
                          ? 'border-[#ede7f6] text-[#502880] hover:bg-[#f5f2fb]'
                          : 'border-[#fed7aa] text-[#ea580c] hover:bg-[#fff7ed]'
                        }`}
                    >
                      ← Back to {isBed ? 'Bedroom' : 'Living Room'}
                    </button>

                    <button
                      onClick={handleGenerateClick}
                      disabled={isProcessing || !roomImage || !selectedSofa}
                      className={`btn-pill-primary px-8 py-3 text-sm shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer touch-manipulation transition-all ${theme.btnPrimary}`}
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Rendering {itemLabel} ({fakeProgress}%)...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles
                            className={`w-4 h-4 ${theme.sparkleColor}`}
                          />
                          <span>Generate {isBed ? 'Bedroom' : 'Sofa'} Visualizer</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Live Session Summary Sidebar (Columns 9-12 on desktop) - STATIONARY CONTROL DECK */}
            <div className="lg:col-span-4 xl:col-span-4 2xl:col-span-3 relative">
              <div className="lg:sticky lg:top-20 z-30 space-y-4">
                <div
                  className={`hairline-card p-4 sm:p-5 bg-white space-y-4 rounded-2xl border shadow-md lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto scrollbar-thin transition-all ${theme.sidebarCard}`}
                >
                <div className="flex items-center justify-between border-b border-[#ebebeb] pb-2.5">
                  <span
                    className={`font-mono-eyebrow font-bold block ${theme.sidebarHeader}`}
                  >
                    {isBed ? '🛏️ BEDROOM BLUEPRINT' : '🛋️ LIVING ROOM BLUEPRINT'}
                  </span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${theme.sidebarBadge}`}
                  >
                    Stationary View
                  </span>
                </div>

                {/* 1. Target Customer Room Preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#4d4d4d] uppercase text-[11px] tracking-wider">
                      Customer's {isBed ? 'Bedroom' : 'Living Space'}:
                    </span>
                    <button
                      onClick={() => setActiveStep(1)}
                      className={`hover:underline font-bold text-[11px] touch-manipulation cursor-pointer ${theme.primaryText}`}
                    >
                      Change Room ↺
                    </button>
                  </div>
                  {roomImage ? (
                    <div className={`p-2 rounded-xl border space-y-2 ${theme.cardTint} ${theme.cardBorder}`}>
                      <div className="relative aspect-16/9 w-full rounded-lg overflow-hidden bg-neutral-100 shadow-2xs">
                        <img
                          src={roomImage.dataUrl}
                          alt="Room"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1.5 left-1.5 bg-black/70 backdrop-blur-md text-white text-[10px] px-2 py-0.5 rounded font-medium">
                          {roomImage.isDummyRoom
                            ? `Studio (${roomImage.roomColor?.name || 'Custom Color'})`
                            : roomImage.isSample
                              ? isBed ? 'Curated Bedroom' : 'Curated Living Room'
                              : 'Customer Photo'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between px-1">
                        <p className="text-xs font-bold text-[#101137] truncate max-w-[180px]">
                          {roomImage.name}
                        </p>
                        <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Ready
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => setActiveStep(1)}
                      className={`p-4 rounded-xl border border-dashed text-xs text-[#737373] text-center cursor-pointer touch-manipulation transition-colors ${isBed
                          ? 'bg-[#faf8fd] border-[#d8cfe8] hover:border-[#502880]'
                          : 'bg-[#fffaf5] border-[#fed7aa] hover:border-[#ea580c]'
                        }`}
                    >
                      + Choose a {isBed ? 'bedroom photo' : 'living room photo'}
                    </div>
                  )}
                </div>

                {/* 2. Selected Furniture Preview with Live Cutout */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#4d4d4d] uppercase text-[11px] tracking-wider">
                      Selected {itemLabel}:
                    </span>
                    {selectedSofa && (
                      <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded-full border ${theme.sidebarBadge}`}>
                        {selectedSofa.selectedVariant?.attributes?.['Variant'] || selectedSofa.selectedVariant?.attributes?.['Size'] || 'Standard'}
                      </span>
                    )}
                  </div>
                  {selectedSofa ? (
                    <div
                      className={`p-2.5 rounded-xl border space-y-2 transition-all ${theme.cardTint} ${theme.cardBorder}`}
                    >
                      <div className="relative aspect-16/10 w-full rounded-lg overflow-hidden bg-white border border-[#ebebeb] p-2 flex items-center justify-center shadow-2xs">
                        <img
                          src={selectedSofa.selectedVariant?.cutoutImage || selectedSofa.imageUrl}
                          alt={itemLabel}
                          className="max-h-full max-w-full object-contain transition-transform hover:scale-105 duration-300"
                        />
                        <span className="absolute top-1.5 right-1.5 text-[9px] font-bold bg-[#171717]/80 text-white px-1.5 py-0.5 rounded backdrop-blur-xs">
                          Live Selection
                        </span>
                      </div>
                      <div className="space-y-1 px-1">
                        <div className="flex items-start justify-between gap-1">
                          <h4 className="text-xs font-bold text-[#101137] leading-tight truncate">
                            {selectedSofa.name}
                          </h4>
                          <span className={`text-xs font-bold font-mono shrink-0 ${theme.primaryText}`}>
                            {selectedSofa.price}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-[#737373] pt-0.5">
                          <span className="truncate max-w-[140px] font-medium text-[#4d4d4d]">
                            {selectedSofa.fabric || selectedSofa.selectedVariant?.attributes?.['Fabric'] || 'Fabric'}
                          </span>
                          <span className="font-mono text-[10px]">
                            {selectedSofa.dimensions}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => setActiveStep(2)}
                      className={`p-4 rounded-xl border border-dashed text-xs text-[#737373] text-center cursor-pointer touch-manipulation transition-colors ${isBed
                          ? 'bg-[#faf8fd] border-[#d8cfe8] hover:border-[#502880]'
                          : 'bg-[#fffaf5] border-[#fed7aa] hover:border-[#ea580c]'
                        }`}
                    >
                      + Select a {itemLabel.toLowerCase()}
                    </div>
                  )}
                </div>

                {/* Quality Guarantee Tailored to Mode */}
                <div className="pt-3 border-t border-[#ebebeb] flex items-center gap-2 text-[11px] text-[#4d4d4d]">
                  <ShieldCheck
                    className={`w-3.5 h-3.5 shrink-0 ${theme.primaryText}`}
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
                          className={`flex items-center justify-between p-2.5 rounded-lg border text-xs font-semibold shadow-xs animate-in fade-in duration-200 ${theme.noticeBox}`}
                        >
                          <span className="flex items-center gap-2">
                            <span className={`w-2.5 h-2.5 rounded-full animate-ping shrink-0 ${theme.primaryBg}`} />
                            <span>Room Ready! Next, select your {itemLabel}:</span>
                          </span>
                          <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-bold ${theme.noticePill}`}>
                            Step 2
                          </span>
                        </div>

                        {/* Highly Highlighted Select Sofa / Bed Button */}
                        <button
                          onClick={() => setActiveStep(2)}
                          className={`w-full text-xs sm:text-sm py-3.5 px-4 rounded-full font-bold cursor-pointer touch-manipulation flex items-center justify-center gap-2 shadow-lg transition-all scale-[1.01] hover:scale-[1.03] active:scale-[0.99] ${theme.btnNext}`}
                        >
                          {isBed ? (
                            <>
                              <Bed className="w-4 h-4 text-purple-200" />
                              <span>Select Bed & Customize Variant</span>
                              <ArrowRight className="w-4 h-4 ml-auto" />
                            </>
                          ) : (
                            <>
                              <Armchair className="w-4 h-4 text-amber-200" />
                              <span>Select Sofa & Customize Variant</span>
                              <ArrowRight className="w-4 h-4 ml-auto" />
                            </>
                          )}
                        </button>

                        {/* Secondary Quick Direct Generate Button */}
                        {selectedSofa && (
                          <button
                            onClick={handleGenerateClick}
                            disabled={isProcessing}
                            className={`${theme.btnSecondaryClass} w-full text-xs py-2 shadow-2xs hover:shadow-xs flex items-center justify-center gap-1.5 cursor-pointer rounded-full transition-all`}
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
                                  className={`w-3.5 h-3.5 ${theme.primaryText}`}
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
                        {/* Primary Stationary Generate Button - Immediately at the top of the action group */}
                        <button
                          onClick={handleGenerateClick}
                          disabled={isProcessing || !selectedSofa}
                          className={`w-full text-sm py-3.5 rounded-full font-bold text-white shadow-lg disabled:opacity-50 cursor-pointer touch-manipulation flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] ${theme.btnGenerate}`}
                        >
                          {isProcessing ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Rendering {itemLabel} ({fakeProgress}%)...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles
                                className={`w-4 h-4 ${theme.sparkleColor}`}
                              />
                              <span>Generate {isBed ? 'Bedroom' : 'Sofa'} Visualizer</span>
                            </>
                          )}
                        </button>

                        {/* Sidebar Mode Toggle */}
                        <div className={`p-2 rounded-lg border flex items-center justify-between text-[11px] ${theme.cardTint} ${theme.cardBorder}`}>
                          <span className="flex items-center gap-1.5 font-medium text-[#101137]">
                            <span className={`w-2.5 h-2.5 rounded-full ${isMockMode ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`} />
                            <span>{isMockMode ? 'Simulated Studio' : 'Live OpenAI API'}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setMockMode(!isMockMode)}
                            className={`font-bold hover:underline cursor-pointer ${theme.primaryText}`}
                          >
                            {isMockMode ? 'Use Live API →' : 'Use Simulated'}
                          </button>
                        </div>

                        <button
                          onClick={() => setActiveStep(1)}
                          className={`w-full text-center text-xs text-[#737373] hover:${theme.primaryText} py-1 cursor-pointer transition-colors`}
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
        </div>

          {/* Tablet & Mobile Floating Action Bar for effortless generation */}
          {activeStep === 2 && roomImage && selectedSofa && !isProcessing && (
            <div className={`lg:hidden fixed bottom-4 inset-x-4 z-40 max-w-lg mx-auto bg-white/95 backdrop-blur-md p-3 rounded-2xl border shadow-2xl flex items-center justify-between gap-3 animate-in slide-in-from-bottom duration-300 ${theme.cardBorder}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`relative w-10 h-10 rounded-lg overflow-hidden border shrink-0 bg-neutral-100 ${theme.cardBorder}`}>
                  <img
                    src={selectedSofa.selectedVariant?.cutoutImage || selectedSofa.imageUrl}
                    alt={selectedSofa.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#101137] truncate leading-tight">
                    {selectedSofa.name}
                  </p>
                  <p className={`text-[11px] font-mono font-bold ${theme.primaryText}`}>
                    {selectedSofa.price}
                  </p>
                </div>
              </div>

              <button
                onClick={runVisualizer}
                className={`px-5 py-2.5 text-xs font-bold rounded-full text-white shadow-md shrink-0 flex items-center gap-1.5 cursor-pointer touch-manipulation transition-all ${theme.btnFloating}`}
              >
                <Sparkles className={`w-3.5 h-3.5 ${theme.sparkleColor}`} />
                <span>Visualize {isBed ? 'Bedroom' : 'Living Room'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
