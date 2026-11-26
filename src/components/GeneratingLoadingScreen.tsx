'use client';

import React, { useEffect, useState } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import {
  Sparkles,
  Bed,
  Armchair,
  Layers,
  Ruler,
  CheckCircle2,
  Clock,
  ShieldCheck
} from 'lucide-react';

interface GeneratingLoadingScreenProps {
  progress: number;
}

export const GeneratingLoadingScreen: React.FC<GeneratingLoadingScreenProps> = ({ progress }) => {
  const { mode, roomImage, selectedSofa, isMockMode } = useVisualizerStore();
  const isBed = mode === 'bed';

  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const steps = isBed
    ? [
        {
          label: 'Bedroom Geometry & Wall Detection',
          detail: 'Scanning room boundary, baseboard lines, and ceiling plane perspective',
          threshold: 20
        },
        {
          label: 'Scale Anchoring (23.0" Bed Reference)',
          detail: 'Estimating back wall width from physical 23.0" mattress/headboard scale',
          threshold: 45
        },
        {
          label: 'Fabric & Material Texture Synthesis',
          detail: `Applying Wakefit ${selectedSofa?.fabric || 'premium'} upholstery & linen drop drape`,
          threshold: 70
        },
        {
          label: 'Ambient Light & Floor Contact Shadows',
          detail: 'Balancing natural daylight, nightstand cast shadows, and acoustic depth',
          threshold: 90
        },
        {
          label: 'Spatial Blueprint & Dimension Overlays',
          detail: 'Calculating final wall width and new bed dimensions overlay',
          threshold: 100
        }
      ]
    : [
        {
          label: 'Living Room Perspective Analysis',
          detail: 'Scanning floorboards, wall intersections, and room vanishing points',
          threshold: 20
        },
        {
          label: 'Scale Anchoring (17.5" Sofa Reference)',
          detail: 'Estimating back wall width from physical 17.5" seat cushion baseline',
          threshold: 45
        },
        {
          label: 'Modular Seater & Fabric Synthesis',
          detail: `Mapping Wakefit ${selectedSofa?.fabric || 'premium upholstery'} weave and cushions`,
          threshold: 70
        },
        {
          label: 'Perspective Occlusion & Contact Shadows',
          detail: 'Rendering realistic floor contact shadows and ambient living room lighting',
          threshold: 90
        },
        {
          label: 'Spatial Blueprint & Dimension Overlays',
          detail: 'Generating dimensional annotations for wall width and sofa clearance',
          threshold: 100
        }
      ];

  useEffect(() => {
    const idx = steps.findIndex((s) => progress <= s.threshold);
    setActiveStepIndex(idx === -1 ? steps.length - 1 : idx);
  }, [progress, steps]);

  const currentStep = steps[activeStepIndex] || steps[0];

  // Theme configuration
  const theme = isBed
    ? {
        bgGradient: 'from-[#faf7fd] via-[#f5f2fb] to-white',
        primaryColor: '#502880',
        primaryText: 'text-[#502880]',
        primaryBg: 'bg-[#502880]',
        badgeBg: 'bg-[#502880]/10 text-[#502880] border-[#502880]/20',
        progressBar: 'bg-gradient-to-r from-[#502880] via-[#6b3ba6] to-[#9333ea]',
        laserClass: 'anim-scan-line-bed',
        ringColor: 'ring-[#502880]/25',
        cardBorder: 'border-[#ede7f6]',
        tagBg: 'bg-[#f5f2fb] text-[#502880] border-[#ede7f6]'
      }
    : {
        bgGradient: 'from-[#fffaf5] via-[#fff7ed] to-white',
        primaryColor: '#ea580c',
        primaryText: 'text-[#ea580c]',
        primaryBg: 'bg-[#ea580c]',
        badgeBg: 'bg-[#ea580c]/10 text-[#ea580c] border-[#ea580c]/20',
        progressBar: 'bg-gradient-to-r from-[#ea580c] via-[#f97316] to-[#fb923c]',
        laserClass: 'anim-scan-line-sofa',
        ringColor: 'ring-[#ea580c]/25',
        cardBorder: 'border-[#fed7aa]',
        tagBg: 'bg-[#fff7ed] text-[#ea580c] border-[#fed7aa]'
      };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`w-full max-w-5xl mx-auto rounded-3xl border border-[#ebebeb] bg-gradient-to-b ${theme.bgGradient} p-4 sm:p-8 md:p-10 shadow-xl space-y-8 animate-in fade-in duration-300`}
    >
      {/* Top Header Badge */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-black/5 pb-6">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-2xl ${theme.primaryBg} text-white flex items-center justify-center shadow-md shrink-0`}>
            {isBed ? <Bed className="w-6 h-6" /> : <Armchair className="w-6 h-6" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${theme.badgeBg}`}>
                {isBed ? 'Wakefit Nocturnal Sleep AI' : 'Wakefit Living Lounge Spatial AI'}
              </span>
              <span className="text-[11px] font-mono bg-white/80 px-2 py-0.5 rounded border border-[#ebebeb] text-[#4d4d4d]">
                {isMockMode ? '⚡ Ultra-Fast Studio Simulation' : '🟢 OpenAI Vision Pipeline'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#171717] mt-1">
              Generating Your {isBed ? 'Bedroom Sanctuary' : 'Living Room'} Visualizer...
            </h2>
          </div>
        </div>

        {/* Live Percentage Counter */}
        <div className="flex items-baseline gap-1 bg-white px-5 py-2.5 rounded-2xl border border-black/5 shadow-2xs">
          <span className={`text-3xl sm:text-4xl font-extrabold font-mono tracking-tight ${theme.primaryText}`}>
            {progress}%
          </span>
          <span className="text-xs font-semibold text-[#8f8f8f] uppercase tracking-wider">
            Done
          </span>
        </div>
      </div>

      {/* Main Interactive Grid: Room Scanner & Live Progress Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Room Scanner Viewport with Laser Line (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div className="relative aspect-4/3 w-full rounded-2xl overflow-hidden bg-neutral-900 border-2 border-white/60 shadow-lg group">
            {/* Background Room Photo Being Scanned */}
            {roomImage?.dataUrl ? (
              <img
                src={roomImage.dataUrl}
                alt="Room being visualized"
                className="w-full h-full object-cover filter brightness-90 contrast-105"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-neutral-800 text-neutral-400 text-xs">
                Room Preview
              </div>
            )}

            {/* Dark tint overlay for laser visibility */}
            <div className="absolute inset-0 bg-black/25 pointer-events-none" />

            {/* Vertical Laser Scanner Line */}
            <div className={`absolute left-0 right-0 h-1.5 pointer-events-none ${theme.laserClass}`} />

            {/* Spatial Target Reticle (Center) */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative w-28 h-28 border border-white/30 rounded-xl flex items-center justify-center animate-pulse">
                <div className="w-2 h-2 rounded-full bg-white shadow-[0_0_10px_white]" />
                <span className="absolute -top-3 left-2 font-mono text-[9px] uppercase tracking-wider text-white bg-black/60 px-1 rounded">
                  {isBed ? 'BED CALIBRATION (23.0")' : 'SOFA CALIBRATION (17.5")'}
                </span>
                <span className="absolute -bottom-3 right-2 font-mono text-[9px] uppercase tracking-wider text-emerald-300 bg-black/60 px-1 rounded">
                  WALL DETECTED
                </span>
              </div>
            </div>

            {/* Target Reticle Corner Brackets */}
            <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-white/70" />
            <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-white/70" />
            <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-white/70" />
            <div className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-white/70" />

            {/* Floating Live Calibration Tag (Bottom-Left) */}
            <div className="absolute bottom-3 left-3 bg-black/80 backdrop-blur-md text-white px-3 py-1.5 rounded-xl border border-white/20 text-xs flex items-center gap-2 shadow-lg">
              <Ruler className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <div className="text-[11px] font-mono leading-tight">
                <span className="text-white/70">Wall Estimation: </span>
                <span className="text-emerald-300 font-bold">In Progress</span>
              </div>
            </div>

            {/* Floating Model Card (Top-Right) */}
            {selectedSofa && (
              <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md p-2 rounded-xl border border-black/10 shadow-lg flex items-center gap-2.5 max-w-[220px]">
                <img
                  src={selectedSofa.selectedVariant?.cutoutImage || selectedSofa.imageUrl}
                  alt={selectedSofa.name}
                  className="w-10 h-10 object-cover rounded-lg bg-neutral-100 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#171717] truncate">{selectedSofa.name}</p>
                  <p className="text-[10px] text-[#4d4d4d] font-mono truncate">{selectedSofa.price}</p>
                </div>
              </div>
            )}
          </div>

          {/* Calibrated Specs Footer Bar */}
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="bg-white/80 border border-black/5 rounded-xl p-2">
              <span className="text-[10px] uppercase font-semibold text-[#8f8f8f] block">Physical Ref</span>
              <span className="text-xs font-bold font-mono text-[#171717]">{isBed ? '23.0" Bed Height' : '17.5" Sofa Height'}</span>
            </div>
            <div className="bg-white/80 border border-black/5 rounded-xl p-2">
              <span className="text-[10px] uppercase font-semibold text-[#8f8f8f] block">Placement Wall</span>
              <span className="text-xs font-bold font-mono text-[#171717]">Back Wall Plane</span>
            </div>
            <div className="bg-white/80 border border-black/5 rounded-xl p-2">
              <span className="text-[10px] uppercase font-semibold text-[#8f8f8f] block">Dimensions</span>
              <span className="text-xs font-bold font-mono text-[#171717]">Auto-Annotated</span>
            </div>
          </div>
        </div>

        {/* Right Column: Step-by-Step AI Pipeline Timeline (5 Cols) */}
        <div className="lg:col-span-5 bg-white/90 backdrop-blur-sm rounded-2xl border border-black/5 p-5 sm:p-6 flex flex-col justify-between space-y-6 shadow-sm">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#171717] flex items-center gap-1.5">
                <Sparkles className={`w-3.5 h-3.5 ${theme.primaryText}`} />
                <span>Synthesis Timeline</span>
              </span>
              <span className="text-[11px] font-mono text-[#8f8f8f]">
                Stage {activeStepIndex + 1} of {steps.length}
              </span>
            </div>

            {/* Stepper Timeline */}
            <div className="space-y-3">
              {steps.map((st, i) => {
                const isCompleted = progress > st.threshold;
                const isCurrent = i === activeStepIndex;

                return (
                  <div
                    key={st.label}
                    className={`p-3 rounded-xl border transition-all ${
                      isCurrent
                        ? `${theme.tagBg} shadow-xs font-semibold`
                        : isCompleted
                        ? 'bg-neutral-50/60 border-black/5 opacity-80'
                        : 'bg-white border-black/5 opacity-40'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 shrink-0">
                        {isCompleted ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : isCurrent ? (
                          <div className={`w-4 h-4 rounded-full border-2 border-current ${theme.primaryText} flex items-center justify-center animate-spin border-t-transparent`} />
                        ) : (
                          <div className="w-4 h-4 rounded-full border border-neutral-300" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-xs font-semibold ${isCurrent ? theme.primaryText : 'text-[#171717]'}`}>
                            {st.label}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] font-mono uppercase bg-white/80 px-1.5 py-0.2 rounded border border-black/5 text-neutral-600">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#4d4d4d] leading-relaxed mt-0.5">
                          {st.detail}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Progress Bar Container */}
          <div className="space-y-2 pt-2 border-t border-black/5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#171717]">{currentStep.label}</span>
              <span className={`font-mono font-bold ${theme.primaryText}`}>{progress}%</span>
            </div>
            <div
              role="progressbar"
              aria-label="Visualization generation progress"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="w-full h-2.5 bg-neutral-200/80 rounded-full overflow-hidden p-0.5"
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${theme.progressBar}`}
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-[11px] text-[#8f8f8f] text-center pt-1">
              Visualizer typically takes ~15-20 seconds. Please keep this tab open.
            </p>
          </div>
        </div>
      </div>

      {/* Trust & Guarantee Banner */}
      <div className="pt-2 flex flex-wrap items-center justify-center gap-6 text-xs text-[#4d4d4d] border-t border-black/5">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Physical Scale Verified Dimensions</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-[#0070f3]" />
          <span>Real-Time Lighting & Wall Reflection</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-purple-600" />
          <span>Wakefit Genuine Catalog Match</span>
        </div>
      </div>
    </div>
  );
};
