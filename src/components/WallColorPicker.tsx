'use client';

import React, { useState, useEffect } from 'react';
import {
  ROOM_COLOR_PRESETS,
  RoomColorPreset,
  DEFAULT_DUMMY_COLOR,
  FLOOR_COLOR_PRESETS,
  FloorColorPreset,
  DEFAULT_DUMMY_FLOOR_COLOR
} from '@/utils/dummyRoomRenderer';
import { Palette, Check, RotateCcw, Layers } from 'lucide-react';
import { ColorWheel } from '@/components/ColorWheel';

interface WallColorPickerProps {
  currentColorHex: string;
  currentColorName?: string;
  onColorChange: (colorHex: string, colorName: string) => void;
  currentFloorColorHex?: string;
  currentFloorColorName?: string;
  onFloorColorChange?: (colorHex: string, colorName: string) => void;
}

export const WallColorPicker: React.FC<WallColorPickerProps> = ({
  currentColorHex,
  currentColorName,
  onColorChange,
  currentFloorColorHex = DEFAULT_DUMMY_FLOOR_COLOR.hex,
  currentFloorColorName = DEFAULT_DUMMY_FLOOR_COLOR.name,
  onFloorColorChange
}) => {
  const [activeTarget, setActiveTarget] = useState<'wall' | 'floor'>('wall');
  const [customWallHex, setCustomWallHex] = useState(currentColorHex);
  const [customFloorHex, setCustomFloorHex] = useState(currentFloorColorHex);
  const [activeWallTab, setActiveWallTab] = useState<'all' | 'neutral' | 'warm' | 'cool' | 'bold'>('all');
  const [activeFloorTab, setActiveFloorTab] = useState<'all' | 'wood' | 'tile' | 'neutral' | 'dark'>('all');
  const [viewMode, setViewMode] = useState<'presets' | 'wheel'>('presets');

  useEffect(() => {
    setCustomWallHex(currentColorHex);
  }, [currentColorHex]);

  useEffect(() => {
    setCustomFloorHex(currentFloorColorHex);
  }, [currentFloorColorHex]);

  const handleWallPresetSelect = (preset: RoomColorPreset) => {
    setCustomWallHex(preset.hex);
    onColorChange(preset.hex, preset.name);
  };

  const handleFloorPresetSelect = (preset: FloorColorPreset) => {
    setCustomFloorHex(preset.hex);
    if (onFloorColorChange) {
      onFloorColorChange(preset.hex, preset.name);
    }
  };

  const handleCustomWallHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.trim();
    if (!val.startsWith('#') && val.length > 0) {
      val = `#${val}`;
    }
    setCustomWallHex(val);

    if (/^#([0-9A-Fa-f]{3}){1,2}$/.test(val)) {
      const match = ROOM_COLOR_PRESETS.find(p => p.hex.toLowerCase() === val.toLowerCase());
      onColorChange(val, match ? match.name : `Custom Wall (${val.toUpperCase()})`);
    }
  };

  const handleCustomFloorHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.trim();
    if (!val.startsWith('#') && val.length > 0) {
      val = `#${val}`;
    }
    setCustomFloorHex(val);

    if (/^#([0-9A-Fa-f]{3}){1,2}$/.test(val)) {
      const match = FLOOR_COLOR_PRESETS.find(p => p.hex.toLowerCase() === val.toLowerCase());
      if (onFloorColorChange) {
        onFloorColorChange(val, match ? match.name : `Custom Floor (${val.toUpperCase()})`);
      }
    }
  };

  const handleResetToDefault = () => {
    handleWallPresetSelect(DEFAULT_DUMMY_COLOR);
    handleFloorPresetSelect(DEFAULT_DUMMY_FLOOR_COLOR);
  };

  const filteredWallPresets = activeWallTab === 'all'
    ? ROOM_COLOR_PRESETS
    : ROOM_COLOR_PRESETS.filter(p => p.category === activeWallTab);

  const filteredFloorPresets = activeFloorTab === 'all'
    ? FLOOR_COLOR_PRESETS
    : FLOOR_COLOR_PRESETS.filter(p => p.category === activeFloorTab);

  const activeHex = activeTarget === 'wall' ? currentColorHex : currentFloorColorHex;
  const activeName = activeTarget === 'wall' ? currentColorName : currentFloorColorName;
  const activeCustomHexInput = activeTarget === 'wall' ? customWallHex : customFloorHex;
  const handleActiveHexInputChange = activeTarget === 'wall' ? handleCustomWallHexChange : handleCustomFloorHexChange;
  const handleWheelColorChange = (hex: string, name: string) => {
    if (activeTarget === 'wall') {
      setCustomWallHex(hex);
      onColorChange(hex, name);
    } else if (onFloorColorChange) {
      setCustomFloorHex(hex);
      onFloorColorChange(hex, name);
    }
  };

  return (
    <div className="bg-white border border-[#ebebeb] rounded-xl p-4 shadow-xs space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#ebebeb]">
        {/* Left: Section Title & Subtitle */}
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-[#171717] text-white flex items-center justify-center shadow-xs shrink-0">
            {activeTarget === 'wall' ? (
              <Palette className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <Layers className="w-3.5 h-3.5 text-amber-300" />
            )}
          </div>
          <div>
            <h4 className="text-xs font-semibold text-[#171717]">
              Studio Room Customization
            </h4>
            <p className="text-[11px] text-[#8f8f8f]">
              {activeTarget === 'wall'
                ? 'Pick designer wall paint tones or customize with the 360° Color Wheel'
                : 'Pick architectural flooring finishes (oak, walnut, marble, slate) or custom color'}
            </p>
          </div>
        </div>

        {/* Right: Active Swatches Summary & Reset */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Dual Wall & Floor Summary Pills */}
          <div className="flex items-center gap-1.5 p-1 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-[11px]">
            {/* Wall Swatch */}
            <button
              type="button"
              onClick={() => setActiveTarget('wall')}
              className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                activeTarget === 'wall' ? 'bg-white shadow-2xs text-[#171717] font-semibold' : 'text-[#8f8f8f] hover:text-[#171717]'
              }`}
              title="Switch to Wall Color"
            >
              <span
                className="w-3 h-3 rounded-full border border-black/15 shadow-xs shrink-0"
                style={{ backgroundColor: currentColorHex }}
              />
              <span className="truncate max-w-[80px]">Wall: {currentColorName || currentColorHex}</span>
            </button>

            <span className="text-[#d4d4d4]">•</span>

            {/* Floor Swatch */}
            <button
              type="button"
              onClick={() => setActiveTarget('floor')}
              className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                activeTarget === 'floor' ? 'bg-white shadow-2xs text-[#171717] font-semibold' : 'text-[#8f8f8f] hover:text-[#171717]'
              }`}
              title="Switch to Floor Color"
            >
              <span
                className="w-3 h-3 rounded-full border border-black/15 shadow-xs shrink-0"
                style={{ backgroundColor: currentFloorColorHex }}
              />
              <span className="truncate max-w-[80px]">Floor: {currentFloorColorName || currentFloorColorHex}</span>
            </button>
          </div>

          {/* Reset button */}
          <button
            type="button"
            onClick={handleResetToDefault}
            title="Reset both wall & floor to defaults"
            className="p-1.5 text-[#8f8f8f] hover:text-[#171717] hover:bg-[#f2f2f2] rounded-md transition-colors cursor-pointer"
            aria-label="Reset colors to default"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Target Selector Bar: [ Wall Paint Color ] vs [ Floor Finish Color ] */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex p-1 bg-[#f2f2f2] rounded-xl border border-[#ebebeb]">
          <button
            type="button"
            onClick={() => setActiveTarget('wall')}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTarget === 'wall'
                ? 'bg-white text-[#171717] shadow-xs'
                : 'text-[#666666] hover:text-[#171717]'
            }`}
          >
            <Palette className={`w-3.5 h-3.5 ${activeTarget === 'wall' ? 'text-amber-500' : 'text-[#8f8f8f]'}`} />
            <span>Wall Paint Color</span>
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/15 ml-0.5 shrink-0"
              style={{ backgroundColor: currentColorHex }}
            />
          </button>

          <button
            type="button"
            onClick={() => setActiveTarget('floor')}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTarget === 'floor'
                ? 'bg-white text-[#171717] shadow-xs'
                : 'text-[#666666] hover:text-[#171717]'
            }`}
          >
            <Layers className={`w-3.5 h-3.5 ${activeTarget === 'floor' ? 'text-amber-500' : 'text-[#8f8f8f]'}`} />
            <span>Floor Finish Color</span>
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/15 ml-0.5 shrink-0"
              style={{ backgroundColor: currentFloorColorHex }}
            />
          </button>
        </div>

        {/* View Mode Switcher: Palette Presets vs 360° Color Wheel */}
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
              <circle cx="12" cy="12" r="9" stroke="url(#miniWheelTarget)" strokeWidth="3" />
              <circle cx="12" cy="12" r="3.5" fill={activeHex} />
              <defs>
                <linearGradient id="miniWheelTarget" x1="0%" y1="0%" x2="100%" y2="100%">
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
      </div>

      {/* VIEW MODE 1: INTERACTIVE 360° COLOR WHEEL */}
      {viewMode === 'wheel' ? (
        <div className="space-y-3 animate-in fade-in duration-200">
          <ColorWheel
            currentColorHex={activeHex}
            onColorChange={handleWheelColorChange}
          />
        </div>
      ) : activeTarget === 'wall' ? (
        /* VIEW MODE 2A: WALL COLOR PRESETS */
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Wall Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(['all', 'neutral', 'warm', 'cool', 'bold'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveWallTab(tab)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all capitalize whitespace-nowrap cursor-pointer ${
                  activeWallTab === tab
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
            {filteredWallPresets.map((preset) => {
              const isSelected = currentColorHex.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => handleWallPresetSelect(preset)}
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
                      <Check className={`w-4 h-4 ${['#FBFBFA', '#FAFAFA', '#F3EFE6', '#EAE4DA', '#D6CEBE'].includes(preset.hex) ? 'text-[#171717]' : 'text-white'} drop-shadow-sm`} />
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
      ) : (
        /* VIEW MODE 2B: FLOOR COLOR PRESETS */
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Floor Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {([
              { key: 'all', label: 'All Finishes' },
              { key: 'wood', label: 'Wood Planks' },
              { key: 'tile', label: 'Tile & Marble' },
              { key: 'neutral', label: 'Neutral & Loft' },
              { key: 'dark', label: 'Dark Timber' }
            ] as const).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveFloorTab(tab.key)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer ${
                  activeFloorTab === tab.key
                    ? 'bg-[#171717] text-white shadow-xs'
                    : 'text-[#8f8f8f] hover:text-[#171717] hover:bg-[#f2f2f2]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Preset Swatches Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {filteredFloorPresets.map((preset) => {
              const isSelected = currentFloorColorHex.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => handleFloorPresetSelect(preset)}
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
                      <Check className={`w-4 h-4 ${['#E8E2D8', '#ECEAE4', '#DDD4C4', '#DEC6AE', '#B8AFA6'].includes(preset.hex) ? 'text-[#171717]' : 'text-white'} drop-shadow-sm`} />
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
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'wheel' ? 'presets' : 'wheel')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all text-xs font-semibold cursor-pointer shadow-2xs touch-manipulation ${
              viewMode === 'wheel'
                ? 'bg-[#171717] text-white border-[#171717]'
                : 'bg-white hover:bg-neutral-50 text-[#171717] border-[#ebebeb]'
            }`}
            title={`Open 360° Color Wheel to pick custom hue for ${activeTarget === 'wall' ? 'wall' : 'floor'}`}
          >
            <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="url(#btnWheel)" strokeWidth="3" />
              <circle cx="12" cy="12" r="3.5" fill={activeHex} />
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
            <span>{viewMode === 'wheel' ? 'Switch to Palette Presets' : `360° ${activeTarget === 'wall' ? 'Wall' : 'Floor'} Color Wheel`}</span>
          </button>

          <div className="flex items-center gap-1.5 bg-[#fafafa] border border-[#ebebeb] rounded-lg px-2.5 py-1">
            <span className="text-xs text-[#8f8f8f] font-mono">HEX</span>
            <input
              type="text"
              value={activeCustomHexInput}
              onChange={handleActiveHexInputChange}
              placeholder={activeTarget === 'wall' ? '#F3EFE6' : '#DEC6AE'}
              maxLength={7}
              className="w-20 bg-transparent text-xs font-mono font-medium text-[#171717] focus:outline-none uppercase"
            />
          </div>
        </div>

        <p className="text-[11px] text-[#8f8f8f]">
          Dynamic 3D wall &amp; floor materials render in real-time
        </p>
      </div>
    </div>
  );
};
