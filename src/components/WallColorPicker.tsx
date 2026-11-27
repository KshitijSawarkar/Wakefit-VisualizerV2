'use client';

import React, { useState, useEffect } from 'react';
import {
  ROOM_COLOR_PRESETS,
  RoomColorPreset,
  DEFAULT_DUMMY_COLOR
} from '@/utils/dummyRoomRenderer';
import { Palette, Check, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import { ColorWheel } from '@/components/ColorWheel';

interface WallColorPickerProps {
  currentColorHex: string;
  currentColorName?: string;
  onColorChange: (colorHex: string, colorName: string) => void;
}

export const WallColorPicker: React.FC<WallColorPickerProps> = ({
  currentColorHex,
  currentColorName,
  onColorChange
}) => {
  const [customHex, setCustomHex] = useState(currentColorHex);
  const [activeTab, setActiveTab] = useState<'all' | 'neutral' | 'warm' | 'cool' | 'bold'>('all');
  const [viewMode, setViewMode] = useState<'presets' | 'wheel'>('presets');

  useEffect(() => {
    setCustomHex(currentColorHex);
  }, [currentColorHex]);

  const handlePresetSelect = (preset: RoomColorPreset) => {
    setCustomHex(preset.hex);
    onColorChange(preset.hex, preset.name);
  };

  const handleCustomHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.trim();
    if (!val.startsWith('#') && val.length > 0) {
      val = `#${val}`;
    }
    setCustomHex(val);

    // If valid 6-char hex code, apply immediately
    if (/^#([0-9A-Fa-f]{3}){1,2}$/.test(val)) {
      const match = ROOM_COLOR_PRESETS.find(p => p.hex.toLowerCase() === val.toLowerCase());
      onColorChange(val, match ? match.name : `Custom Color (${val.toUpperCase()})`);
    }
  };

  const handleResetToDefault = () => {
    handlePresetSelect(DEFAULT_DUMMY_COLOR);
  };

  const filteredPresets = activeTab === 'all'
    ? ROOM_COLOR_PRESETS
    : ROOM_COLOR_PRESETS.filter(p => p.category === activeTab);

  return (
    <div className="bg-white border border-[#ebebeb] rounded-xl p-4 shadow-xs space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#ebebeb]">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-[#171717] text-white flex items-center justify-center shadow-xs">
            <Palette className="w-3.5 h-3.5 text-amber-300" />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-[#171717]">
              Room Wall Paint Color
            </h4>
            <p className="text-[11px] text-[#8f8f8f]">
              Pick an interior palette preset or choose any custom wall color with the 360° Color Wheel
            </p>
          </div>
        </div>

        {/* Current Active Color Tag & View Switcher */}
        <div className="flex items-center gap-2">
          {/* Mode Switcher Pills: Presets vs Color Wheel */}
          <div className="inline-flex p-0.5 bg-[#f2f2f2] rounded-lg border border-[#ebebeb]">
            <button
              type="button"
              onClick={() => setViewMode('presets')}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all cursor-pointer ${
                viewMode === 'presets'
                  ? 'bg-white text-[#171717] shadow-2xs'
                  : 'text-[#8f8f8f] hover:text-[#171717]'
              }`}
            >
              Palette Presets
            </button>
            <button
              type="button"
              onClick={() => setViewMode('wheel')}
              className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all cursor-pointer ${
                viewMode === 'wheel'
                  ? 'bg-[#171717] text-white shadow-2xs'
                  : 'text-[#8f8f8f] hover:text-[#171717]'
              }`}
            >
              <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9" stroke="url(#miniWheel)" strokeWidth="3" />
                <circle cx="12" cy="12" r="3.5" fill={currentColorHex} />
                <defs>
                  <linearGradient id="miniWheel" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f43f5e" />
                    <stop offset="25%" stopColor="#eab308" />
                    <stop offset="50%" stopColor="#22c55e" />
                    <stop offset="75%" stopColor="#06b6d4" />
                    <stop offset="100%" stopColor="#a855f7" />
                  </linearGradient>
                </defs>
              </svg>
              <span>Color Wheel</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#fafafa] border border-[#ebebeb] rounded-lg">
            <span
              className="w-3.5 h-3.5 rounded-full border border-black/15 shadow-xs shrink-0"
              style={{ backgroundColor: currentColorHex }}
            />
            <span className="text-[11px] font-medium text-[#171717] max-w-[120px] truncate">
              {currentColorName || currentColorHex}
            </span>
            <span className="font-mono text-[10px] text-[#8f8f8f]">
              {currentColorHex.toUpperCase()}
            </span>
          </div>

          <button
            type="button"
            onClick={handleResetToDefault}
            title="Reset to default warm alabaster"
            className="p-1.5 text-[#8f8f8f] hover:text-[#171717] hover:bg-[#f2f2f2] rounded-md transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* VIEW MODE 1: INTERACTIVE 360° COLOR WHEEL */}
      {viewMode === 'wheel' ? (
        <div className="space-y-3 animate-in fade-in duration-200">
          <ColorWheel
            currentColorHex={currentColorHex}
            onColorChange={onColorChange}
          />
        </div>
      ) : (
        /* VIEW MODE 2: CURATED DESIGNER PRESETS */
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(['all', 'neutral', 'warm', 'cool', 'bold'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all capitalize whitespace-nowrap cursor-pointer ${
                  activeTab === tab
                    ? 'bg-[#171717] text-white shadow-xs'
                    : 'text-[#8f8f8f] hover:text-[#171717] hover:bg-[#f2f2f2]'
                }`}
              >
                {tab === 'all' ? 'All Tones' : `${tab} Tones`}
              </button>
            ))}
          </div>

          {/* Preset Swatches Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {filteredPresets.map((preset) => {
              const isSelected = currentColorHex.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => handlePresetSelect(preset)}
                  className={`group relative flex flex-col items-center p-2 rounded-lg border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#171717] bg-[#fafafa] ring-1 ring-[#171717] shadow-xs'
                      : 'border-[#ebebeb] hover:border-[#b5b5b5] bg-white hover:bg-[#fafafa]'
                  }`}
                >
                  <div
                    className="relative w-8 h-8 rounded-full mb-1.5 border border-black/10 shadow-xs flex items-center justify-center overflow-hidden"
                    style={{ backgroundColor: preset.hex }}
                  >
                    {isSelected && (
                      <Check className={`w-4 h-4 ${['#FBFBFA', '#F3EFE6', '#EAE4DA', '#D6CEBE'].includes(preset.hex) ? 'text-[#171717]' : 'text-white'} drop-shadow-sm`} />
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-[#171717] text-center w-full truncate">
                    {preset.name}
                  </span>
                  <span className="font-mono text-[9px] text-[#8f8f8f]">
                    {preset.hex}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Action Bar: Open Color Wheel Button & Hex Input */}
      <div className="pt-3 border-t border-[#ebebeb] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {/* Replaced Eyedropper with dedicated Color Wheel Trigger */}
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'wheel' ? 'presets' : 'wheel')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all text-xs font-semibold cursor-pointer shadow-2xs touch-manipulation ${
              viewMode === 'wheel'
                ? 'bg-[#171717] text-white border-[#171717]'
                : 'bg-white hover:bg-neutral-50 text-[#171717] border-[#ebebeb]'
            }`}
            title="Open 360° Color Wheel to pick custom hue, saturation, and brightness"
          >
            <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="url(#btnWheel)" strokeWidth="3" />
              <circle cx="12" cy="12" r="3.5" fill={currentColorHex} />
              <defs>
                <linearGradient id="btnWheel" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f43f5e" />
                  <stop offset="25%" stopColor="#eab308" />
                  <stop offset="50%" stopColor="#22c55e" />
                  <stop offset="75%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
              </defs>
            </svg>
            <span>{viewMode === 'wheel' ? 'Switch to Palette Presets' : 'Open 360° Color Wheel'}</span>
          </button>

          <div className="flex items-center gap-1.5 bg-[#fafafa] border border-[#ebebeb] rounded-lg px-2.5 py-1">
            <span className="text-xs text-[#8f8f8f] font-mono">HEX</span>
            <input
              type="text"
              value={customHex}
              onChange={handleCustomHexChange}
              placeholder="#F3EFE6"
              maxLength={7}
              className="w-20 bg-transparent text-xs font-mono font-medium text-[#171717] focus:outline-none uppercase"
            />
          </div>
        </div>

        <p className="text-[11px] text-[#8f8f8f]">
          Dynamic 3D wall paint renders in real-time
        </p>
      </div>
    </div>
  );
};

