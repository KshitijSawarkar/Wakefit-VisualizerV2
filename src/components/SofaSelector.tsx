'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { CatalogService, SOFA_CATALOG, BED_CATALOG, normalizeImageUrl } from '@/services/catalog/catalogService';
import { SofaCategory, SofaItem, ProductVariant } from '@/types/visualizer';
import { Check, Plus, Upload, Sparkles, X, Layers, Tag, Camera, RotateCcw, AlertCircle, AlignLeft, AlignCenter, AlignRight, ExternalLink } from 'lucide-react';
import { isSupabaseConfigured } from '@/lib/supabase';

const SOFA_CATEGORIES: { label: string; value: SofaCategory }[] = [
  { label: 'All Sofas', value: 'all' },
  { label: 'Sectional', value: 'sectional' },
  { label: 'Minimalist', value: 'minimalist' },
  { label: 'Bouclé', value: 'boucle' },
  { label: 'Leather', value: 'leather' }
];

const BED_CATEGORIES: { label: string; value: SofaCategory }[] = [
  { label: 'All Beds', value: 'all' },
  { label: 'Storage', value: 'storage' },
  { label: 'Platform', value: 'platform' },
  { label: 'Bouclé', value: 'boucle' },
  { label: 'Leather', value: 'leather' },
  { label: 'Minimalist', value: 'minimalist' }
];

export const SofaSelector: React.FC = () => {
  const { mode, selectedSofa, setSelectedSofa, customSofaImage, setCustomSofaImage, alignment, setAlignment } = useVisualizerStore();
  const [activeCategory, setActiveCategory] = useState<SofaCategory>('all');
  const [catalogItems, setCatalogItems] = useState<SofaItem[]>(mode === 'bed' ? BED_CATALOG : SOFA_CATALOG);
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});
  
  // Custom file & camera refs
  const customFileInputRef = useRef<HTMLInputElement>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Live Camera states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [isShutterFlashing, setIsShutterFlashing] = useState(false);

  const isBed = mode === 'bed';
  const categories = isBed ? BED_CATEGORIES : SOFA_CATEGORIES;

  // Stop camera media stream helper
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setIsCameraLoading(false);
  }, []);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Launch live camera viewfinder
  const startCamera = async (facing: 'environment' | 'user' = facingMode) => {
    stopCamera();
    setCameraError(null);
    setIsCameraLoading(true);
    setIsCameraActive(true);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported by your current browser.');
      }

      // Check available cameras
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter((d) => d.kind === 'videoinput');
        setHasMultipleCameras(videoDevices.length > 1);
      } catch {
        setHasMultipleCameras(false);
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          },
          audio: false
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setIsCameraLoading(false);
    } catch (err: unknown) {
      stopCamera();
      const message = err instanceof Error ? err.message : 'Unable to access camera';
      setCameraError(
        message.includes('Permission') || message.includes('NotAllowedError')
          ? 'Camera permission denied. Please allow camera permissions in your browser address bar, or upload a photo directly.'
          : 'Could not connect to camera hardware. You can upload a photo or use your phone camera.'
      );
    }
  };

  // Flip between rear (environment) and front (user/webcam) camera
  const toggleCameraFacing = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    startCamera(nextFacing);
  };

  // Set custom item in visualizer store
  const applyCustomPhoto = (customDataUrl: string, source: 'camera' | 'upload') => {
    setCustomSofaImage(customDataUrl);
    setSelectedSofa({
      id: `custom-${Date.now()}`,
      name: source === 'camera' ? `Custom ${isBed ? 'Bed' : 'Sofa'} (Live Photo)` : `Custom ${isBed ? 'Bed' : 'Sofa'} Reference`,
      category: 'all',
      style: source === 'camera' ? 'Live Camera Capture' : 'Custom Reference',
      colors: ['Original Reference'],
      imageUrl: customDataUrl,
      price: 'Custom Quote',
      dimensions: 'Adaptive Scale',
      fabric: source === 'camera' ? 'Camera Reference Photo' : 'Uploaded Reference Photo',
      description: `Custom ${isBed ? 'bed' : 'sofa'} reference photo captured for spatial room visualization.`
    });
  };

  // Capture instant photo from live video stream
  const capturePhoto = () => {
    if (!videoRef.current) return;

    setIsShutterFlashing(true);
    setTimeout(() => setIsShutterFlashing(false), 200);

    const video = videoRef.current;
    const videoWidth = video.videoWidth || 1280;
    const videoHeight = video.videoHeight || 720;

    const maxDimension = 1024;
    let targetWidth = videoWidth;
    let targetHeight = videoHeight;

    if (targetWidth > maxDimension || targetHeight > maxDimension) {
      if (targetWidth > targetHeight) {
        targetHeight = Math.round((targetHeight * maxDimension) / targetWidth);
        targetWidth = maxDimension;
      } else {
        targetWidth = Math.round((targetWidth * maxDimension) / targetHeight);
        targetHeight = maxDimension;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      if (facingMode === 'user') {
        ctx.translate(targetWidth, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
      const sanitizedDataUrl = canvas.toDataURL('image/jpeg', 0.88);

      stopCamera();
      applyCustomPhoto(sanitizedDataUrl, 'camera');
    }
  };

  // Load items (fetches from Supabase if configured, or falls back to master local list)
  useEffect(() => {
    let isMounted = true;
    CatalogService.fetchCatalogLive(mode).then((items) => {
      if (isMounted && items.length > 0) {
        setCatalogItems(items);
        if (!selectedSofa || !items.some((i) => i.id === selectedSofa.id)) {
          setSelectedSofa(items[0]);
        }
      }
    });
    return () => {
      isMounted = false;
    };
  }, [mode, setSelectedSofa]);

  // Reset category filter when mode switches
  useEffect(() => {
    setActiveCategory('all');
  }, [mode]);

  // Sync selected attributes & variant when model changes
  useEffect(() => {
    if (selectedSofa?.options && selectedSofa.options.length > 0) {
      const initialAttrs: Record<string, string> = {};
      selectedSofa.options.forEach((opt) => {
        initialAttrs[opt.name] = opt.values[0]?.code || '';
      });
      setSelectedAttributes(initialAttrs);

      if (selectedSofa.variants && selectedSofa.variants.length > 0) {
        const matched = selectedSofa.variants.find((v) =>
          Object.entries(initialAttrs).every(([k, val]) => v.attributes[k] === val)
        ) || selectedSofa.variants[0];

        if (matched && (!selectedSofa.selectedVariant || selectedSofa.selectedVariant.sku !== matched.sku)) {
          setSelectedSofa({
            ...selectedSofa,
            sku: matched.sku,
            price: matched.price,
            dimensions: matched.dimensions || selectedSofa.dimensions,
            fabric: matched.attributes['Fabric'] || selectedSofa.fabric,
            imageUrl: matched.cutoutImage || selectedSofa.imageUrl,
            selectedVariant: matched
          });
        }
      }
    } else {
      setSelectedAttributes({});
    }
  }, [selectedSofa?.id]);

  const filteredItems = activeCategory === 'all'
    ? catalogItems
    : catalogItems.filter((s) => s.category === activeCategory);

  const handleCustomUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const img = new Image();
          img.onload = () => {
            const maxDimension = 1024;
            let { width, height } = img;
            if (width > maxDimension || height > maxDimension) {
              if (width > height) {
                height = Math.round((height * maxDimension) / width);
                width = maxDimension;
              } else {
                width = Math.round((width * maxDimension) / height);
                height = maxDimension;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              const customDataUrl = canvas.toDataURL('image/jpeg', 0.85);
              applyCustomPhoto(customDataUrl, 'upload');
            }
          };
          img.src = event.target.result as string;
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClearCustom = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomSofaImage(null);
    if (filteredItems.length > 0) {
      setSelectedSofa(filteredItems[0]);
    }
  };

  // Helper to get price for an option (e.g. Variant, Size, Fabric)
  const getOptionPrice = (optName: string, valCode: string): string | null => {
    if (!selectedSofa?.variants || selectedSofa.variants.length === 0) return null;

    // Build hypothetical attributes if this option is chosen
    const hypotheticalAttrs = {
      ...selectedAttributes,
      [optName]: valCode
    };

    // 1. Try exact match across all attributes
    let matched = selectedSofa.variants.find((v) =>
      Object.entries(hypotheticalAttrs).every(([k, val]) => v.attributes[k] === val)
    );

    // 2. If no exact match, try matching this option and Seating/Variant
    if (!matched) {
      const primaryKey = optName === 'Variant' || optName === 'Size' ? 'Fabric' : (selectedSofa.options?.[0]?.name || 'Variant');
      matched = selectedSofa.variants.find(
        (v) => v.attributes[optName] === valCode && v.attributes[primaryKey] === selectedAttributes[primaryKey]
      );
    }

    // 3. Fallback to any variant with this option code
    if (!matched) {
      matched = selectedSofa.variants.find((v) => v.attributes[optName] === valCode);
    }

    return matched ? matched.price : null;
  };

  // Helper to calculate discount percentage
  const getDiscountInfo = (priceStr?: string, mrpStr?: string) => {
    if (!priceStr || !mrpStr) return null;
    const p = parseInt(priceStr.replace(/[^0-9]/g, ''), 10);
    const m = parseInt(mrpStr.replace(/[^0-9]/g, ''), 10);
    if (!p || !m || m <= p) return null;
    const pct = Math.round(((m - p) / m) * 100);
    const savings = m - p;
    return { pct, savings: `₹${savings.toLocaleString('en-IN')}` };
  };

  // When user toggles any variant option (Seating, Fabric, Color)
  const handleOptionChange = (optionName: string, valueCode: string) => {
    if (!selectedSofa) return;

    const newAttributes = {
      ...selectedAttributes,
      [optionName]: valueCode
    };
    setSelectedAttributes(newAttributes);

    // Find matching SKU variant if available
    if (selectedSofa.variants && selectedSofa.variants.length > 0) {
      // 1. Exact match across all attributes
      let matchedVariant = selectedSofa.variants.find((v) => {
        return Object.entries(newAttributes).every(([k, val]) => v.attributes[k] === val);
      });

      // 2. If no exact match, fallback to variant matching the changed option
      if (!matchedVariant) {
        matchedVariant = selectedSofa.variants.find((v) => v.attributes[optionName] === valueCode);
      }

      if (matchedVariant) {
        setSelectedSofa({
          ...selectedSofa,
          sku: matchedVariant.sku,
          price: matchedVariant.price,
          dimensions: matchedVariant.dimensions || selectedSofa.dimensions,
          fabric: matchedVariant.attributes['Fabric'] || (newAttributes['Fabric'] as string) || selectedSofa.fabric,
          imageUrl: matchedVariant.cutoutImage || selectedSofa.imageUrl,
          selectedVariant: matchedVariant
        });
      } else {
        setSelectedSofa({
          ...selectedSofa,
          fabric: (newAttributes['Fabric'] as string) || selectedSofa.fabric
        });
      }
    }
  };

  return (
    <div className="w-full space-y-5">
      {/* Category Filter Pills & Supabase Status Badge */}
      <div className="flex items-center justify-between gap-3 overflow-x-auto pb-1 scrollbar-none">
        <div className="flex items-center gap-2">
          {categories.map((cat) => {
            const count = cat.value === 'all'
              ? catalogItems.length
              : catalogItems.filter((s) => s.category === cat.value).length;
            const label = cat.value === 'all'
              ? `${isBed ? 'All Beds' : 'All Sofas'} (${catalogItems.length})`
              : `${cat.label}${count > 0 ? ` (${count})` : ''}`;

            return (
              <button
                key={cat.value}
                onClick={() => setActiveCategory(cat.value)}
                className={`btn-category-pill whitespace-nowrap text-xs ${activeCategory === cat.value ? 'active' : ''
                  }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Right side controls: Live camera quick action & Cloud DB status */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => startCamera('environment')}
            className="btn-square-sm text-xs flex items-center gap-1.5 text-[#171717] hover:border-[#171717] bg-white cursor-pointer shadow-2xs"
            title={`Snap live photo of any ${isBed ? 'bed' : 'sofa'}`}
          >
            <Camera className="w-3.5 h-3.5 text-[#0070f3]" />
            <span className="hidden sm:inline">Camera</span>
          </button>

          {/* Cloud database sync indicator */}
          <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-[#ebebeb] bg-[#fafafa] text-[#8f8f8f] shrink-0">
            {isSupabaseConfigured ? '🟢 Supabase Cloud DB' : '⚡ Local Catalog Mode'}
          </span>
        </div>
      </div>

      {/* ACTIVE MODEL CONFIGURATOR (DYNAMIC VARIANT SELECTOR) */}
      {selectedSofa && !customSofaImage && selectedSofa.options && selectedSofa.options.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl border border-[#171717] bg-white shadow-sm space-y-4 animate-in fade-in duration-300">
          {/* Bar Header with Dynamic Pricing */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebebeb] pb-3.5">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#171717]" />
                <span className="text-sm font-semibold text-[#171717]">
                  Configure {selectedSofa.name}
                </span>
                {selectedSofa.sku && (
                  <span className="font-mono text-[10px] bg-[#fafafa] px-2 py-0.5 rounded border border-[#ebebeb] text-[#4d4d4d]">
                    SKU: <strong>{selectedSofa.sku}</strong>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#8f8f8f] mt-0.5">
                Select your preferred seating layout, fabric upholstery, and color
              </p>
            </div>

            {/* Prominent Live Price & MRP */}
            <div className="flex items-center gap-3 bg-[#fafafa] border border-[#ebebeb] px-3.5 py-1.5 rounded-xl">
              <div className="flex flex-col items-end">
                <span className="text-[10px] uppercase font-semibold text-[#8f8f8f] tracking-wider">
                  Configured Price
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-lg sm:text-xl font-bold text-[#171717] font-mono">
                    {selectedSofa.price}
                  </span>
                  {selectedSofa.selectedVariant?.mrp && (
                    <span className="text-xs text-[#8f8f8f] line-through font-mono">
                      {selectedSofa.selectedVariant.mrp}
                    </span>
                  )}
                </div>
              </div>
              {(() => {
                const disc = getDiscountInfo(selectedSofa.price, selectedSofa.selectedVariant?.mrp);
                return disc ? (
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/80 border border-emerald-200 px-2 py-1 rounded-md">
                    {disc.pct}% OFF
                  </span>
                ) : null;
              })()}
            </div>
          </div>

          {/* Render Dynamic Options (Seating, Fabric, Colors) + Room Alignment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {selectedSofa.options.map((option) => {
              const isSeatingOrSize = option.name === 'Variant' || option.name === 'Size';

              return (
                <div key={option.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#4d4d4d] uppercase tracking-wider block">
                      {option.name}
                    </span>
                    <span className="text-[11px] text-[#171717] font-medium font-mono">
                      {selectedAttributes[option.name] || ''}
                    </span>
                  </div>

                  {option.type === 'color_swatch' ? (
                    /* Color Swatch Circles with price preview in tooltip */
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {option.values.map((val) => {
                        const isOptionActive = selectedAttributes[option.name] === val.code;
                        const hexColor = val.metadata?.hex || '#999999';
                        const colorPrice = getOptionPrice(option.name, val.code);

                        return (
                          <button
                            key={val.code}
                            type="button"
                            onClick={() => handleOptionChange(option.name, val.code)}
                            title={`${val.label} (${hexColor})${colorPrice ? ` • ${colorPrice}` : ''}`}
                            style={{ backgroundColor: hexColor }}
                            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 transition-all flex items-center justify-center cursor-pointer shadow-xs touch-manipulation active:scale-95 ${isOptionActive
                                ? 'border-[#171717] ring-2 ring-black/20 scale-110'
                                : 'border-white hover:scale-105'
                              }`}
                          >
                            {isOptionActive && (
                              <Check className="w-3.5 h-3.5 text-white drop-shadow-md stroke-[3]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    /* Standard Option Pills with live prices */
                    <div className="flex items-center gap-2 flex-wrap">
                      {option.values.map((val) => {
                        const isOptionActive = selectedAttributes[option.name] === val.code;
                        const optionPrice = getOptionPrice(option.name, val.code);

                        return (
                          <button
                            key={val.code}
                            type="button"
                            onClick={() => handleOptionChange(option.name, val.code)}
                            className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border touch-manipulation active:scale-98 ${isOptionActive
                                ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                                : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717] hover:text-[#171717]'
                              }`}
                          >
                            <span>{val.label}</span>
                            {optionPrice && (
                              <span
                                className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${isOptionActive
                                    ? 'bg-white/20 text-white'
                                    : 'bg-white text-[#171717] border border-[#ebebeb]'
                                  }`}
                              >
                                {optionPrice}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Room Alignment Option */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#4d4d4d] uppercase tracking-wider block">
                  Alignment
                </span>
                <span className="text-[11px] text-[#171717] font-medium font-mono capitalize">
                  {alignment}
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setAlignment('left')}
                  className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border touch-manipulation active:scale-98 ${
                    alignment === 'left'
                      ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                      : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717] hover:text-[#171717]'
                  }`}
                  title="Align the sofa or bed with respect to the left side"
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                  <span>Left</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAlignment('center')}
                  className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border touch-manipulation active:scale-98 ${
                    alignment === 'center'
                      ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                      : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717] hover:text-[#171717]'
                  }`}
                  title="Align the sofa or bed with respect to center position"
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                  <span>Center</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAlignment('right')}
                  className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border touch-manipulation active:scale-98 ${
                    alignment === 'right'
                      ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                      : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717] hover:text-[#171717]'
                  }`}
                  title="Align the sofa or bed with respect to right wall"
                >
                  <AlignRight className="w-3.5 h-3.5" />
                  <span>Right</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* If selected sofa has no complex variants, still render header & alignment option */}
      {selectedSofa && !customSofaImage && (!selectedSofa.options || selectedSofa.options.length === 0) && (
        <div className="p-4 sm:p-5 rounded-2xl border border-[#171717] bg-white shadow-sm space-y-4 animate-in fade-in duration-300">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebebeb] pb-3.5">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Layers className="w-4 h-4 text-[#171717]" />
                <span className="text-sm font-semibold text-[#171717]">
                  Selected: {selectedSofa.name}
                </span>
                {selectedSofa.sku && (
                  <span className="font-mono text-[10px] bg-[#fafafa] px-2 py-0.5 rounded border border-[#ebebeb] text-[#4d4d4d]">
                    SKU: <strong>{selectedSofa.sku}</strong>
                  </span>
                )}
                {(selectedSofa.selectedVariant?.product_url || selectedSofa.selectedVariant?.product_link || selectedSofa.product_url || selectedSofa.product_link) && (
                  <a
                    href={selectedSofa.selectedVariant?.product_url || selectedSofa.selectedVariant?.product_link || selectedSofa.product_url || selectedSofa.product_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[10px] font-medium text-[#0070f3] hover:underline bg-[#0070f3]/5 px-2 py-0.5 rounded border border-[#0070f3]/20"
                    title="View official product page on Wakefit"
                  >
                    <span>View Product</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}
              </div>
              <p className="text-[11px] text-[#8f8f8f] mt-0.5">
                {selectedSofa.fabric || selectedSofa.style} • {[selectedSofa.length, selectedSofa.width, selectedSofa.height].filter(Boolean).length > 0 ? `Dim: ${selectedSofa.length} L × ${selectedSofa.width} W × ${selectedSofa.height} H` : selectedSofa.dimensions}
              </p>
            </div>

            <div className="flex items-center gap-3 bg-[#fafafa] border border-[#ebebeb] px-3.5 py-1.5 rounded-xl">
              <div className="flex flex-col items-end">
                <span className="text-[10px] uppercase font-semibold text-[#8f8f8f] tracking-wider">
                  Price
                </span>
                <span className="text-lg sm:text-xl font-bold text-[#171717] font-mono">
                  {selectedSofa.price}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <span className="text-[11px] font-semibold text-[#4d4d4d] uppercase tracking-wider block">
                Room Alignment
              </span>
              <p className="text-[11px] text-[#8f8f8f]">
                Position the {isBed ? 'bed' : 'sofa'} relative to room walls
              </p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setAlignment('left')}
                className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border touch-manipulation active:scale-98 ${
                  alignment === 'left'
                    ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                    : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717] hover:text-[#171717]'
                }`}
                title="Align the sofa or bed with respect to the left side"
              >
                <AlignLeft className="w-3.5 h-3.5" />
                <span>Left</span>
              </button>

              <button
                type="button"
                onClick={() => setAlignment('center')}
                className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border touch-manipulation active:scale-98 ${
                  alignment === 'center'
                    ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                    : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717] hover:text-[#171717]'
                }`}
                title="Align the sofa or bed with respect to center position"
              >
                <AlignCenter className="w-3.5 h-3.5" />
                <span>Center</span>
              </button>

              <button
                type="button"
                onClick={() => setAlignment('right')}
                className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border touch-manipulation active:scale-98 ${
                  alignment === 'right'
                    ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                    : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717] hover:text-[#171717]'
                }`}
                title="Align the sofa or bed with respect to right wall"
              >
                <AlignRight className="w-3.5 h-3.5" />
                <span>Right</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* If custom photo is active, show custom status bar with Alignment */}
      {customSofaImage && (
        <div className="p-4 sm:p-5 rounded-2xl border border-[#171717] bg-[#fcfcfc] shadow-sm flex flex-wrap items-center justify-between gap-4 animate-in fade-in duration-300">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg overflow-hidden bg-neutral-200 border border-[#ebebeb] shrink-0">
              <img src={customSofaImage} alt="Custom reference" className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#171717]" />
                <span className="text-sm font-semibold text-[#171717]">
                  Custom {isBed ? 'Bed' : 'Sofa'} Reference Active
                </span>
              </div>
              <p className="text-[11px] text-[#8f8f8f]">
                Using your uploaded/snapped photo as reference for AI generation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-[11px] font-semibold text-[#4d4d4d] uppercase tracking-wider">
              Alignment:
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAlignment('left')}
                className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border touch-manipulation active:scale-98 ${
                  alignment === 'left'
                    ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                    : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717] hover:text-[#171717]'
                }`}
                title="Align the sofa or bed with respect to the left side"
              >
                <AlignLeft className="w-3.5 h-3.5" />
                <span>Left</span>
              </button>

              <button
                type="button"
                onClick={() => setAlignment('center')}
                className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border touch-manipulation active:scale-98 ${
                  alignment === 'center'
                    ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                    : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717] hover:text-[#171717]'
                }`}
                title="Align the sofa or bed with respect to center position"
              >
                <AlignCenter className="w-3.5 h-3.5" />
                <span>Center</span>
              </button>

              <button
                type="button"
                onClick={() => setAlignment('right')}
                className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border touch-manipulation active:scale-98 ${
                  alignment === 'right'
                    ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                    : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717] hover:text-[#171717]'
                }`}
                title="Align the sofa or bed with respect to right wall"
              >
                <AlignRight className="w-3.5 h-3.5" />
                <span>Right</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Furniture Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
        {/* Custom Upload & Camera Tile */}
        <div
          className={`relative border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-between text-center min-h-[230px] transition-all group ${
            customSofaImage
              ? 'border-[#171717] bg-[#fcfcfc] shadow-xs'
              : 'border-[#ebebeb] hover:border-[#8f8f8f] bg-white'
          }`}
        >
          {customSofaImage ? (
            <div className="w-full h-full flex flex-col items-center justify-between relative">
              <button
                onClick={handleClearCustom}
                className="absolute top-0 right-0 p-1 rounded-full bg-black/60 text-white hover:bg-black transition-colors z-10"
                title="Remove custom photo"
              >
                <X className="w-3.5 h-3.5" />
              </button>

              <div className="w-full h-32 rounded-lg overflow-hidden mb-2 bg-neutral-100">
                <img
                  src={customSofaImage}
                  alt={isBed ? "Custom bed reference" : "Custom sofa reference"}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-2 w-full">
                <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#171717]">
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isBed ? 'Custom Bed Reference' : 'Custom Sofa Reference'}</span>
                </div>

                <div className="flex items-center justify-center gap-2 pt-1 border-t border-[#ebebeb]">
                  <button
                    type="button"
                    onClick={() => startCamera('environment')}
                    className="btn-square-sm text-[11px] py-1 px-2.5 flex items-center gap-1 text-[#171717] cursor-pointer"
                  >
                    <Camera className="w-3 h-3 text-[#0070f3]" />
                    <span>Retake</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => customFileInputRef.current?.click()}
                    className="btn-square-sm text-[11px] py-1 px-2.5 flex items-center gap-1 text-[#4d4d4d] cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Change</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-between py-1">
              <div className="w-full flex flex-col items-center">
                <div className="w-11 h-11 rounded-full bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <Camera className="w-5 h-5 text-[#171717]" />
                </div>
                <p className="text-xs font-semibold text-[#171717] mb-0.5">
                  {isBed ? 'Add Any Custom Bed' : 'Add Any Custom Sofa'}
                </p>
                <p className="text-[11px] text-[#8f8f8f] max-w-[170px] leading-relaxed mb-3">
                  Snap a live photo with your camera or upload a reference image
                </p>
              </div>

              {/* Action Buttons: Camera & Upload */}
              <div className="flex flex-col sm:flex-row items-center gap-2 w-full max-w-[210px]">
                <button
                  type="button"
                  onClick={() => startCamera('environment')}
                  className="w-full py-1.5 px-3 rounded-lg bg-[#171717] hover:bg-black text-white text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Take Photo</span>
                </button>

                <button
                  type="button"
                  onClick={() => customFileInputRef.current?.click()}
                  className="w-full py-1.5 px-3 rounded-lg bg-[#fafafa] hover:bg-neutral-100 text-[#4d4d4d] hover:text-[#171717] border border-[#ebebeb] text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                </button>
              </div>
            </div>
          )}

          {/* Standard file picker */}
          <input
            ref={customFileInputRef}
            type="file"
            accept="image/*"
            onChange={handleCustomUpload}
            className="hidden"
          />

          {/* Mobile direct camera capture fallback */}
          <input
            ref={mobileCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleCustomUpload}
            className="hidden"
          />
        </div>

        {/* Catalog Items */}
        {filteredItems.map((item) => {
          const isSelected = selectedSofa?.id === item.id && !customSofaImage;

          return (
            <div
              key={item.id}
              onClick={() => {
                setCustomSofaImage(null);
                setSelectedSofa(item);
              }}
              className={`hairline-card p-3 cursor-pointer flex flex-col justify-between transition-all relative group ${isSelected ? 'hairline-card-active' : ''
                }`}
            >
              <div>
                {/* Image & Tag */}
                <div className="relative aspect-4/3 w-full rounded-lg overflow-hidden bg-neutral-100 mb-2.5">
                  <img
                    src={normalizeImageUrl(item.imageUrl)}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80';
                    }}
                  />
                  {item.tag && (
                    <span className="absolute top-2 left-2 bg-black/75 backdrop-blur-md text-white text-[10px] px-2 py-0.5 rounded-[4px] font-medium border border-white/10">
                      {item.tag}
                    </span>
                  )}
                  {isSelected && (
                    <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#171717] text-white flex items-center justify-center shadow-md">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className="font-semibold text-xs text-[#171717] leading-tight">
                    {item.name}
                  </h4>
                  <span className="text-xs font-semibold text-[#171717] shrink-0 font-mono">
                    {item.price}
                  </span>
                </div>

                <p className="text-[11px] text-[#8f8f8f] line-clamp-2 mb-2 leading-relaxed">
                  {item.description}
                </p>
              </div>

              {/* Specs footer */}
              <div className="pt-2 border-t border-[#ebebeb] flex items-center justify-between text-[10px] text-[#8f8f8f]">
                <span className="truncate max-w-[130px] font-medium text-[#4d4d4d]">{item.fabric}</span>
                <span className="font-mono text-[9px] bg-[#f2f2f2] px-1.5 py-0.5 rounded border border-[#ebebeb] text-[#4d4d4d]">
                  {item.dimensions.split('x')[0]}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* LIVE CAMERA VIEWFINDER MODAL */}
      {isCameraActive && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-neutral-900 rounded-2xl overflow-hidden border border-white/10 shadow-2xl flex flex-col">
            {/* Video stream container */}
            <div className="relative aspect-4/3 sm:aspect-16/10 w-full overflow-hidden bg-black flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover transition-transform duration-200 ${
                  facingMode === 'user' ? 'scale-x-[-1]' : ''
                }`}
              />

              {/* Shutter flash animation */}
              {isShutterFlashing && (
                <div className="absolute inset-0 bg-white z-20 animate-out fade-out duration-200 pointer-events-none" />
              )}

              {/* Camera loading indicator */}
              {isCameraLoading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 z-10 text-white space-y-3">
                  <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  <p className="text-xs font-medium font-mono text-white/80">Connecting camera sensor...</p>
                </div>
              )}

              {/* Camera error message */}
              {cameraError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-10 text-white p-6 text-center space-y-4">
                  <AlertCircle className="w-8 h-8 text-rose-400" />
                  <p className="text-sm font-medium text-white max-w-md">{cameraError}</p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        stopCamera();
                        mobileCameraInputRef.current?.click();
                      }}
                      className="btn-pill-primary text-xs"
                    >
                      Use Phone Camera App
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="btn-pill-secondary text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Header toolbar */}
              <div className="absolute top-3 inset-x-3 flex items-center justify-between z-10 pointer-events-auto">
                <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-white text-xs">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span className="font-medium">Live {isBed ? 'Bed' : 'Sofa'} Camera</span>
                </div>

                <div className="flex items-center gap-2">
                  {hasMultipleCameras && (
                    <button
                      onClick={toggleCameraFacing}
                      type="button"
                      title="Switch Camera (Front/Rear)"
                      className="p-2 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md border border-white/20 transition-transform active:scale-90 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={stopCamera}
                    type="button"
                    title="Close Camera"
                    className="p-2 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md border border-white/20 transition-transform active:scale-90 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Framing Guides Overlay */}
              <div className="absolute inset-8 border border-white/20 rounded-xl pointer-events-none flex flex-col justify-between p-3 z-10">
                <div className="flex justify-between text-[10px] text-white/60 font-mono">
                  <span>[ {isBed ? 'BED' : 'SOFA'} LEVEL GUIDE ]</span>
                  <span>{facingMode === 'environment' ? 'REAR SENSOR' : 'FRONT SENSOR'}</span>
                </div>
                <div className="text-center text-[11px] text-white/80 font-medium bg-black/50 backdrop-blur-xs py-1 px-3.5 rounded-full mx-auto">
                  Position {isBed ? 'bed' : 'sofa'} horizontally in frame
                </div>
              </div>

              {/* Bottom Shutter Controls */}
              <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-6 z-10 pointer-events-auto">
                <button
                  type="button"
                  onClick={stopCamera}
                  className="text-white/80 hover:text-white text-xs font-medium px-4 py-2 rounded-full bg-black/60 backdrop-blur-md border border-white/10 cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={capturePhoto}
                  disabled={isCameraLoading}
                  aria-label="Capture Photo"
                  className="w-16 h-16 rounded-full bg-white border-4 border-neutral-300 shadow-xl flex items-center justify-center group hover:scale-105 active:scale-95 transition-all duration-150 cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-full bg-[#171717] group-hover:bg-[#0070f3] flex items-center justify-center transition-colors">
                    <Camera className="w-6 h-6 text-white" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    mobileCameraInputRef.current?.click();
                  }}
                  title="Use phone native camera app"
                  className="text-white/80 hover:text-white text-xs font-medium px-3.5 py-2 rounded-full bg-black/60 backdrop-blur-md border border-white/10 cursor-pointer"
                >
                  Native App
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
