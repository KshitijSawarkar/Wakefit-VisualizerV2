'use client';

import React from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { RoomUploader } from './RoomUploader';
import { SofaSelector } from './SofaSelector';
import { VisualizerControls } from './VisualizerControls';
import { ResultViewer } from './ResultViewer';
import { Home, Armchair, Sparkles } from 'lucide-react';

export const VisualizerStudio: React.FC = () => {
  const { 
    roomImage, 
    selectedSofa, 
    result, 
    viewResultDirectly, 
    activeStep, 
    setActiveStep 
  } = useVisualizerStore();

  return (
    <section id="studio" className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* If visualization result exists and user is viewing it */}
      {result && viewResultDirectly ? (
        <ResultViewer />
      ) : (
        <div className="space-y-8">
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
                <span>2. Choose Sofa</span>
                {selectedSofa && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                )}
              </button>

              {/* Step 3 Tab */}
              <button
                onClick={() => setActiveStep(3)}
                className={`flex items-center gap-2 pb-2 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
                  activeStep === 3
                    ? 'border-[#171717] text-[#171717]'
                    : 'border-transparent text-[#8f8f8f] hover:text-[#171717]'
                }`}
              >
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  activeStep === 3 ? 'bg-[#171717] text-white' : 'bg-[#ebebeb] text-[#4d4d4d]'
                }`}>
                  3
                </div>
                <span>3. Composite & Visualize</span>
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
                      <span className="font-mono-eyebrow text-[#0070f3] block mb-0.5">Step 1 of 3</span>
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
                      Next: Choose Sofa →
                    </button>
                  </div>
                </div>
              )}

              {activeStep === 2 && (
                <div className="hairline-card p-6 bg-white space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono-eyebrow text-[#0070f3] block mb-0.5">Step 2 of 3</span>
                      <h3 className="font-semibold text-base text-[#171717]">
                        Select or Upload Sofa
                      </h3>
                    </div>
                    <Armchair className="w-4 h-4 text-[#8f8f8f]" />
                  </div>
                  <SofaSelector />

                  <div className="pt-4 flex items-center justify-between border-t border-[#ebebeb]">
                    <button
                      onClick={() => setActiveStep(1)}
                      className="btn-square-sm text-xs"
                    >
                      ← Back to Room
                    </button>
                    <button
                      onClick={() => setActiveStep(3)}
                      className="btn-pill-primary text-xs"
                    >
                      Next: Position & Visualize →
                    </button>
                  </div>
                </div>
              )}

              {activeStep === 3 && (
                <VisualizerControls />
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

                {/* Selected Sofa Preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8f8f8f]">Selected Sofa:</span>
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
                        alt="Sofa"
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
                      No sofa selected
                    </div>
                  )}
                </div>

                {/* Ready to generate trigger */}
                {activeStep !== 3 && roomImage && selectedSofa && (
                  <button
                    onClick={() => setActiveStep(3)}
                    className="btn-pill-primary w-full text-xs mt-3 py-2.5"
                  >
                    Proceed to Visualizer →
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
