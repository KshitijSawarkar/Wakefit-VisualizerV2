'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  CameraViewMode,
  FLOOR_MATERIALS,
  FURNITURE_3D_CATALOG,
  PlacedFurniture3D,
  ROOM_3D_PRESETS,
  Room3DConfig,
  RoomOpening,
  WALL_SWATCHES
} from '@/lib/room3d/types';
import { Room3DCanvas, Room3DCanvasHandle } from '@/components/Room3DCanvas';
import {
  Box,
  Layers,
  Eye,
  Ruler,
  Plus,
  Minus,
  Maximize2,
  Camera,
  RotateCcw,
  RotateCw,
  Trash2,
  DoorOpen,
  Square,
  Armchair,
  Bed,
  Tv,
  Table2,
  Refrigerator,
  AirVent
} from 'lucide-react';

interface InlineInteractiveEmptyRoomProps {
  mode: 'sofa' | 'bed';
  onOpenFullscreen: (roomId: string) => void;
  onCaptureToVisualizer: (payload: {
    dataUrl: string;
    config: Room3DConfig;
    placedItems: PlacedFurniture3D[];
  }) => void;
}

export const InlineInteractiveEmptyRoom: React.FC<InlineInteractiveEmptyRoomProps> = ({
  mode,
  onOpenFullscreen,
  onCaptureToVisualizer
}) => {
  const canvasRef = useRef<Room3DCanvasHandle>(null);
  const isBed = mode === 'bed';

  const modePresets = useMemo(
    () => ROOM_3D_PRESETS.filter((r) => (isBed ? r.category === 'bedroom' : r.category === 'living')),
    [isBed]
  );

  const [config, setConfig] = useState<Room3DConfig>(() => {
    const initial = modePresets[0] || ROOM_3D_PRESETS[0];
    return {
      ...initial,
      wallColors: { ...initial.wallColors },
      openings: initial.openings.map((o) => ({ ...o }))
    };
  });
  const [viewMode, setViewMode] = useState<CameraViewMode>('wall_north');
  const [showDimensions, setShowDimensions] = useState(false);
  const [placedItems, setPlacedItems] = useState<PlacedFurniture3D[]>([]);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [selectedOpeningId, setSelectedOpeningId] = useState<string | null>(null);
  const [quickPanel, setQuickPanel] = useState<'paint' | 'floor' | 'openings' | 'size'>('paint');

  const selectedItem = placedItems.find((i) => i.instanceId === selectedInstanceId) || null;
  const selectedOpening = config.openings.find((o) => o.id === selectedOpeningId) || null;

  const handleMoveOpening = (id: string, offsetFt: number, sillHeightFt?: number) => {
    setConfig((prev) => ({
      ...prev,
      openings: prev.openings.map((op) =>
        op.id === id
          ? {
              ...op,
              offsetFt,
              sillHeightFt: op.type === 'window' && typeof sillHeightFt === 'number' ? sillHeightFt : op.sillHeightFt
            }
          : op
      )
    }));
  };

  const handleUpdateOpening = (id: string, patch: Partial<RoomOpening>) => {
    setConfig((prev) => ({
      ...prev,
      openings: prev.openings.map((op) => (op.id === id ? { ...op, ...patch } : op))
    }));
  };

  const handleSwitchPreset = (preset: Room3DConfig) => {
    setConfig({
      ...preset,
      wallColors: { ...preset.wallColors },
      openings: preset.openings.map((o) => ({ ...o }))
    });
    setPlacedItems([]);
    setSelectedInstanceId(null);
  };

  const handleWallColor = (hex: string) => {
    setConfig((prev) => ({
      ...prev,
      wallColors: { north: hex, east: hex, south: hex, west: hex }
    }));
  };

  const handlePlaceKind = (kind: (typeof FURNITURE_3D_CATALOG)[number]['kind']) => {
    const catItem = FURNITURE_3D_CATALOG.find((c) => c.kind === kind) || FURNITURE_3D_CATALOG[0];
    const isWallItem =
      catItem.kind === 'bed_queen' ||
      catItem.kind === 'bed_king' ||
      catItem.kind === 'tv_unit' ||
      catItem.kind === 'fridge' ||
      catItem.kind === 'ac_unit';
    const stagger = (placedItems.length % 4) * 1.1 - 1.1;
    const next: PlacedFurniture3D = {
      instanceId: `inline-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      catalogId: catItem.id,
      name: catItem.name,
      category: catItem.category,
      kind: catItem.kind,
      widthFt: catItem.widthFt,
      depthFt: catItem.depthFt,
      heightFt: catItem.heightFt,
      mountHeightFt: catItem.mountHeightFt,
      xFt: Math.max(-config.widthFt / 2 + 1.8, Math.min(config.widthFt / 2 - 1.8, stagger)),
      zFt: isWallItem ? -config.depthFt / 2 + catItem.depthFt / 2 + 0.25 : 0,
      rotationDeg: 0,
      colorHex: catItem.defaultColor,
      priceInr: catItem.priceInr
    };
    setPlacedItems((prev) => [...prev, next]);
    setSelectedInstanceId(next.instanceId);
  };

  const handlePlaceStarterItem = () => {
    handlePlaceKind(isBed ? 'bed_queen' : 'sofa_3s');
  };

  const handleAddOpening = (type: 'window' | 'door') => {
    const op: RoomOpening =
      type === 'window'
        ? {
            id: `win-${Date.now()}`,
            type: 'window',
            wall: 'west',
            offsetFt: 0,
            widthFt: 4.5,
            heightFt: 4,
            sillHeightFt: 3,
            style: 'sliding',
            frameColor: '#EAEAEA'
          }
        : {
            id: `door-${Date.now()}`,
            type: 'door',
            wall: 'east',
            offsetFt: 0,
            widthFt: 3,
            heightFt: 7,
            sillHeightFt: 0,
            style: 'flush',
            frameColor: '#F5F5F5'
          };
    setConfig((prev) => ({ ...prev, openings: [...prev.openings, op] }));
  };

  const handleRotate = (delta: number) => {
    if (!selectedInstanceId) return;
    setPlacedItems((prev) =>
      prev.map((it) =>
        it.instanceId === selectedInstanceId
          ? { ...it, rotationDeg: (it.rotationDeg + delta + 360) % 360 }
          : it
      )
    );
  };

  const handleMove = (id: string, xFt: number, zFt: number) => {
    setPlacedItems((prev) => prev.map((it) => (it.instanceId === id ? { ...it, xFt, zFt } : it)));
  };

  const handleCapture = () => {
    const dataUrl = canvasRef.current?.captureSnapshot();
    if (!dataUrl) return;
    onCaptureToVisualizer({ dataUrl, config, placedItems });
  };

  return (
    <div className="rounded-2xl border border-[#ebebeb] bg-white overflow-hidden shadow-xs">
      {/* Top Preset & Actions Strip */}
      <div className="px-3 py-2.5 border-b border-[#ebebeb] bg-[#fafafa] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {modePresets.map((preset) => {
            const active = config.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSwitchPreset(preset)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#171717] text-white border-[#171717]'
                    : 'bg-white text-[#4d4d4d] border-[#ebebeb] hover:border-[#b5b5b5]'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handlePlaceStarterItem}
            className="btn-square-sm text-[11px] py-1 px-2 text-[#171717]"
            title={`Place a fixed-size ${isBed ? 'bed' : 'sofa'}`}
          >
            {isBed ? <Bed className="w-3.5 h-3.5" /> : <Armchair className="w-3.5 h-3.5" />}
            <span>+{isBed ? 'Bed' : 'Sofa'}</span>
          </button>
          <button
            type="button"
            onClick={() => handlePlaceKind('tv_unit')}
            className="btn-square-sm text-[11px] py-1 px-2 text-[#171717]"
            title="Add 55-inch wall-mounted Smart TV"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>+TV</span>
          </button>
          <button
            type="button"
            onClick={() => handlePlaceKind('coffee_table')}
            className="btn-square-sm text-[11px] py-1 px-2 text-[#171717]"
            title="Add modern oval tea table"
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>+Tea Table</span>
          </button>
          <button
            type="button"
            onClick={() => handlePlaceKind('fridge')}
            className="btn-square-sm text-[11px] py-1 px-2 text-[#171717]"
            title="Add double-door fridge"
          >
            <Refrigerator className="w-3.5 h-3.5" />
            <span>+Fridge</span>
          </button>
          <button
            type="button"
            onClick={() => handlePlaceKind('ac_unit')}
            className="btn-square-sm text-[11px] py-1 px-2 text-[#171717]"
            title="Add wall-mounted split AC"
          >
            <AirVent className="w-3.5 h-3.5" />
            <span>+AC</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenFullscreen(config.id)}
            className="btn-square-sm text-[11px] py-1 px-2.5 text-[#171717]"
            title="Open Fullscreen 3D Empty Room Designer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Fullscreen</span>
          </button>

          <button
            type="button"
            onClick={handleCapture}
            className="btn-pill-primary text-[11px] px-3.5 py-1.5 min-h-[30px]"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Use 3-Side View</span>
          </button>
        </div>
      </div>

      {/* Interactive 3D WebGL Viewport */}
      <div className="relative w-full h-[290px] sm:h-[340px] bg-[#d8d8d8]">
        <Room3DCanvas
          ref={canvasRef}
          config={config}
          viewMode={viewMode}
          placedItems={placedItems}
          selectedInstanceId={selectedInstanceId}
          selectedOpeningId={selectedOpeningId}
          showDimensions={showDimensions}
          onSelectInstance={setSelectedInstanceId}
          onMoveInstance={handleMove}
          onSelectOpening={(id) => {
            setSelectedOpeningId(id);
            if (id) setQuickPanel('openings');
          }}
          onMoveOpening={handleMoveOpening}
        />

        {/* Subtle interactive tip */}
        <span className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-xs text-white text-[10px] font-medium">
          Drag walls to orbit · Drag doors, windows &amp; furniture to move
        </span>

        {/* Right Zoom Controls */}
        <div className="absolute top-2.5 right-2.5 bg-white/95 backdrop-blur-md border border-[#ebebeb] rounded-full shadow-md flex flex-col overflow-hidden">
          <button
            type="button"
            onClick={() => canvasRef.current?.zoomIn()}
            className="w-8 h-8 flex items-center justify-center text-[#171717] hover:bg-[#f2f2f2] border-b border-[#ebebeb] cursor-pointer"
            title="Zoom in"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => canvasRef.current?.zoomOut()}
            className="w-8 h-8 flex items-center justify-center text-[#171717] hover:bg-[#f2f2f2] cursor-pointer"
            title="Zoom out"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Selected Furniture Inline Controls */}
        {selectedItem && (
          <div className="absolute top-11 left-2.5 bg-white/95 backdrop-blur-md border border-[#ebebeb] rounded-full shadow-md px-2.5 py-1 flex items-center gap-1.5 text-[11px]">
            <span className="font-semibold text-[#171717] max-w-[120px] truncate">
              {selectedItem.name}
            </span>
            <span className="font-mono text-[9px] text-[#8f8f8f] border-r border-[#ebebeb] pr-1.5 hidden sm:inline">
              {selectedItem.widthFt.toFixed(1)}×{selectedItem.depthFt.toFixed(1)} ft locked
            </span>
            <button
              type="button"
              onClick={() => handleRotate(-45)}
              className="p-1 rounded-full hover:bg-[#f2f2f2] cursor-pointer"
              title="Rotate -45°"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => handleRotate(45)}
              className="p-1 rounded-full hover:bg-[#f2f2f2] cursor-pointer"
              title="Rotate +45°"
            >
              <RotateCw className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPlacedItems((p) => p.filter((x) => x.instanceId !== selectedItem.instanceId));
                setSelectedInstanceId(null);
              }}
              className="p-1 rounded-full hover:bg-rose-50 text-rose-600 cursor-pointer"
              title="Remove"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Selected Window/Door Inline Floating Action Bar */}
        {selectedOpening && (
          <div className="absolute top-11 left-2.5 bg-white/95 backdrop-blur-md border border-[#0070f3]/40 rounded-full shadow-md px-2.5 py-1 flex items-center gap-1.5 text-[11px] flex-wrap">
            <span className="font-semibold text-[#171717] capitalize">
              {selectedOpening.type}
            </span>
            <div className="flex items-center gap-0.5 px-1 border-x border-[#ebebeb]">
              {(
                [
                  { id: 'west', label: 'Left' },
                  { id: 'north', label: 'Back' },
                  { id: 'east', label: 'Right' }
                ] as const
              ).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => handleUpdateOpening(selectedOpening.id, { wall: w.id })}
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium cursor-pointer ${
                    selectedOpening.wall === w.id
                      ? 'bg-[#0070f3] text-white'
                      : 'text-[#4d4d4d] hover:bg-[#f2f2f2]'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                handleUpdateOpening(selectedOpening.id, { offsetFt: selectedOpening.offsetFt - 1 })
              }
              className="px-1.5 py-0.5 rounded-full hover:bg-[#f2f2f2] cursor-pointer text-[11px]"
              title="Move left"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() =>
                handleUpdateOpening(selectedOpening.id, { offsetFt: selectedOpening.offsetFt + 1 })
              }
              className="px-1.5 py-0.5 rounded-full hover:bg-[#f2f2f2] cursor-pointer text-[11px]"
              title="Move right"
            >
              →
            </button>
            <button
              type="button"
              onClick={() => {
                setConfig((prev) => ({
                  ...prev,
                  openings: prev.openings.filter((x) => x.id !== selectedOpening.id)
                }));
                setSelectedOpeningId(null);
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[10px] font-semibold text-rose-700 cursor-pointer"
              title={`Remove ${selectedOpening.type}`}
            >
              <Trash2 className="w-3 h-3" />
              <span>Remove</span>
            </button>
          </div>
        )}

        {/* Bottom Camera Pill Bar */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md border border-[#ebebeb] rounded-full shadow-md px-1.5 py-1 flex items-center gap-0.5 text-[11px]">
          {(
            [
              { id: 'wall_north', label: '3-Side', icon: <Square className="w-3 h-3" /> },
              { id: 'inside', label: 'Inside', icon: <Eye className="w-3 h-3" /> },
              { id: 'dollhouse', label: 'Dollhouse', icon: <Box className="w-3 h-3" /> },
              { id: 'top', label: 'Top', icon: <Layers className="w-3 h-3" /> }
            ] as const
          ).map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setViewMode(v.id)}
              className={`px-2.5 py-1 rounded-full font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                viewMode === v.id
                  ? 'bg-[#e8e8e6] text-[#171717]'
                  : 'text-[#4d4d4d] hover:text-[#171717]'
              }`}
            >
              {v.icon}
              <span>{v.label}</span>
            </button>
          ))}
          <span className="h-4 w-px bg-[#ebebeb] mx-0.5" />
          <button
            type="button"
            onClick={() => setShowDimensions((d) => !d)}
            className={`p-1.5 rounded-full cursor-pointer ${
              showDimensions ? 'bg-[#e8e8e6] text-[#171717]' : 'text-[#4d4d4d] hover:text-[#171717]'
            }`}
            title="Toggle 3D dimension labels"
          >
            <Ruler className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Quick Customizer Strip (Wall Color / Floor / Windows & Doors / Size) */}
      <div className="p-3 border-t border-[#ebebeb] bg-white space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex p-0.5 bg-[#f2f2f2] rounded-[6px] border border-[#ebebeb] text-[11px]">
            {(
              [
                { id: 'paint', label: 'Wall Color' },
                { id: 'floor', label: 'Floor' },
                { id: 'openings', label: `Windows & Doors (${config.openings.length})` },
                { id: 'size', label: `Size (${config.widthFt}×${config.depthFt} ft)` }
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setQuickPanel(t.id)}
                className={`px-2.5 py-1 rounded-[5px] font-medium cursor-pointer transition-colors ${
                  quickPanel === t.id
                    ? 'bg-white text-[#171717] shadow-2xs'
                    : 'text-[#8f8f8f] hover:text-[#171717]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <span className="font-mono text-[10px] text-[#8f8f8f]">
            {placedItems.length} item{placedItems.length === 1 ? '' : 's'} placed
          </span>
        </div>

        {quickPanel === 'paint' && (
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
            {WALL_SWATCHES.map((s) => {
              const active = config.wallColors.north.toLowerCase() === s.hex.toLowerCase();
              return (
                <button
                  key={s.hex}
                  type="button"
                  title={s.name}
                  onClick={() => handleWallColor(s.hex)}
                  className={`h-6 rounded-md border cursor-pointer transition-transform ${
                    active ? 'border-[#171717] ring-1 ring-[#171717] scale-105' : 'border-black/15 hover:scale-105'
                  }`}
                  style={{ backgroundColor: s.hex }}
                />
              );
            })}
          </div>
        )}

        {quickPanel === 'floor' && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            {FLOOR_MATERIALS.map((f) => {
              const active = config.floorMaterial === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({ ...prev, floorMaterial: f.id, floorTint: f.hex }))
                  }
                  className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] font-medium cursor-pointer ${
                    active
                      ? 'border-[#171717] bg-[#fafafa] ring-1 ring-[#171717]'
                      : 'border-[#ebebeb] bg-white hover:border-[#b5b5b5]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-sm border border-black/15"
                    style={{ backgroundColor: f.hex }}
                  />
                  <span>{f.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {quickPanel === 'openings' && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAddOpening('window')}
                className="btn-square-sm text-[11px] py-1 px-2.5"
              >
                <Square className="w-3 h-3 text-[#0070f3]" />
                <span>+ Window</span>
              </button>
              <button
                type="button"
                onClick={() => handleAddOpening('door')}
                className="btn-square-sm text-[11px] py-1 px-2.5"
              >
                <DoorOpen className="w-3 h-3 text-[#171717]" />
                <span>+ Door</span>
              </button>
              {config.openings.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setConfig((prev) => ({ ...prev, openings: [] }));
                    setSelectedOpeningId(null);
                  }}
                  className="btn-square-sm text-[11px] py-1 px-2.5 text-rose-600 border-rose-200 hover:bg-rose-50"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Remove All</span>
                </button>
              )}
              <span className="text-[10px] text-[#8f8f8f] ml-1">
                Tip: drag any door or window directly on the walls
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {config.openings.map((op) => {
                const isSel = selectedOpeningId === op.id;
                return (
                  <div
                    key={op.id}
                    onClick={() => setSelectedOpeningId(op.id)}
                    className={`p-2 rounded-lg border text-[11px] space-y-1.5 cursor-pointer transition-colors ${
                      isSel
                        ? 'border-[#0070f3] bg-[#0070f3]/5'
                        : 'border-[#ebebeb] bg-[#fafafa] hover:border-[#b5b5b5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#171717] capitalize flex items-center gap-1">
                        {op.type === 'window' ? (
                          <Square className="w-3 h-3 text-[#0070f3]" />
                        ) : (
                          <DoorOpen className="w-3 h-3 text-[#171717]" />
                        )}
                        {op.type}
                      </span>
                      <div className="flex items-center gap-1">
                        {(['west', 'north', 'east'] as const).map((wId) => (
                          <button
                            key={wId}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpdateOpening(op.id, { wall: wId });
                            }}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-medium cursor-pointer ${
                              op.wall === wId
                                ? 'bg-[#171717] text-white'
                                : 'bg-white border border-[#ebebeb] text-[#4d4d4d]'
                            }`}
                          >
                            {wId === 'west' ? 'Left' : wId === 'north' ? 'Back' : 'Right'}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfig((prev) => ({
                              ...prev,
                              openings: prev.openings.filter((x) => x.id !== op.id)
                            }));
                            if (selectedOpeningId === op.id) setSelectedOpeningId(null);
                          }}
                          className="inline-flex items-center gap-0.5 text-[10px] font-medium text-rose-600 hover:bg-rose-50 px-1.5 py-0.5 rounded cursor-pointer"
                          title={`Remove ${op.type}`}
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[#8f8f8f] shrink-0">Move</span>
                      <input
                        type="range"
                        min={-6}
                        max={6}
                        step={0.25}
                        value={op.offsetFt}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          handleUpdateOpening(op.id, { offsetFt: Number(e.target.value) })
                        }
                        className="w-full accent-[#0070f3] cursor-pointer"
                      />
                      <span className="font-mono text-[10px] text-[#171717] shrink-0 w-10 text-right">
                        {op.offsetFt.toFixed(1)}ft
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {quickPanel === 'size' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
            {(
              [
                { key: 'widthFt', label: 'Width', min: 8, max: 24 },
                { key: 'depthFt', label: 'Depth', min: 8, max: 22 },
                { key: 'heightFt', label: 'Ceiling', min: 8, max: 13 }
              ] as const
            ).map((dim) => (
              <label key={dim.key} className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#4d4d4d]">{dim.label}</span>
                  <span className="font-mono font-semibold text-[#171717]">
                    {config[dim.key].toFixed(1)} ft
                  </span>
                </div>
                <input
                  type="range"
                  min={dim.min}
                  max={dim.max}
                  step={0.5}
                  value={config[dim.key]}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, [dim.key]: Number(e.target.value) }))
                  }
                  className="w-full accent-[#171717] cursor-pointer"
                />
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
