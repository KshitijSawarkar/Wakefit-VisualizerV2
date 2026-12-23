'use client';

import React from 'react';
import {
  ROOM_SIZE_PRESETS,
  EmptyRoomDimensions,
  RoomLightingDirection,
  WallTrimStyle,
  DEFAULT_EMPTY_FLOOR_COLOR
} from '@/utils/emptyRoomRenderer';
import { WallColorPicker } from '@/components/WallColorPicker';
import { Maximize2, Sun, PanelTop, MoveHorizontal } from 'lucide-react';

interface EmptyRoomBuilderProps {
  dimensions: EmptyRoomDimensions;
  onDimensionsChange: (dims: EmptyRoomDimensions) => void;
  lightingDirection: RoomLightingDirection;
  onLightingChange: (dir: RoomLightingDirection) => void;
  wallTrim: WallTrimStyle;
  onWallTrimChange: (trim: WallTrimStyle) => void;
  wallColorHex: string;
  wallColorName: string;
  onWallColorChange: (hex: string, name: string) => void;
  floorColorHex?: string;
  floorColorName?: string;
  onFloorColorChange: (hex: string, name: string) => void;
}

const LIGHTING_OPTIONS: { id: RoomLightingDirection; label: string }[] = [
  { id: 'left', label: 'Left Window' },
  { id: 'center', label: 'Ambient' },
  { id: 'right', label: 'Right Window' }
];

const TRIM_OPTIONS: { id: WallTrimStyle; label: string }[] = [
  { id: 'smooth', label: 'Smooth Plaster' },
  { id: 'panel', label: 'Fluted Panel' },
  { id: 'moulding', label: 'Wall Moulding' }
];

export const EmptyRoomBuilder: React.FC<EmptyRoomBuilderProps> = ({
  dimensions,
  onDimensionsChange,
  lightingDirection,
  onLightingChange,
  wallTrim,
  onWallTrimChange,
  wallColorHex,
  wallColorName,
  onWallColorChange,
  floorColorHex = DEFAULT_EMPTY_FLOOR_COLOR.hex,
  floorColorName = DEFAULT_EMPTY_FLOOR_COLOR.name,
  onFloorColorChange
}) => {
  return (
    <div className="space-y-2.5">
      <div className="bg-white border border-[#ebebeb] rounded-xl p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#ebebeb]">
          <h4 className="text-xs font-semibold text-[#171717]">
            Room Size, Wall Trim &amp; Daylight
          </h4>
          <span className="font-mono text-[11px] font-medium text-[#171717] bg-[#fafafa] border border-[#ebebeb] px-2 py-0.5 rounded-[5px]">
            {dimensions.widthFt} × {dimensions.depthFt} × {dimensions.ceilingFt} ft
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-medium text-[#4d4d4d] flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5 text-[#8f8f8f]" />
              <span>Room Footprint</span>
            </label>
            <span className="font-mono text-[10px] text-[#8f8f8f]">
              Back wall {dimensions.widthFt} ft ({Math.round(dimensions.widthFt * 12)}″)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ROOM_SIZE_PRESETS.map((preset) => {
              const isSelected =
                preset.dimensions.widthFt === dimensions.widthFt &&
                preset.dimensions.depthFt === dimensions.depthFt;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onDimensionsChange(preset.dimensions)}
                  className={`p-2.5 rounded-[6px] border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#171717] bg-[#fafafa] text-[#171717]'
                      : 'border-[#ebebeb] bg-white hover:border-[#b5b5b5] text-[#4d4d4d]'
                  }`}
                >
                  <span className="block text-xs font-medium text-[#171717]">{preset.label}</span>
                  <span className="block font-mono text-[10px] text-[#8f8f8f] mt-0.5">
                    {preset.dimensions.widthFt} × {preset.dimensions.depthFt} ft
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-1 flex items-center gap-3">
            <MoveHorizontal className="w-3.5 h-3.5 text-[#8f8f8f] shrink-0" />
            <input
              type="range"
              min={8}
              max={22}
              step={1}
              value={dimensions.widthFt}
              onChange={(e) =>
                onDimensionsChange({
                  ...dimensions,
                  widthFt: Number(e.target.value)
                })
              }
              aria-label="Custom back wall width in feet"
              className="w-full accent-[#171717] cursor-pointer"
            />
            <span className="font-mono text-[11px] font-medium text-[#171717] shrink-0 w-12 text-right">
              {dimensions.widthFt} ft
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#f2f2f2]">
          <div className="space-y-2">
            <label className="text-[11px] font-medium text-[#4d4d4d] flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5 text-[#8f8f8f]" />
              <span>Daylight Direction</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {LIGHTING_OPTIONS.map((opt) => {
                const active = lightingDirection === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onLightingChange(opt.id)}
                    className={`px-2 py-2 rounded-[6px] border text-center transition-colors cursor-pointer ${
                      active
                        ? 'border-[#171717] bg-[#171717] text-white'
                        : 'border-[#ebebeb] bg-white hover:border-[#b5b5b5] text-[#4d4d4d]'
                    }`}
                  >
                    <span className="block text-[11px] font-medium leading-tight">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-medium text-[#4d4d4d] flex items-center gap-1.5">
              <PanelTop className="w-3.5 h-3.5 text-[#8f8f8f]" />
              <span>Wall Architecture</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {TRIM_OPTIONS.map((opt) => {
                const active = wallTrim === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onWallTrimChange(opt.id)}
                    className={`px-2 py-2 rounded-[6px] border text-center transition-colors cursor-pointer ${
                      active
                        ? 'border-[#171717] bg-[#171717] text-white'
                        : 'border-[#ebebeb] bg-white hover:border-[#b5b5b5] text-[#4d4d4d]'
                    }`}
                  >
                    <span className="block text-[11px] font-medium leading-tight">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <WallColorPicker
        currentColorHex={wallColorHex}
        currentColorName={wallColorName}
        onColorChange={onWallColorChange}
        currentFloorColorHex={floorColorHex}
        currentFloorColorName={floorColorName}
        onFloorColorChange={onFloorColorChange}
      />
    </div>
  );
};
