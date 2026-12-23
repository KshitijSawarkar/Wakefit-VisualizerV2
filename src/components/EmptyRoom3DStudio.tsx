'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CameraViewMode,
  DoorStyle,
  FLOOR_MATERIALS,
  FURNITURE_3D_CATALOG,
  FurnitureCatalog3DItem,
  PlacedFurniture3D,
  ROOM_3D_PRESETS,
  Room3DConfig,
  RoomOpening,
  WALL_SWATCHES,
  WallId,
  WindowStyle
} from '@/lib/room3d/types';
import { Room3DCanvas, Room3DCanvasHandle } from '@/components/Room3DCanvas';
import {
  render3DRoomDollhouseThumbnails,
  renderFurniture3DThumbnails
} from '@/lib/room3d/snapshotRenderer';
import {
  Plus,
  Minus,
  Box,
  Layers,
  Eye,
  ChevronDown,
  Palette,
  Ruler,
  SlidersHorizontal,
  Search,
  List,
  Home,
  RotateCcw,
  RotateCw,
  Copy,
  Trash2,
  Download,
  Upload,
  Camera,
  X,
  ArrowRight,
  DoorOpen,
  Square,
  Check
} from 'lucide-react';

interface EmptyRoom3DStudioProps {
  initialRoomId?: string;
  mode: 'sofa' | 'bed';
  onClose?: () => void;
  onUseSnapshot: (payload: {
    dataUrl: string;
    config: Room3DConfig;
    placedItems: PlacedFurniture3D[];
  }) => void;
  fullscreen?: boolean;
}

type SidebarTab = 'add' | 'rooms' | 'list' | 'edit';

const WALL_LABELS: Record<WallId, string> = {
  north: 'Back (North)',
  east: 'Right (East)',
  south: 'Front (South)',
  west: 'Left (West)'
};

const WINDOW_STYLES: { id: WindowStyle; label: string }[] = [
  { id: 'sliding', label: 'Sliding' },
  { id: 'casement', label: 'Casement' },
  { id: 'panoramic', label: 'Panoramic Grid' }
];

const DOOR_STYLES: { id: DoorStyle; label: string }[] = [
  { id: 'flush', label: 'Flush Modern' },
  { id: 'panel', label: 'Classic Panel' },
  { id: 'balcony_glass', label: 'Balcony Glass' },
  { id: 'double', label: 'Double Door' }
];

const CATEGORY_TABS: { id: 'all' | FurnitureCatalog3DItem['category']; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'sofas', label: 'Sofas' },
  { id: 'beds', label: 'Beds' },
  { id: 'tables', label: 'Tables' },
  { id: 'appliances', label: 'TV / Fridge / AC' },
  { id: 'wardrobes', label: 'Wardrobes' },
  { id: 'storage', label: 'Storage' },
  { id: 'rugs', label: 'Rugs' }
];

export const EmptyRoom3DStudio: React.FC<EmptyRoom3DStudioProps> = ({
  initialRoomId,
  mode,
  onClose,
  onUseSnapshot,
  fullscreen = true
}) => {
  const canvasRef = useRef<Room3DCanvasHandle>(null);
  const glbInputRef = useRef<HTMLInputElement>(null);

  const defaultPreset = useMemo(() => {
    if (initialRoomId) {
      const found = ROOM_3D_PRESETS.find((p) => p.id === initialRoomId);
      if (found) return found;
    }
    return (
      ROOM_3D_PRESETS.find((p) => p.category === (mode === 'bed' ? 'bedroom' : 'living')) ||
      ROOM_3D_PRESETS[0]
    );
  }, [initialRoomId, mode]);

  const [config, setConfig] = useState<Room3DConfig>(() => ({
    ...defaultPreset,
    wallColors: { ...defaultPreset.wallColors },
    openings: defaultPreset.openings.map((o) => ({ ...o }))
  }));
  const [viewMode, setViewMode] = useState<CameraViewMode>('wall_north');
  const [sideMenuOpen, setSideMenuOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('add');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | FurnitureCatalog3DItem['category']>(
    mode === 'bed' ? 'beds' : 'sofas'
  );
  const [wallTarget, setWallTarget] = useState<'all' | WallId>('all');
  const [placedItems, setPlacedItems] = useState<PlacedFurniture3D[]>([]);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [selectedOpeningId, setSelectedOpeningId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [presetThumbs, setPresetThumbs] = useState<Record<string, string>>({});
  const [furnitureThumbs, setFurnitureThumbs] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      setPresetThumbs(render3DRoomDollhouseThumbnails(ROOM_3D_PRESETS, 480, 300));
    } catch {
      // Fallback safely if WebGL unavailable
    }
    try {
      setFurnitureThumbs(renderFurniture3DThumbnails(FURNITURE_3D_CATALOG, 320, 220));
    } catch {
      // Fallback safely if WebGL unavailable
    }
  }, []);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((cur) => (cur === msg ? null : cur)), 3200);
  };

  const totalPrice = useMemo(
    () => placedItems.reduce((sum, i) => sum + i.priceInr, 0),
    [placedItems]
  );

  const selectedItem = useMemo(
    () => placedItems.find((i) => i.instanceId === selectedInstanceId) || null,
    [placedItems, selectedInstanceId]
  );

  const selectedOpening = useMemo(
    () => config.openings.find((o) => o.id === selectedOpeningId) || null,
    [config.openings, selectedOpeningId]
  );

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FURNITURE_3D_CATALOG.filter((item) => {
      const catOk = activeCategory === 'all' || item.category === activeCategory;
      const qOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [activeCategory, searchQuery]);

  const handleLoadRoomPreset = (preset: Room3DConfig) => {
    setConfig({
      ...preset,
      wallColors: { ...preset.wallColors },
      openings: preset.openings.map((o) => ({ ...o }))
    });
    setPlacedItems([]);
    setSelectedInstanceId(null);
    flashNotice(`Loaded "${preset.name}" (${preset.widthFt}×${preset.depthFt} ft).`);
  };

  const handlePlaceItem = (catalogItem: FurnitureCatalog3DItem) => {
    const stagger = (placedItems.length % 5) * 0.65 - 0.65;
    const isWallItem =
      catalogItem.kind === 'wardrobe_3d' ||
      catalogItem.kind === 'bed_king' ||
      catalogItem.kind === 'bed_queen' ||
      catalogItem.kind === 'bed_single' ||
      catalogItem.kind === 'tv_unit' ||
      catalogItem.kind === 'fridge' ||
      catalogItem.kind === 'ac_unit';

    const newItem: PlacedFurniture3D = {
      instanceId: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      catalogId: catalogItem.id,
      name: catalogItem.name,
      category: catalogItem.category,
      kind: catalogItem.kind,
      widthFt: catalogItem.widthFt,
      depthFt: catalogItem.depthFt,
      heightFt: catalogItem.heightFt,
      mountHeightFt: catalogItem.mountHeightFt,
      xFt: Math.max(-config.widthFt / 2 + 2, Math.min(config.widthFt / 2 - 2, stagger)),
      zFt: isWallItem ? -config.depthFt / 2 + catalogItem.depthFt / 2 + 0.25 : stagger * 0.8,
      rotationDeg: 0,
      colorHex: catalogItem.defaultColor,
      priceInr: catalogItem.priceInr
    };

    setPlacedItems((prev) => [...prev, newItem]);
    setSelectedInstanceId(newItem.instanceId);
    flashNotice(`Placed ${catalogItem.name}. Drag anywhere on the floor to reposition.`);
  };

  const handleMoveInstance = (id: string, xFt: number, zFt: number) => {
    setPlacedItems((prev) =>
      prev.map((it) => (it.instanceId === id ? { ...it, xFt, zFt } : it))
    );
  };

  const handleRotateSelected = (delta: number) => {
    if (!selectedInstanceId) return;
    setPlacedItems((prev) =>
      prev.map((it) =>
        it.instanceId === selectedInstanceId
          ? { ...it, rotationDeg: (it.rotationDeg + delta + 360) % 360 }
          : it
      )
    );
  };

  const handleColorSelected = (hex: string) => {
    if (!selectedInstanceId) return;
    setPlacedItems((prev) =>
      prev.map((it) => (it.instanceId === selectedInstanceId ? { ...it, colorHex: hex } : it))
    );
  };

  const handleDuplicateSelected = () => {
    if (!selectedItem) return;
    const copy: PlacedFurniture3D = {
      ...selectedItem,
      instanceId: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      xFt: Math.min(config.widthFt / 2 - 1.5, selectedItem.xFt + 1.2),
      zFt: Math.min(config.depthFt / 2 - 1.5, selectedItem.zFt + 1.0)
    };
    setPlacedItems((prev) => [...prev, copy]);
    setSelectedInstanceId(copy.instanceId);
  };

  const handleDeleteSelected = () => {
    if (!selectedInstanceId) return;
    setPlacedItems((prev) => prev.filter((it) => it.instanceId !== selectedInstanceId));
    setSelectedInstanceId(null);
  };

  const handleSetWallColor = (hex: string) => {
    setConfig((prev) => {
      if (wallTarget === 'all') {
        return {
          ...prev,
          wallColors: { north: hex, east: hex, south: hex, west: hex }
        };
      }
      return {
        ...prev,
        wallColors: { ...prev.wallColors, [wallTarget]: hex }
      };
    });
  };

  const handleAddOpening = (type: 'window' | 'door') => {
    const newOp: RoomOpening =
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
    setConfig((prev) => ({ ...prev, openings: [...prev.openings, newOp] }));
    flashNotice(`Added new ${type} on ${WALL_LABELS[newOp.wall]}.`);
  };

  const handleUpdateOpening = (id: string, patch: Partial<RoomOpening>) => {
    setConfig((prev) => ({
      ...prev,
      openings: prev.openings.map((op) => (op.id === id ? { ...op, ...patch } : op))
    }));
  };

  const handleRemoveOpening = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      openings: prev.openings.filter((op) => op.id !== id)
    }));
    if (selectedOpeningId === id) setSelectedOpeningId(null);
  };

  const handleClearAllOpenings = () => {
    setConfig((prev) => ({ ...prev, openings: [] }));
    setSelectedOpeningId(null);
    flashNotice('Removed all doors & windows.');
  };

  const handleSendToAi = () => {
    const dataUrl = canvasRef.current?.captureSnapshot();
    if (!dataUrl) return;
    onUseSnapshot({ dataUrl, config, placedItems });
  };

  const handleGlbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await canvasRef.current?.importGlbFile(file);
    } catch {
      flashNotice('Could not parse that GLB/GLTF file. Please try another binary .glb model.');
    } finally {
      e.target.value = '';
    }
  };

  const selectedCatalogDef = selectedItem
    ? FURNITURE_3D_CATALOG.find((c) => c.id === selectedItem.catalogId)
    : null;

  return (
    <div
      className={
        fullscreen
          ? 'fixed inset-0 z-[9990] w-screen h-[100dvh] bg-[#fafafa] flex flex-col overflow-hidden'
          : 'relative w-full h-[640px] rounded-2xl border border-[#ebebeb] bg-[#fafafa] flex flex-col overflow-hidden shadow-sm'
      }
    >
      <input
        ref={glbInputRef}
        type="file"
        accept=".glb,.gltf"
        onChange={handleGlbUpload}
        className="hidden"
      />

      {/* TOP BAR (IKEA Kreativ Header Style aligned to DESIGN.md) */}
      <header className="h-14 shrink-0 bg-white border-b border-[#ebebeb] px-3 sm:px-4 flex items-center justify-between gap-2 z-30">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          {(
            [
              { id: 'add', label: 'Add', icon: <Plus className="w-4 h-4" /> },
              { id: 'rooms', label: 'Rooms', icon: <Home className="w-4 h-4" /> },
              { id: 'edit', label: 'Edit room', icon: <SlidersHorizontal className="w-4 h-4" /> },
              {
                id: 'list',
                label: `List${placedItems.length ? ` (${placedItems.length})` : ''}`,
                icon: <List className="w-4 h-4" />
              }
            ] as { id: SidebarTab; label: string; icon: React.ReactNode }[]
          ).map((t) => {
            const active = sidebarOpen && sidebarTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (sidebarOpen && sidebarTab === t.id) {
                    setSidebarOpen(false);
                  } else {
                    setSidebarTab(t.id);
                    setSidebarOpen(true);
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#171717] text-[#171717]'
                    : 'border-transparent text-[#8f8f8f] hover:text-[#171717]'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="hidden lg:flex items-center gap-2 min-w-0">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#8f8f8f] bg-[#fafafa] border border-[#ebebeb] px-2 py-0.5 rounded-[4px]">
            3D Empty Room
          </span>
          <span className="text-xs font-semibold text-[#171717] truncate">{config.name}</span>
          <span className="font-mono text-[11px] text-[#8f8f8f]">
            {config.widthFt}×{config.depthFt}×{config.heightFt} ft
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {totalPrice > 0 && (
            <span className="hidden sm:inline font-mono text-xs font-bold text-[#171717]">
              ₹{totalPrice.toLocaleString('en-IN')}
            </span>
          )}
          <button
            type="button"
            onClick={() => canvasRef.current?.exportRoomGlb()}
            className="hidden md:inline-flex btn-square-sm text-[11px] py-1.5 px-2.5"
            title="Export 3D room & furniture as .glb AR model"
          >
            <Download className="w-3.5 h-3.5" />
            <span>AR .glb</span>
          </button>
          <button
            type="button"
            onClick={handleSendToAi}
            className="btn-pill-primary text-xs px-4 py-1.5 min-h-[34px]"
          >
            <span className="hidden sm:inline">Use in Visualizer</span>
            <span className="sm:hidden">Use Room</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-[6px] text-[#4d4d4d] hover:text-[#171717] hover:bg-[#f2f2f2] transition-colors cursor-pointer"
              title="Close 3D Room Studio"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* MAIN BODY: LEFT SIDEBAR + 3D VIEWPORT */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* LEFT DRAWER */}
        {sidebarOpen && (
          <aside className="w-[290px] sm:w-[320px] shrink-0 bg-white border-r border-[#ebebeb] flex flex-col min-h-0 z-20">
            {/* TAB: + ADD FURNITURE & AR MODELS */}
            {sidebarTab === 'add' && (
              <div className="flex flex-col flex-1 min-h-0">
                <div className="p-3 border-b border-[#ebebeb] space-y-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#8f8f8f] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search sofas, beds, wardrobes..."
                      className="w-full pl-8 pr-3 py-2 text-xs bg-[#fafafa] border border-[#ebebeb] rounded-full text-[#171717] placeholder-[#8f8f8f] focus:outline-none focus:border-[#171717]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                    {CATEGORY_TABS.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                          activeCategory === cat.id
                            ? 'bg-[#171717] text-white border-[#171717]'
                            : 'bg-white text-[#4d4d4d] border-[#ebebeb] hover:border-[#b5b5b5]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => glbInputRef.current?.click()}
                    className="w-full btn-square-sm text-[11px] py-1.5 justify-center border-dashed"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#0070f3]" />
                    <span>Import Custom AR Model (.glb / .gltf)</span>
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    {filteredCatalog.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handlePlaceItem(item)}
                        className="group text-left rounded-lg border border-[#ebebeb] hover:border-[#171717] bg-white p-2.5 transition-all cursor-pointer flex flex-col justify-between space-y-2"
                      >
                        <div
                          className="h-24 rounded-md border border-black/5 flex flex-col items-center justify-center relative overflow-hidden bg-[#f6f6f4]"
                        >
                          {furnitureThumbs[item.id] ? (
                            <img
                              src={furnitureThumbs[item.id]}
                              alt={item.name}
                              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div
                              className="w-10 h-6 rounded-sm shadow-xs border border-black/10"
                              style={{ backgroundColor: item.defaultColor }}
                            />
                          )}
                          <span className="absolute top-1 right-1 font-mono text-[8px] uppercase bg-white/95 border border-[#ebebeb] px-1 rounded text-[#4d4d4d]">
                            3D AR
                          </span>
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <span className="font-mono text-[9px] text-[#8f8f8f] block">
                            {item.brandLabel}
                          </span>
                          <p className="text-[11px] font-semibold text-[#171717] leading-tight line-clamp-2">
                            {item.name}
                          </p>
                          <p className="text-[10px] text-[#8f8f8f] truncate">{item.subtitle}</p>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-[#f2f2f2]">
                          <span className="text-[11px] font-bold text-[#171717]">
                            ₹{item.priceInr.toLocaleString('en-IN')}
                          </span>
                          <span className="text-[10px] font-medium text-[#0070f3] group-hover:underline">
                            + Place
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: MULTIPLE 3D EMPTY ROOM PRESETS */}
            {sidebarTab === 'rooms' && (
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                <div className="pb-2 border-b border-[#ebebeb]">
                  <span className="font-mono-eyebrow text-[10px] text-[#8f8f8f] block">
                    3D Empty Room Setups
                  </span>
                  <p className="text-[11px] text-[#4d4d4d] mt-0.5">
                    Pick any 3D blank room. Every wall color, floor, window &amp; door is fully editable.
                  </p>
                </div>
                {ROOM_3D_PRESETS.map((preset) => {
                  const active = config.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleLoadRoomPreset(preset)}
                      className={`w-full text-left rounded-xl overflow-hidden border transition-all cursor-pointer ${
                        active
                          ? 'border-[#171717] bg-[#fafafa] ring-1 ring-[#171717]'
                          : 'border-[#ebebeb] bg-white hover:border-[#b5b5b5]'
                      }`}
                    >
                      {presetThumbs[preset.id] && (
                        <div className="aspect-16/10 bg-[#e3e3e1] border-b border-[#ebebeb] overflow-hidden">
                          <img
                            src={presetThumbs[preset.id]}
                            alt={`${preset.name} 3D room`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#171717]">{preset.name}</span>
                          <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-white border border-[#ebebeb] text-[#4d4d4d]">
                            {preset.category}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#8f8f8f] leading-snug">{preset.description}</p>
                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-3 h-3 rounded-full border border-black/15"
                              style={{ backgroundColor: preset.wallColors.north }}
                              title="Default Wall Color"
                            />
                            <span
                              className="w-3 h-3 rounded-full border border-black/15"
                              style={{ backgroundColor: preset.floorTint }}
                              title="Default Floor"
                            />
                            <span className="font-mono text-[10px] text-[#8f8f8f]">
                              {preset.widthFt}×{preset.depthFt} ft · {preset.floorMaterial}
                            </span>
                          </div>
                          {active && <Check className="w-3.5 h-3.5 text-[#171717]" />}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB: EDIT ROOM (DIMENSIONS, WALL COLORS, FLOOR, WINDOWS & DOORS) */}
            {sidebarTab === 'edit' && (
              <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
                {/* Room Dimensions */}
                <section className="space-y-2.5">
                  <span className="font-mono-eyebrow text-[10px] text-[#8f8f8f] block">
                    Room Dimensions
                  </span>
                  {(
                    [
                      { key: 'widthFt', label: 'Width (X)', min: 8, max: 24 },
                      { key: 'depthFt', label: 'Depth (Z)', min: 8, max: 22 },
                      { key: 'heightFt', label: 'Ceiling Height', min: 8, max: 13 }
                    ] as const
                  ).map((d) => (
                    <div key={d.key} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#4d4d4d]">{d.label}</span>
                        <span className="font-mono font-semibold text-[#171717]">
                          {config[d.key].toFixed(1)} ft
                        </span>
                      </div>
                      <input
                        type="range"
                        min={d.min}
                        max={d.max}
                        step={0.5}
                        value={config[d.key]}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, [d.key]: Number(e.target.value) }))
                        }
                        className="w-full accent-[#171717] cursor-pointer"
                      />
                    </div>
                  ))}
                </section>

                {/* Wall Paint Color (Per-Wall or All Walls) */}
                <section className="space-y-2.5 pt-3 border-t border-[#ebebeb]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-eyebrow text-[10px] text-[#8f8f8f]">
                      Wall Paint Color
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const orig = ROOM_3D_PRESETS.find((p) => p.id === config.id);
                        if (!orig) return;
                        setConfig((prev) => ({
                          ...prev,
                          wallColors:
                            wallTarget === 'all'
                              ? { ...orig.wallColors }
                              : { ...prev.wallColors, [wallTarget]: orig.wallColors[wallTarget] }
                        }));
                      }}
                      className="text-[10px] font-medium text-[#8f8f8f] hover:text-[#171717] cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(['all', 'north', 'east', 'south', 'west'] as const).map((wt) => (
                      <button
                        key={wt}
                        type="button"
                        onClick={() => setWallTarget(wt)}
                        className={`px-2 py-1 rounded-[5px] text-[10px] font-medium border cursor-pointer capitalize ${
                          wallTarget === wt
                            ? 'bg-[#171717] text-white border-[#171717]'
                            : 'bg-white text-[#4d4d4d] border-[#ebebeb]'
                        }`}
                      >
                        {wt === 'all' ? 'All Walls' : wt}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {WALL_SWATCHES.map((s) => {
                      const activeHex = (
                        wallTarget === 'all'
                          ? config.wallColors.north
                          : config.wallColors[wallTarget]
                      ).toLowerCase();
                      const isSelected = activeHex === s.hex.toLowerCase();
                      const isDark = ['#273646', '#37393D', '#5E6852', '#6E7F8D', '#BF6A54', '#96A48B'].includes(s.hex.toUpperCase());
                      return (
                        <button
                          key={s.hex}
                          type="button"
                          title={s.name}
                          onClick={() => handleSetWallColor(s.hex)}
                          className={`group flex flex-col items-center gap-1 p-1 rounded-md border cursor-pointer transition-all ${
                            isSelected
                              ? 'border-[#171717] bg-[#fafafa] ring-1 ring-[#171717]'
                              : 'border-[#ebebeb] bg-white hover:border-[#b5b5b5]'
                          }`}
                        >
                          <span
                            className="w-full h-6 rounded-[4px] border border-black/10 flex items-center justify-center"
                            style={{ backgroundColor: s.hex }}
                          >
                            {isSelected && (
                              <Check
                                className={`w-3.5 h-3.5 ${isDark ? 'text-white' : 'text-[#171717]'}`}
                              />
                            )}
                          </span>
                          <span className="text-[9px] text-[#4d4d4d] truncate w-full text-center">
                            {s.name.split(' ').slice(-1)[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#4d4d4d] bg-[#fafafa] border border-[#ebebeb] rounded-md px-2.5 py-1.5">
                    <span className="shrink-0">Custom Hex</span>
                    <div className="flex items-center gap-2">
                      <input
                        key={`${wallTarget}-${wallTarget === 'all' ? config.wallColors.north : config.wallColors[wallTarget]}`}
                        type="text"
                        maxLength={7}
                        defaultValue={
                          wallTarget === 'all'
                            ? config.wallColors.north
                            : config.wallColors[wallTarget]
                        }
                        onChange={(e) => {
                          const v = e.target.value.trim();
                          if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) handleSetWallColor(v);
                        }}
                        className="w-16 text-right font-mono text-[11px] text-[#171717] bg-transparent uppercase focus:outline-none"
                      />
                      <input
                        type="color"
                        value={
                          wallTarget === 'all'
                            ? config.wallColors.north
                            : config.wallColors[wallTarget]
                        }
                        onChange={(e) => handleSetWallColor(e.target.value)}
                        className="w-7 h-5 rounded cursor-pointer border-0 bg-transparent"
                      />
                    </div>
                  </div>
                </section>

                {/* Floor Material */}
                <section className="space-y-2.5 pt-3 border-t border-[#ebebeb]">
                  <span className="font-mono-eyebrow text-[10px] text-[#8f8f8f] block">
                    Floor Finish
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {FLOOR_MATERIALS.map((f) => {
                      const active = config.floorMaterial === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              floorMaterial: f.id,
                              floorTint: f.hex
                            }))
                          }
                          className={`flex items-center gap-2 p-2 rounded-md border text-left cursor-pointer ${
                            active
                              ? 'border-[#171717] bg-[#fafafa] ring-1 ring-[#171717]'
                              : 'border-[#ebebeb] bg-white hover:border-[#b5b5b5]'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-sm border border-black/15 shrink-0"
                            style={{ backgroundColor: f.hex }}
                          />
                          <span className="text-[10px] font-medium text-[#171717] truncate">
                            {f.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Windows & Doors Editor */}
                <section className="space-y-2.5 pt-3 border-t border-[#ebebeb]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-eyebrow text-[10px] text-[#8f8f8f]">
                      Windows &amp; Doors ({config.openings.length})
                    </span>
                    {config.openings.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearAllOpenings}
                        className="text-[10px] font-medium text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove All
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAddOpening('window')}
                      className="btn-square-sm text-[11px] py-1.5 justify-center"
                    >
                      <Square className="w-3 h-3" />
                      <span>+ Window</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddOpening('door')}
                      className="btn-square-sm text-[11px] py-1.5 justify-center"
                    >
                      <DoorOpen className="w-3 h-3" />
                      <span>+ Door</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {config.openings.map((op) => (
                      <div
                        key={op.id}
                        className="p-2.5 rounded-lg border border-[#ebebeb] bg-[#fafafa] space-y-2 text-[11px]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#171717] capitalize flex items-center gap-1.5">
                            {op.type === 'window' ? (
                              <Square className="w-3 h-3 text-[#0070f3]" />
                            ) : (
                              <DoorOpen className="w-3 h-3 text-[#171717]" />
                            )}
                            {op.type} · {op.wall}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveOpening(op.id)}
                            className="inline-flex items-center gap-1 text-[10px] font-medium text-rose-600 hover:bg-rose-50 px-1.5 py-0.5 rounded cursor-pointer"
                            title={`Remove ${op.type}`}
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <label className="space-y-0.5">
                            <span className="text-[10px] text-[#8f8f8f]">Wall</span>
                            <select
                              value={op.wall}
                              onChange={(e) =>
                                handleUpdateOpening(op.id, { wall: e.target.value as WallId })
                              }
                              className="w-full px-1.5 py-1 rounded border border-[#ebebeb] bg-white text-[11px] text-[#171717]"
                            >
                              {(['north', 'east', 'south', 'west'] as WallId[]).map((wId) => (
                                <option key={wId} value={wId}>
                                  {WALL_LABELS[wId]}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="space-y-0.5">
                            <span className="text-[10px] text-[#8f8f8f]">Style</span>
                            <select
                              value={op.style}
                              onChange={(e) =>
                                handleUpdateOpening(op.id, {
                                  style: e.target.value as WindowStyle | DoorStyle
                                })
                              }
                              className="w-full px-1.5 py-1 rounded border border-[#ebebeb] bg-white text-[11px] text-[#171717]"
                            >
                              {(op.type === 'window' ? WINDOW_STYLES : DOOR_STYLES).map((st) => (
                                <option key={st.id} value={st.id}>
                                  {st.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>

                        <label className="block space-y-0.5">
                          <div className="flex justify-between text-[10px] text-[#8f8f8f]">
                            <span>Slide Position</span>
                            <span className="font-mono text-[#171717]">{op.offsetFt.toFixed(1)} ft</span>
                          </div>
                          <input
                            type="range"
                            min={-6}
                            max={6}
                            step={0.25}
                            value={op.offsetFt}
                            onChange={(e) =>
                              handleUpdateOpening(op.id, { offsetFt: Number(e.target.value) })
                            }
                            className="w-full accent-[#171717] cursor-pointer"
                          />
                        </label>

                        <div className="grid grid-cols-2 gap-2">
                          <label className="block space-y-0.5">
                            <span className="text-[10px] text-[#8f8f8f]">
                              Width ({op.widthFt.toFixed(1)} ft)
                            </span>
                            <input
                              type="range"
                              min={2}
                              max={9}
                              step={0.25}
                              value={op.widthFt}
                              onChange={(e) =>
                                handleUpdateOpening(op.id, { widthFt: Number(e.target.value) })
                              }
                              className="w-full accent-[#171717] cursor-pointer"
                            />
                          </label>
                          <label className="block space-y-0.5">
                            <span className="text-[10px] text-[#8f8f8f]">
                              Height ({op.heightFt.toFixed(1)} ft)
                            </span>
                            <input
                              type="range"
                              min={2.5}
                              max={8.5}
                              step={0.25}
                              value={op.heightFt}
                              onChange={(e) =>
                                handleUpdateOpening(op.id, { heightFt: Number(e.target.value) })
                              }
                              className="w-full accent-[#171717] cursor-pointer"
                            />
                          </label>
                        </div>

                        <div className="flex items-center justify-between pt-0.5">
                          <span className="text-[10px] text-[#8f8f8f]">Frame Color</span>
                          <input
                            type="color"
                            value={op.frameColor}
                            onChange={(e) =>
                              handleUpdateOpening(op.id, { frameColor: e.target.value })
                            }
                            className="w-6 h-4 rounded cursor-pointer border-0 bg-transparent"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* TAB: PLACED ITEMS LIST */}
            {sidebarTab === 'list' && (
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {placedItems.length === 0 ? (
                  <div className="p-6 text-center space-y-2">
                    <p className="text-xs font-medium text-[#171717]">Empty Room</p>
                    <p className="text-[11px] text-[#8f8f8f]">
                      Open <strong>+ Add</strong> to place 3D Wakefit furniture or import a custom AR
                      `.glb` model anywhere inside.
                    </p>
                  </div>
                ) : (
                  <>
                    {placedItems.map((it) => (
                      <div
                        key={it.instanceId}
                        onClick={() => setSelectedInstanceId(it.instanceId)}
                        className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer ${
                          selectedInstanceId === it.instanceId
                            ? 'border-[#171717] bg-[#fafafa]'
                            : 'border-[#ebebeb] bg-white hover:border-[#b5b5b5]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-4 h-4 rounded-sm border border-black/15 shrink-0"
                            style={{ backgroundColor: it.colorHex }}
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-[#171717] truncate">
                              {it.name}
                            </p>
                            <p className="font-mono text-[10px] text-[#8f8f8f]">
                              ₹{it.priceInr.toLocaleString('en-IN')} · {it.rotationDeg}°
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPlacedItems((p) => p.filter((x) => x.instanceId !== it.instanceId));
                            if (selectedInstanceId === it.instanceId) setSelectedInstanceId(null);
                          }}
                          className="text-[#8f8f8f] hover:text-rose-600 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <div className="pt-3 border-t border-[#ebebeb] flex items-center justify-between text-xs">
                      <span className="font-medium text-[#4d4d4d]">Room Total</span>
                      <span className="font-mono font-bold text-[#171717]">
                        ₹{totalPrice.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}
          </aside>
        )}

        {/* 3D INTERACTIVE VIEWPORT */}
        <div className="flex-1 relative min-w-0 min-h-0">
          <Room3DCanvas
            ref={canvasRef}
            config={config}
            viewMode={viewMode}
            placedItems={placedItems}
            selectedInstanceId={selectedInstanceId}
            selectedOpeningId={selectedOpeningId}
            showDimensions={showDimensions}
            onSelectInstance={setSelectedInstanceId}
            onMoveInstance={handleMoveInstance}
            onSelectOpening={(id) => {
              setSelectedOpeningId(id);
              if (id) {
                setSidebarTab('edit');
                setSidebarOpen(true);
              }
            }}
            onMoveOpening={(id, offsetFt, sillHeightFt) =>
              handleUpdateOpening(id, {
                offsetFt,
                ...(typeof sillHeightFt === 'number' ? { sillHeightFt } : {})
              })
            }
            onImportNotice={flashNotice}
          />

          {/* Subtle Hint / Toast Notice */}
          {notice && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-[#171717]/90 text-white text-xs px-3.5 py-1.5 rounded-full shadow-lg pointer-events-none z-20 whitespace-nowrap">
              {notice}
            </div>
          )}

          {/* Selected Furniture Floating Action Pill */}
          {selectedItem && (
            <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md border border-[#ebebeb] rounded-full shadow-md px-3 py-1.5 flex items-center gap-2 z-20 max-w-[calc(100%-90px)] overflow-x-auto scrollbar-none">
              <span className="text-[11px] font-semibold text-[#171717] whitespace-nowrap pr-1 border-r border-[#ebebeb] inline-flex items-center gap-1.5">
                <span>{selectedItem.name}</span>
                <span
                  className="font-mono text-[9px] font-medium px-1.5 py-0.5 rounded bg-[#fafafa] border border-[#ebebeb] text-[#4d4d4d]"
                  title="Product dimensions stay locked regardless of room wall size"
                >
                  {selectedItem.widthFt.toFixed(1)}×{selectedItem.depthFt.toFixed(1)}×{selectedItem.heightFt.toFixed(1)} ft locked
                </span>
              </span>
              <button
                type="button"
                onClick={() => handleRotateSelected(-45)}
                className="p-1 rounded-full hover:bg-[#f2f2f2] cursor-pointer text-[#171717]"
                title="Rotate -45°"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleRotateSelected(45)}
                className="p-1 rounded-full hover:bg-[#f2f2f2] cursor-pointer text-[#171717]"
                title="Rotate +45°"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              {selectedCatalogDef?.swatches && (
                <div className="flex items-center gap-1 px-1 border-x border-[#ebebeb]">
                  {selectedCatalogDef.swatches.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      onClick={() => handleColorSelected(sw.hex)}
                      className={`w-4 h-4 rounded-full border cursor-pointer ${
                        selectedItem.colorHex === sw.hex
                          ? 'border-[#171717] scale-110'
                          : 'border-black/15'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={handleDuplicateSelected}
                className="p-1 rounded-full hover:bg-[#f2f2f2] cursor-pointer text-[#171717]"
                title="Duplicate"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => canvasRef.current?.exportSelectedGlb()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fafafa] border border-[#ebebeb] text-[10px] font-medium text-[#171717] hover:bg-[#f2f2f2] cursor-pointer whitespace-nowrap"
                title="Download AR .glb model of this furniture piece"
              >
                <Download className="w-3 h-3" />
                <span>AR .glb</span>
              </button>
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="p-1 rounded-full hover:bg-rose-50 cursor-pointer text-rose-600"
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Selected Window/Door Floating Action Pill */}
          {selectedOpening && !selectedItem && (
            <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md border border-[#0070f3]/40 rounded-full shadow-md px-3 py-1.5 flex items-center gap-2 z-20 max-w-[calc(100%-90px)] overflow-x-auto scrollbar-none">
              <span className="text-[11px] font-semibold text-[#171717] capitalize whitespace-nowrap pr-1 border-r border-[#ebebeb]">
                {selectedOpening.type}
              </span>
              <div className="flex items-center gap-0.5">
                {(
                  [
                    { id: 'west', label: 'Left' },
                    { id: 'north', label: 'Back' },
                    { id: 'east', label: 'Right' },
                    { id: 'south', label: 'Front' }
                  ] as const
                ).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => handleUpdateOpening(selectedOpening.id, { wall: w.id })}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium cursor-pointer ${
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
                  handleUpdateOpening(selectedOpening.id, {
                    offsetFt: selectedOpening.offsetFt - 1
                  })
                }
                className="px-1.5 py-0.5 rounded-full hover:bg-[#f2f2f2] cursor-pointer text-xs"
                title="Move left"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() =>
                  handleUpdateOpening(selectedOpening.id, {
                    offsetFt: selectedOpening.offsetFt + 1
                  })
                }
                className="px-1.5 py-0.5 rounded-full hover:bg-[#f2f2f2] cursor-pointer text-xs"
                title="Move right"
              >
                →
              </button>
              <button
                type="button"
                onClick={() => handleRemoveOpening(selectedOpening.id)}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[10px] font-semibold text-rose-700 cursor-pointer whitespace-nowrap"
                title={`Remove ${selectedOpening.type}`}
              >
                <Trash2 className="w-3 h-3" />
                <span>Remove</span>
              </button>
            </div>
          )}

          {/* FLOATING RIGHT ZOOM + SNAPSHOT CONTROLS (IKEA Screenshot Match) */}
          <div className="absolute top-3 right-3 flex flex-col gap-2 z-20">
            <div className="bg-white/95 backdrop-blur-md border border-[#ebebeb] rounded-full shadow-md flex flex-col overflow-hidden">
              <button
                type="button"
                onClick={() => canvasRef.current?.zoomIn()}
                className="w-9 h-9 flex items-center justify-center text-[#171717] hover:bg-[#f2f2f2] border-b border-[#ebebeb] cursor-pointer"
                title="Zoom in"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => canvasRef.current?.zoomOut()}
                className="w-9 h-9 flex items-center justify-center text-[#171717] hover:bg-[#f2f2f2] cursor-pointer"
                title="Zoom out"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleSendToAi}
              className="w-9 h-9 rounded-full bg-white/95 backdrop-blur-md border border-[#ebebeb] shadow-md flex items-center justify-center text-[#171717] hover:bg-[#171717] hover:text-white transition-colors cursor-pointer"
              title="Capture 3D room snapshot for AI Visualizer"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          {/* BOTTOM FLOATING IKEA-STYLE CAMERA & EDIT TOOLBAR */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[calc(100%-24px)] bg-white/95 backdrop-blur-md border border-[#ebebeb] rounded-full shadow-lg px-2 py-1.5 flex items-center gap-1 z-20 overflow-visible">
            <button
              type="button"
              onClick={() => {
                setViewMode('dollhouse');
                setSideMenuOpen(false);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                viewMode === 'dollhouse'
                  ? 'bg-[#e8e8e6] text-[#171717]'
                  : 'text-[#4d4d4d] hover:text-[#171717]'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>Dollhouse</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setViewMode('top');
                setSideMenuOpen(false);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                viewMode === 'top'
                  ? 'bg-[#e8e8e6] text-[#171717]'
                  : 'text-[#4d4d4d] hover:text-[#171717]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Top view</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setViewMode('inside');
                setSideMenuOpen(false);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                viewMode === 'inside'
                  ? 'bg-[#e8e8e6] text-[#171717]'
                  : 'text-[#4d4d4d] hover:text-[#171717]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Inside</span>
            </button>

            {/* Side Views Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setSideMenuOpen((o) => !o)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                  viewMode.startsWith('wall_')
                    ? 'bg-[#e8e8e6] text-[#171717]'
                    : 'text-[#4d4d4d] hover:text-[#171717]'
                }`}
              >
                <span className="hidden sm:inline">Side views</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {sideMenuOpen && (
                <div className="absolute bottom-full mb-2 left-0 bg-white border border-[#ebebeb] rounded-xl shadow-xl p-1 min-w-[140px] z-30">
                  {(
                    [
                      { id: 'wall_north', label: 'Back Wall (North)' },
                      { id: 'wall_east', label: 'Right Wall (East)' },
                      { id: 'wall_south', label: 'Front Wall (South)' },
                      { id: 'wall_west', label: 'Left Wall (West)' }
                    ] as const
                  ).map((sv) => (
                    <button
                      key={sv.id}
                      type="button"
                      onClick={() => {
                        setViewMode(sv.id);
                        setSideMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs rounded-lg hover:bg-[#f2f2f2] text-[#171717] cursor-pointer whitespace-nowrap"
                    >
                      {sv.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <span className="h-5 w-px bg-[#ebebeb] mx-0.5" />

            <button
              type="button"
              onClick={() => {
                setSidebarTab('edit');
                setSidebarOpen(true);
              }}
              className="p-2 rounded-full text-[#171717] hover:bg-[#f2f2f2] cursor-pointer"
              title="Change wall colors & floor"
            >
              <Palette className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowDimensions((v) => !v)}
              className={`p-2 rounded-full cursor-pointer ${
                showDimensions
                  ? 'bg-[#e8e8e6] text-[#171717]'
                  : 'text-[#4d4d4d] hover:bg-[#f2f2f2]'
              }`}
              title="Toggle 3D wall dimensions"
            >
              <Ruler className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSidebarTab('edit');
                setSidebarOpen(true);
              }}
              className="px-2.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 text-[#171717] hover:bg-[#f2f2f2] whitespace-nowrap cursor-pointer"
              title="Edit room size, windows & doors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Edit room</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
