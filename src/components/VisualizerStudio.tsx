'use client';

import React, { useState, useEffect } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { RoomUploader } from './RoomUploader';
import { SofaSelector } from './SofaSelector';
import { ResultViewer } from './ResultViewer';
import { GeneratingLoadingScreen } from './GeneratingLoadingScreen';
import { analyticsTracker } from '@/services/analytics/analyticsTracker';
import { normalizeImageUrl } from '@/services/catalog/catalogService';
import {
  Armchair,
  Bed,
  Sparkles,
  Loader2,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Sun,
  Moon,
  Key,
  ExternalLink,
  Smartphone,
  ChevronDown,
  ChevronUp,
  Settings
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
    isMockMode,
    isAuthenticated,
    customerPhone,
    setAuthModalOpen
  } = useVisualizerStore();

  const [fakeProgress, setFakeProgress] = useState(15);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');
  const [isMobilePreviewExpanded, setIsMobilePreviewExpanded] = useState(false);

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

  // Sync customer analytics tracker with active category, step, and model
  useEffect(() => {
    analyticsTracker.setCategory(mode);
  }, [mode]);

  useEffect(() => {
    analyticsTracker.setFunnelStep(activeStep);
  }, [activeStep]);

  useEffect(() => {
    if (selectedSofa?.name) {
      analyticsTracker.setModel(selectedSofa.name);
    }
  }, [selectedSofa?.name]);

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

  const navigateToStep = (step: 1 | 2) => {
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    setActiveStep(step);
    setStatusAnnouncement(
      step === 1
        ? `Navigated to Step 1: Select ${isBed ? 'Bedroom' : 'Living Room'}`
        : `Navigated to Step 2: Select ${itemLabel}`
    );
    const el = document.getElementById('studio');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleGenerateClick = () => {
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    setStatusAnnouncement(`Starting 3D visualizer synthesis for ${itemLabel}...`);
    const el = document.getElementById('studio');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
    runVisualizer();
  };

  return (
    <section id="studio" className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 md:px-8 lg:px-8 py-3 sm:py-6 md:py-8 pb-12 lg:pb-10">
      {/* Screen Reader Live Region for Dynamic Announcements */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {statusAnnouncement}
      </div>

      {/* Mobile Verification Banner for Unauthenticated Customers */}
      {!isAuthenticated && (
        <div className="mb-6 p-4 rounded-xl border border-amber-200/90 bg-gradient-to-r from-amber-50/90 via-orange-50/70 to-amber-50/90 text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white border border-amber-300 flex items-center justify-center shrink-0 shadow-2xs">
              <Smartphone className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-xs sm:text-sm font-bold text-amber-950">
                  Customer Mobile Authentication Required
                </h4>
                <span className="text-[10px] font-mono font-bold bg-amber-200/80 text-amber-900 px-1.5 py-0.2 rounded">
                  REQUIRED
                </span>
              </div>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Verify your 10-digit mobile number to personalize your room visualizer, save custom designs, and unlock 3D AI spatial generation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="w-full sm:w-auto px-4 py-2 rounded-lg bg-[#171717] hover:bg-black text-white text-xs font-semibold shrink-0 cursor-pointer transition-all shadow-xs flex items-center justify-center gap-1.5 touch-manipulation active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]"
          >
            <span>Verify Mobile Number</span>
            <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
          </button>
        </div>
      )}

      {/* 1. Loading Page Screen while image is being generated */}
      {isProcessing ? (
        <GeneratingLoadingScreen progress={fakeProgress} />
      ) : result && viewResultDirectly ? (
        /* 2. Visualizer Result Viewer when synthesis is complete */
        <ResultViewer />
      ) : (
        /* 3. Interactive Studio Configuration & Staging Form */
        <div className="space-y-6 relative">
          {/* Mandatory Lock Shield: Blocks all interaction until mobile number is authenticated */}
          {!isAuthenticated && (
            <div className="absolute inset-0 z-30 bg-[#fafafa]/85 backdrop-blur-xs flex flex-col items-center justify-start pt-20 sm:pt-28 p-6 text-center rounded-2xl border border-amber-200 shadow-inner">
              <div className="max-w-md p-6 bg-white rounded-2xl shadow-xl border border-[#ebebeb] space-y-4 text-center animate-in zoom-in-95 duration-200">
                <div className="w-12 h-12 rounded-full bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto shadow-2xs">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-mono font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded border border-amber-200 uppercase tracking-wider">
                    Mandatory Step
                  </span>
                  <h3 className="text-base font-bold text-[#171717] pt-1">
                    Mobile Number Required to Use App
                  </h3>
                  <p className="text-xs text-[#8f8f8f] leading-relaxed">
                    Taking your mobile number is compulsory to use the Wakefit AI Visualizer. Please verify your phone number to unlock room staging and 3D simulation.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#171717] hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-all active:scale-95"
                >
                  <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                  <span>Enter Mobile Number to Unlock</span>
                </button>
              </div>
            </div>
          )}
          {/* Step Navigation Bar & Result Trigger */}
          <div className="flex items-center justify-between gap-2 sm:gap-4 border-b border-[#e9ecef] pb-3">
            {/* Step Navigation Tabs */}
            <div
              role="tablist"
              aria-label="Studio Configuration Steps"
              className="flex items-center gap-3 sm:gap-6 overflow-x-auto scrollbar-none"
            >
              {/* Step 1 Tab */}
              <button
                type="button"
                role="tab"
                id="tab-step-1"
                aria-selected={activeStep === 1}
                aria-controls="panel-step-1"
                onClick={() => navigateToStep(1)}
                className={`flex items-center gap-1.5 sm:gap-2 pb-1.5 text-xs font-semibold border-b-2 transition-all cursor-pointer shrink-0 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] rounded-sm ${activeStep === 1
                    ? theme.activeTab
                    : 'border-transparent text-[#8f8f8f] hover:text-[#171717]'
                  }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-colors ${activeStep === 1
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
                type="button"
                role="tab"
                id="tab-step-2"
                aria-selected={activeStep === 2}
                aria-controls="panel-step-2"
                onClick={() => navigateToStep(2)}
                className={`flex items-center gap-1.5 sm:gap-2 pb-1.5 text-xs font-semibold border-b-2 transition-all cursor-pointer shrink-0 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] rounded-sm ${activeStep === 2
                    ? theme.activeTab
                    : 'border-transparent text-[#8f8f8f] hover:text-[#171717]'
                  }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-colors ${activeStep === 2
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
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Mode Toggle visible ONLY on large desktop (lg+) to avoid duplicate stacking on mobile & portrait tablets */}
              <div
                role="tablist"
                aria-label="Visualizer Studio Type"
                className={`hidden lg:inline-flex p-1 rounded-full border transition-colors ${isBed ? 'bg-[#f5f2fb] border-[#ede7f6]' : 'bg-[#fff7ed] border-[#fed7aa]'
                  }`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isBed}
                  onClick={() => setMode('sofa')}
                  className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ea580c] ${!isBed
                      ? 'bg-[#ea580c] text-white shadow-xs font-semibold'
                      : 'text-[#8f8f8f] hover:text-[#171717]'
                    }`}
                >
                  <Armchair className={`w-3.5 h-3.5 ${!isBed ? 'text-amber-200' : 'text-[#8f8f8f]'}`} aria-hidden="true" />
                  <span>Sofa Studio</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isBed}
                  onClick={() => setMode('bed')}
                  className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#502880] ${isBed
                      ? 'bg-[#502880] text-white shadow-xs font-semibold'
                      : 'text-[#8f8f8f] hover:text-[#171717]'
                    }`}
                >
                  <Bed className={`w-3.5 h-3.5 ${isBed ? 'text-purple-200' : 'text-[#8f8f8f]'}`} aria-hidden="true" />
                  <span>Bed Studio</span>
                </button>
              </div>

              {result && (
                <button
                  type="button"
                  onClick={() => useVisualizerStore.getState().setViewResultDirectly(true)}
                  className={`text-xs border bg-white px-2.5 sm:px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-medium transition-all cursor-pointer touch-manipulation shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] active:scale-95 ${isBed
                      ? 'text-[#502880] border-[#ede7f6] hover:bg-[#f5f2fb]'
                      : 'text-[#ea580c] border-[#fed7aa] hover:bg-[#fff7ed]'
                    }`}
                  aria-label="View last generated visualization result"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${theme.iconColor}`} aria-hidden="true" />
                  <span className="hidden sm:inline">Previous Result</span>
                  <span className="sm:hidden">Result</span>
                </button>
              )}
            </div>
          </div>

          {/* Error Notification Banner */}
          {stage === 'error' && (
            <div className="p-4 sm:p-5 bg-red-50/95 border border-red-200 rounded-2xl space-y-3 text-red-950 text-xs shadow-sm animate-in fade-in duration-200">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-red-100 flex items-center justify-center shrink-0 text-red-600 mt-0.5">
                  <AlertCircle className="w-4 h-4" />
                </div>
                <div className="space-y-1 flex-1 min-w-0">
                  <span className="font-semibold text-sm text-red-950 block">
                    Unable to Generate Visualization
                  </span>
                  <p className="text-red-900 leading-relaxed text-xs">
                    {statusMessage}
                  </p>
                </div>
              </div>

              {/* Solution Actions */}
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
                  <span className="font-semibold">Switch to Instant Preview Mode</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="btn-square-sm text-xs px-3.5 py-2 text-neutral-800 hover:text-black border-neutral-300 hover:border-black bg-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-[#171717]" />
                  <span>Studio Settings</span>
                </button>
              </div>
            </div>
          )}

          {/* Active Step Content */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 relative">
            {/* Main Interactive Stage (Columns 1-8 on desktop - Scrollable with Big Room) */}
            <div className="lg:col-span-8 xl:col-span-8 2xl:col-span-9 space-y-6 min-w-0">
              {activeStep === 1 && (
                <div
                  id="panel-step-1"
                  role="tabpanel"
                  aria-labelledby="tab-step-1"
                  className={`hairline-card p-3.5 sm:p-5 md:p-6 bg-white space-y-4 sm:space-y-5 rounded-2xl border shadow-sm transition-all animate-in fade-in duration-200 ${theme.cardBorder}`}
                >
                  <div className="flex items-center justify-between border-b border-[#e9ecef] pb-3">
                    <div>
                      <span className={`font-mono-eyebrow block mb-0.5 font-bold ${theme.primaryText}`}>
                        STEP 1
                      </span>
                      <h3 className="font-bold text-base text-[#101137]">
                        Choose Your {isBed ? 'Bedroom' : 'Living Room'}
                      </h3>
                      <p className="text-xs text-[#737373] mt-0.5">
                        {isBed
                          ? 'Upload a room photo, take a live photo, or pick a curated sample.'
                          : 'Upload a room photo, take a live photo, or pick a curated sample.'}
                      </p>
                    </div>
                    {isBed ? (
                      <div className="w-8 h-8 rounded-full bg-[#f5f2fb] border border-[#ede7f6] flex items-center justify-center shrink-0">
                        <Moon className="w-4 h-4 text-[#502880]" aria-hidden="true" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#fff7ed] border border-[#fed7aa] flex items-center justify-center shrink-0">
                        <Sun className="w-4 h-4 text-[#ea580c]" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <RoomUploader />

                  {/* Stage 01 Footer with Highlighted Next Button */}
                  <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-[#e9ecef] gap-3">
                    <span className="text-xs text-[#737373]">
                      {roomImage ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                          <span>Room selected: <strong>{roomImage.name}</strong></span>
                        </span>
                      ) : (
                        `Please upload or choose a ${isBed ? 'bedroom' : 'living room'}`
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigateToStep(2)}
                      disabled={!roomImage}
                      aria-label={`Proceed to step 2: Select ${itemLabel}`}
                      className={`text-xs disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation cursor-pointer flex items-center justify-center gap-2 py-2.5 px-6 font-semibold rounded-full transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#171717] active:scale-[0.98] ${roomImage
                        ? `${theme.primaryBg} ${theme.primaryHoverBg} text-white ring-4 ${theme.primaryRing} ring-offset-2 border ${theme.primaryBorder} shadow-md scale-[1.02]`
                        : 'bg-neutral-200 text-neutral-500'
                        }`}
                    >
                      {isBed ? (
                        <>
                          <Bed className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                          <span>Next: Select Bed</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </>
                      ) : (
                        <>
                          <Armchair className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                          <span>Next: Select Sofa</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {activeStep === 2 && (
                <div
                  id="panel-step-2"
                  role="tabpanel"
                  aria-labelledby="tab-step-2"
                  className="space-y-4 pb-24 lg:pb-0 animate-in fade-in duration-200"
                >
                  {/* COMPACT & COLLAPSIBLE MOBILE HEADER (lg:hidden sticky top-14 sm:top-16 z-30) */}
                  <div
                    className={`lg:hidden sticky top-14 sm:top-16 z-30 bg-white/95 backdrop-blur-md border rounded-xl shadow-xs p-2 sm:p-2.5 transition-all ${theme.softBorder}`}
                  >
                    {/* Collapsed Compact Strip (Takes only ~40px of screen space so user can actually browse products!) */}
                    <div className="flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigateToStep(1)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#171717] bg-white border border-[#d4d4d4] hover:border-[#171717] px-2 py-1 rounded-lg cursor-pointer transition-colors shadow-2xs touch-manipulation shrink-0"
                        title="Back to Room Selector"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        <span>Room</span>
                      </button>

                      {/* Room + Furniture Mini Preview Pill */}
                      <button
                        type="button"
                        onClick={() => setIsMobilePreviewExpanded(!isMobilePreviewExpanded)}
                        className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-[#fafafa] border border-[#ebebeb] min-w-0 flex-1 justify-center cursor-pointer touch-manipulation hover:bg-neutral-50 shadow-2xs"
                        title="Tap to expand or collapse room and furniture preview"
                      >
                        {roomImage && (
                          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded overflow-hidden border border-black/10 shrink-0">
                            <img src={roomImage.dataUrl} alt="Room" className="w-full h-full object-cover" />
                          </div>
                        )}
                        <span className="text-[10px] text-neutral-400">•</span>
                        {selectedSofa ? (
                          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded bg-white border border-black/10 p-0.5 shrink-0 overflow-hidden">
                              <img
                                src={normalizeImageUrl(
                                  selectedSofa.selectedVariant?.cutoutImage ||
                                  (selectedSofa.selectedVariant as any)?.image_url ||
                                  (selectedSofa.selectedVariant as any)?.cutout_image_url ||
                                  (selectedSofa.selectedVariant as any)?.imageUrl ||
                                  selectedSofa.imageUrl
                                )}
                                alt={selectedSofa.name}
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <span className="text-[11px] sm:text-xs font-bold text-[#171717] truncate max-w-[100px] xs:max-w-[150px] sm:max-w-[260px] md:max-w-[380px]">
                              {selectedSofa.name}
                            </span>
                            <span className={`text-[10px] sm:text-xs font-bold font-mono ${theme.primaryText}`}>
                              {selectedSofa.price}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[10px] sm:text-xs text-neutral-500 italic truncate">
                            Pick a {itemLabel.toLowerCase()}
                          </span>
                        )}
                        <span className="text-[10px] text-neutral-400 ml-0.5 shrink-0">
                          {isMobilePreviewExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </span>
                      </button>

                      {/* Quick Stage Status */}
                      <span className="text-[9px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full shrink-0 flex items-center gap-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Ready
                      </span>
                    </div>

                    {/* Expandable Preview Details (Only shown when user taps preview pill) */}
                    {isMobilePreviewExpanded && (
                      <div className="pt-2.5 mt-2 border-t border-[#ebebeb] space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
                        <div className="grid grid-cols-2 gap-2">
                          {/* 1. Customer's Room Card */}
                          <div
                            onClick={() => navigateToStep(1)}
                            className="p-1 rounded-lg border border-[#ebebeb] bg-[#fafafa] flex flex-col justify-between cursor-pointer group hover:border-[#171717] transition-all shadow-2xs"
                            title="Click to change room photo"
                          >
                            <div className="relative aspect-16/10 w-full rounded overflow-hidden bg-neutral-100">
                              {roomImage ? (
                                <img
                                  src={roomImage.dataUrl}
                                  alt="Customer Room"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[10px] text-[#8f8f8f]">
                                  No room
                                </div>
                              )}
                              <span className="absolute bottom-1 left-1 bg-black/75 backdrop-blur-xs text-white text-[8px] font-semibold px-1 py-0.2 rounded">
                                Your Room
                              </span>
                              <span className="absolute top-1 right-1 bg-black/60 text-white text-[8px] px-1 py-0.2 rounded">
                                Change ↺
                              </span>
                            </div>
                            <div className="pt-1 px-0.5 flex items-center justify-between">
                              <span className="text-[10px] font-bold text-[#171717] truncate max-w-[90px]">
                                {roomImage?.name || 'Selected Room'}
                              </span>
                              <span className="text-[9px] text-emerald-600 font-bold font-mono">Ready ✓</span>
                            </div>
                          </div>

                          {/* 2. Selected Sofa / Bed Card */}
                          <div
                            className={`p-1 rounded-lg border flex flex-col justify-between transition-all shadow-2xs ${selectedSofa ? `${theme.cardTint} ${theme.cardBorder}` : 'border-dashed border-[#ebebeb] bg-[#fafafa]'
                              }`}
                          >
                            {selectedSofa ? (
                              <>
                                <div className="relative aspect-16/10 w-full rounded overflow-hidden bg-white border border-[#ebebeb] p-0.5 flex items-center justify-center">
                                  <img
                                    src={normalizeImageUrl(
                                      selectedSofa.selectedVariant?.cutoutImage ||
                                      (selectedSofa.selectedVariant as any)?.image_url ||
                                      (selectedSofa.selectedVariant as any)?.cutout_image_url ||
                                      (selectedSofa.selectedVariant as any)?.imageUrl ||
                                      selectedSofa.imageUrl
                                    )}
                                    alt={selectedSofa.name}
                                    className="w-full h-full object-contain"
                                  />
                                  <span className={`absolute top-1 right-1 text-[8px] font-bold text-white px-1 py-0.2 rounded shadow-2xs ${theme.primaryBg}`}>
                                    Selected
                                  </span>
                                </div>
                                <div className="pt-1 px-0.5 flex items-center justify-between gap-1">
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[10px] font-bold text-[#171717] truncate leading-tight">
                                      {selectedSofa.name}
                                    </p>
                                    <p className="text-[9px] text-[#737373] truncate">
                                      {[
                                        selectedSofa.selectedVariant?.attributes?.['Variant'] ||
                                        selectedSofa.selectedVariant?.attributes?.['variant'] ||
                                        selectedSofa.selectedVariant?.attributes?.['Size'] ||
                                        selectedSofa.selectedVariant?.attributes?.['size'] ||
                                        selectedSofa.selectedVariant?.attributes?.['Seating'] ||
                                        'Standard',
                                        selectedSofa.selectedVariant?.attributes?.['Color'] ||
                                        selectedSofa.selectedVariant?.attributes?.['color']
                                      ].filter(Boolean).join(' • ')}
                                    </p>
                                  </div>
                                  <span className={`text-[10px] font-bold font-mono shrink-0 ${theme.primaryText}`}>
                                    {selectedSofa.price}
                                  </span>
                                </div>
                              </>
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center text-center p-2">
                                <Armchair className="w-4 h-4 text-neutral-400 mb-0.5" />
                                <span className="text-[9px] font-semibold text-neutral-600">Pick {itemLabel.toLowerCase()} below</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Generate Visualizer Action Button */}
                        <button
                          type="button"
                          onClick={handleGenerateClick}
                          disabled={isProcessing || !roomImage || !selectedSofa}
                          className={`w-full py-2 px-3 rounded-xl text-xs font-bold text-white shadow-sm flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation transition-all min-h-[38px] disabled:opacity-50 disabled:cursor-not-allowed ${theme.btnPrimary}`}
                        >
                          {isProcessing ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Rendering ({fakeProgress}%)...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className={`w-3.5 h-3.5 ${theme.sparkleColor}`} />
                              <span>Generate {itemLabel} Visualizer</span>
                              {selectedSofa && (
                                <span className="font-mono text-[10px] opacity-90">• {selectedSofa.price}</span>
                              )}
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* SCROLLABLE BELOW SECTION: STEP 2 MAIN CARD */}
                  <div className={`hairline-card p-4 sm:p-6 bg-white space-y-5 rounded-2xl border shadow-sm transition-all ${theme.cardBorder}`}>
                    <div className="hidden lg:flex items-center justify-between border-b border-[#e9ecef] pb-3">
                      <div>
                        <span className={`font-mono-eyebrow block mb-0.5 font-bold ${theme.primaryText}`}>
                          STEP 2
                        </span>
                        <h3 className="font-bold text-base text-[#101137]">
                          Select Your {itemLabel}
                        </h3>
                        <p className="text-xs text-[#737373] mt-0.5">
                          {isBed
                            ? 'Choose a bed model, select size and fabric, then visualize it in your room.'
                            : 'Choose a sofa model, select seating and fabric, then visualize it in your room.'}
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

                    {/* Top Action & Immediate Generate Bar (Desktop only, mobile has sticky upper section) */}
                    <div className={`hidden lg:flex p-3 sm:p-4 rounded-xl border flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-xs transition-all ${theme.softBg} ${theme.cardBorder}`}>
                      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => navigateToStep(1)}
                          className={`px-3.5 py-2 rounded-xl border bg-white text-xs font-bold touch-manipulation cursor-pointer transition-colors shadow-2xs shrink-0 flex items-center gap-1.5 ${isBed
                              ? 'border-[#ede7f6] text-[#502880] hover:bg-[#f5f2fb]'
                              : 'border-[#fed7aa] text-[#ea580c] hover:bg-[#fff7ed]'
                            }`}
                          title="Back to Room Selector"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>← Back to Room Selector</span>
                        </button>

                        {/* Stationed Room thumbnail preview */}
                        {roomImage && (
                          <div
                            className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg overflow-hidden border border-[#ebebeb] bg-neutral-100 shrink-0 shadow-2xs relative group cursor-pointer"
                            onClick={() => navigateToStep(1)}
                            title={`Room: ${roomImage.name} (Click to change)`}
                          >
                            <img src={roomImage.dataUrl} alt="Room" className="w-full h-full object-cover" />
                            <span className="absolute bottom-0 inset-x-0 bg-black/70 text-white text-[8px] text-center font-mono leading-tight py-0.5">Room</span>
                          </div>
                        )}

                        {/* Stationed Furniture thumbnail preview */}
                        {selectedSofa ? (
                          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-white border border-[#ebebeb] p-0.5 shrink-0 overflow-hidden flex items-center justify-center shadow-2xs relative">
                              <img
                                key={selectedSofa.selectedVariant?.sku || selectedSofa.sku || selectedSofa.id}
                                src={normalizeImageUrl(
                                  selectedSofa.selectedVariant?.cutoutImage ||
                                  (selectedSofa.selectedVariant as any)?.image_url ||
                                  (selectedSofa.selectedVariant as any)?.cutout_image_url ||
                                  (selectedSofa.selectedVariant as any)?.imageUrl ||
                                  selectedSofa.imageUrl
                                )}
                                alt={selectedSofa.name}
                                className="w-full h-full object-contain"
                              />
                              <span className="absolute bottom-0 inset-x-0 bg-black/70 text-white text-[8px] text-center font-mono leading-tight py-0.5">{itemLabel}</span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                                <span className="text-xs font-bold text-[#101137] truncate">{selectedSofa.name}</span>
                                <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded border bg-white shrink-0 ${theme.primaryText}`}>
                                  {selectedSofa.selectedVariant?.attributes?.['Variant'] ||
                                    selectedSofa.selectedVariant?.attributes?.['variant'] ||
                                    selectedSofa.selectedVariant?.attributes?.['Size'] ||
                                    selectedSofa.selectedVariant?.attributes?.['size'] ||
                                    selectedSofa.selectedVariant?.attributes?.['Seating'] ||
                                    'Standard'}
                                </span>
                              </div>
                              <span className={`text-xs font-mono font-bold ${theme.primaryText}`}>{selectedSofa.price}</span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-[#737373] italic">Select a {isBed ? 'bed' : 'sofa'} below</span>
                        )}
                      </div>

                      {/* Prominent Instant Generate Button - Visible upfront without any scrolling */}
                      <button
                        onClick={handleGenerateClick}
                        disabled={isProcessing || !roomImage || !selectedSofa}
                        className={`btn-pill-primary w-full md:w-auto px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-bold shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer touch-manipulation transition-all flex items-center justify-center gap-2 min-h-[44px] ${theme.btnPrimary}`}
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

                    {/* Action Bar with Primary "Visualizer" Button */}
                    <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-[#e9ecef] gap-3">
                      <button
                        type="button"
                        onClick={() => navigateToStep(1)}
                        className={`px-4 py-2.5 rounded-xl border bg-white text-xs font-bold touch-manipulation cursor-pointer transition-colors shadow-2xs flex items-center gap-1.5 ${isBed
                          ? 'border-[#ede7f6] text-[#502880] hover:bg-[#f5f2fb]'
                          : 'border-[#fed7aa] text-[#ea580c] hover:bg-[#fff7ed]'
                          }`}
                        title="Back to Room Selector"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>← Back to Room Selector</span>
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
                </div>
              )}
            </div>

            {/* Live Session Summary Sidebar (Columns 9-12 on desktop) - STATIONARY CONTROL DECK */}
            <div className="hidden lg:block lg:col-span-4 xl:col-span-4 2xl:col-span-3 relative">
              <div className="lg:sticky lg:top-20 z-30 space-y-4">
                <div
                  className={`hairline-card p-4 sm:p-5 bg-white space-y-4 rounded-2xl border shadow-md lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto scrollbar-thin transition-all ${theme.sidebarCard}`}
                >
                  <div className="flex items-center justify-between border-b border-[#ebebeb] pb-2.5">
                    <span
                      className={`font-mono-eyebrow font-bold block ${theme.sidebarHeader}`}
                    >
                      YOUR SELECTION
                    </span>
                  </div>

                  {/* 1. Target Room Preview */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#4d4d4d] uppercase text-[11px] tracking-wider">
                        Selected Room:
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
                              ? `Studio (${roomImage.roomColor?.name || 'Wall'}${roomImage.floorColor ? ` + ${roomImage.floorColor.name}` : ''})`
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
                          {selectedSofa.selectedVariant?.attributes?.['Variant'] ||
                            selectedSofa.selectedVariant?.attributes?.['variant'] ||
                            selectedSofa.selectedVariant?.attributes?.['Size'] ||
                            selectedSofa.selectedVariant?.attributes?.['size'] ||
                            selectedSofa.selectedVariant?.attributes?.['Seating'] ||
                            selectedSofa.selectedVariant?.attributes?.['seating'] ||
                            'Standard'}
                        </span>
                      )}
                    </div>
                    {selectedSofa ? (
                      <div
                        className={`p-2.5 rounded-xl border space-y-2 transition-all ${theme.cardTint} ${theme.cardBorder}`}
                      >
                        <div className="relative aspect-16/10 w-full rounded-lg overflow-hidden bg-white border border-[#ebebeb] p-2 flex items-center justify-center shadow-2xs">
                          <img
                            key={selectedSofa.selectedVariant?.sku || selectedSofa.sku || selectedSofa.id}
                            src={normalizeImageUrl(
                              selectedSofa.selectedVariant?.cutoutImage ||
                              (selectedSofa.selectedVariant as any)?.image_url ||
                              (selectedSofa.selectedVariant as any)?.cutout_image_url ||
                              (selectedSofa.selectedVariant as any)?.imageUrl ||
                              selectedSofa.imageUrl
                            )}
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
                              {[
                                selectedSofa.selectedVariant?.attributes?.['Fabric'] ||
                                selectedSofa.selectedVariant?.attributes?.['fabric'] ||
                                selectedSofa.fabric,
                                selectedSofa.selectedVariant?.attributes?.['Color'] ||
                                selectedSofa.selectedVariant?.attributes?.['color']
                              ].filter(Boolean).join(' • ')}
                            </span>
                            <span className="font-mono text-[10px]">
                              {selectedSofa.selectedVariant?.dimensions || selectedSofa.dimensions}
                            </span>
                          </div>
                          {selectedSofa.sku && (
                            <div className="pt-0.5">
                              <span className="font-mono text-[9px] text-[#8f8f8f] block truncate">
                                SKU: {selectedSofa.sku}
                              </span>
                            </div>
                          )}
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

                  {/* Quality Guarantee */}
                  <div className="pt-3 border-t border-[#ebebeb] flex items-center gap-2 text-[11px] text-[#4d4d4d]">
                    <ShieldCheck
                      className={`w-3.5 h-3.5 shrink-0 ${theme.primaryText}`}
                    />
                    <span>
                      True-to-scale dimensions & room lighting preserved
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
        </div>
      )}
      {/* Mobile Floating Bottom Action Bar (Convenient thumb-reach for one-handed operation) */}
      {activeStep === 2 && !viewResultDirectly && !isProcessing && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#ebebeb] px-3.5 sm:px-6 py-2.5 sm:py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] pb-safe transition-all animate-in slide-in-from-bottom-2">
          <div className="flex items-center justify-between gap-3 sm:gap-4 max-w-xl md:max-w-2xl mx-auto">
            {/* Left: Selected item thumbnail & details */}
            {selectedSofa ? (
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-white border border-[#ebebeb] p-0.5 shrink-0 overflow-hidden flex items-center justify-center shadow-2xs">
                  <img
                    key={selectedSofa.selectedVariant?.sku || selectedSofa.sku || selectedSofa.id}
                    src={normalizeImageUrl(
                      selectedSofa.selectedVariant?.cutoutImage ||
                      (selectedSofa.selectedVariant as any)?.image_url ||
                      (selectedSofa.selectedVariant as any)?.cutout_image_url ||
                      (selectedSofa.selectedVariant as any)?.imageUrl ||
                      selectedSofa.imageUrl
                    )}
                    alt={selectedSofa.name}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-bold text-[#171717] truncate leading-tight">
                    {selectedSofa.name}
                  </p>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`text-xs sm:text-sm font-bold font-mono ${theme.primaryText}`}>
                      {selectedSofa.price}
                    </span>
                    <span className="text-[10px] sm:text-xs text-[#8f8f8f] truncate">
                      {selectedSofa.selectedVariant?.attributes?.['Variant'] ||
                        selectedSofa.selectedVariant?.attributes?.['variant'] ||
                        selectedSofa.selectedVariant?.attributes?.['Size'] ||
                        selectedSofa.selectedVariant?.attributes?.['size'] ||
                        selectedSofa.selectedVariant?.attributes?.['Seating'] || ''}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-xs sm:text-sm text-[#8f8f8f] min-w-0 flex-1">
                <Armchair className="w-4 h-4 text-neutral-400 shrink-0" />
                <span className="truncate">Pick a {itemLabel.toLowerCase()} below</span>
              </div>
            )}

            {/* Right: Primary Generate Action Button */}
            <button
              type="button"
              onClick={handleGenerateClick}
              disabled={isProcessing || !roomImage || !selectedSofa}
              className={`py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl text-xs sm:text-sm font-bold text-white shadow-md flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer touch-manipulation transition-all min-h-[42px] sm:min-h-[46px] shrink-0 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 ${theme.btnPrimary}`}
            >
              <Sparkles className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${theme.sparkleColor}`} />
              <span>Generate {itemLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white/80" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
