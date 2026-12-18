'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { CatalogService, normalizeImageUrl, getThumbnailUrl } from '@/services/catalog/catalogService';
import { SofaCategory, SofaItem, ProductVariant } from '@/types/visualizer';
import {
  Check,
  Upload,
  Sparkles,
  X,
  Camera,
  RotateCcw,
  AlertCircle,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ExternalLink,
  SlidersHorizontal,
  Search,
  ChevronDown,
  ChevronUp,
  Smartphone,
  ArrowLeft
} from 'lucide-react';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  categorizeVariant,
  groupVariantsByCategory,
  SofaVariantCategory
} from '@/utils/variantCategorizer';
import { analyticsTracker } from '@/services/analytics/analyticsTracker';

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
  
  // Fast cache-first initialization to prevent stale/old images jumping when visiting or switching
  const [catalogItems, setCatalogItems] = useState<SofaItem[]>(() => CatalogService.getCachedCatalog(mode));
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});

  // Advanced Filter states
  const [filterModel, setFilterModel] = useState<string>('all');
  const [filterVariant, setFilterVariant] = useState<string>('all');
  const [filterVariantCategory, setFilterVariantCategory] = useState<string>('all');
  const [openVariantCategory, setOpenVariantCategory] = useState<string | null>(null);
  const [filterFabric, setFilterFabric] = useState<string>('all');
  const [filterColor, setFilterColor] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isFilterExpanded, setIsFilterExpanded] = useState<boolean>(false);
  const [showCatalogFilters, setShowCatalogFilters] = useState<boolean>(false);
  
  // Custom file & camera refs
  const customFileInputRef = useRef<HTMLInputElement>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Live Camera states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isShutterFlashing, setIsShutterFlashing] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [columnCount, setColumnCount] = useState(3);
  const [visibleCount, setVisibleCount] = useState(12);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const isBed = mode === 'bed';
  const categories = isBed ? BED_CATEGORIES : SOFA_CATEGORIES;

  // Unified Wakefit Extended Website Theme (Dusk #433487 + Dawn Coral #D24B39 / #F39293 + Five-AM Cream #FFF1E5)
  const theme = isBed ? {
    primaryText: 'text-[#433487]',
    primaryBg: 'bg-[#433487]',
    primaryHoverBg: 'hover:bg-[#332163]',
    primaryBorder: 'border-[#433487]',
    primaryRing: 'ring-[#433487]/20',
    softBg: 'bg-[#efecf8]',
    softBorder: 'border-[#e0d8f9]',
    activePill: 'bg-[#433487] text-white border-[#433487] shadow-sm font-semibold',
    inactivePill: 'bg-white text-[#4d4d4d] border-[#e9ecef] hover:border-[#433487] hover:text-[#433487]',
    activeCard: 'border-2 border-[#433487] bg-[#f8f6fc]/70 ring-2 ring-[#433487]/20 shadow-sm',
    hoverBorder: 'hover:border-[#433487]',
    checkBg: 'bg-[#433487]',
    btnClass: 'bg-[#433487] hover:bg-[#332163] text-white',
    btnSecondary: 'bg-white hover:bg-[#efecf8] text-[#433487] border-[#e0d8f9]',
    chipBg: 'bg-[#efecf8] text-[#433487] border-[#e0d8f9]',
    focusRing: 'focus:border-[#433487] focus:ring-1 focus:ring-[#433487]/20',
    configBg: 'bg-gradient-to-br from-white via-[#fcfbff] to-[#efecf8]/40 border-[#e0d8f9]',
    accentColor: '#433487'
  } : {
    primaryText: 'text-[#433487]',
    primaryBg: 'bg-[#433487]',
    primaryHoverBg: 'hover:bg-[#332163]',
    primaryBorder: 'border-[#433487]',
    primaryRing: 'ring-[#F39293]/35',
    softBg: 'bg-[#FFF1E5]',
    softBorder: 'border-[#f6cfc6]',
    activePill: 'bg-[#433487] text-white border-[#433487] shadow-sm font-semibold',
    inactivePill: 'bg-white text-[#4d4d4d] border-[#e9ecef] hover:border-[#433487] hover:text-[#433487]',
    activeCard: 'border-2 border-[#433487] bg-[#fffaf8]/80 ring-2 ring-[#F39293]/40 shadow-sm',
    hoverBorder: 'hover:border-[#433487]',
    checkBg: 'bg-[#433487]',
    btnClass: 'bg-[#433487] hover:bg-[#332163] text-white',
    btnSecondary: 'bg-white hover:bg-[#FFF1E5] text-[#433487] border-[#f6cfc6]',
    chipBg: 'bg-[#FFF1E5] text-[#D24B39] border-[#f6cfc6]',
    focusRing: 'focus:border-[#433487] focus:ring-1 focus:ring-[#433487]/20',
    configBg: 'bg-gradient-to-br from-white via-[#fffaf8] to-[#FFF1E5]/50 border-[#f6cfc6]',
    accentColor: '#D24B39'
  };

  // Detect screen orientation & responsive grid column count
  useEffect(() => {
    const checkViewport = () => {
      if (typeof window !== 'undefined') {
        const isPort = window.innerHeight > window.innerWidth || window.matchMedia('(orientation: portrait)').matches;
        setIsPortrait(isPort);
        const w = window.innerWidth;
        if (w < 640) setColumnCount(1);
        else if (w < 1024) setColumnCount(2);
        else if (w < 1536) setColumnCount(3);
        else setColumnCount(4);
      }
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    window.addEventListener('orientationchange', checkViewport);
    const media = window.matchMedia('(orientation: portrait)');
    if (media.addEventListener) {
      media.addEventListener('change', checkViewport);
    }
    return () => {
      window.removeEventListener('resize', checkViewport);
      window.removeEventListener('orientationchange', checkViewport);
      if (media.removeEventListener) {
        media.removeEventListener('change', checkViewport);
      }
    };
  }, []);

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

  // Keyboard shortcut to close camera on Esc
  useEffect(() => {
    if (!isCameraActive) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopCamera();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCameraActive, stopCamera]);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Launch live camera viewfinder (responsive portrait or landscape)
  const startCamera = async () => {
    stopCamera();
    setCameraError(null);
    setIsCameraLoading(true);
    setIsCameraActive(true);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported by your current browser.');
      }

      const isPort = typeof window !== 'undefined'
        ? (window.innerHeight > window.innerWidth || window.matchMedia('(orientation: portrait)').matches)
        : isPortrait;

      let stream: MediaStream;
      try {
        // Adapt video constraints to match orientation
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: isPort ? 1080 : 1920, min: 720 },
            height: { ideal: isPort ? 1920 : 1080, min: 720 },
            aspectRatio: isPort ? { ideal: 3 / 4 } : { ideal: 16 / 9 }
          },
          audio: false
        });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: 'environment' }
            },
            audio: false
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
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

  // Capture instant photo from live video stream in Landscape
  const capturePhoto = () => {
    if (!videoRef.current) return;

    setIsShutterFlashing(true);
    setTimeout(() => setIsShutterFlashing(false), 200);

    const video = videoRef.current;
    const videoWidth = video.videoWidth || 1280;
    const videoHeight = video.videoHeight || 720;

    const maxDimension = 1280;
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
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = targetWidth;
    canvas.height = targetHeight;
    ctx.drawImage(video, 0, 0, targetWidth, targetHeight);

    const sanitizedDataUrl = canvas.toDataURL('image/jpeg', 0.90);
    stopCamera();
    applyCustomPhoto(sanitizedDataUrl, 'camera');
  };

  // Synchronously sync cached items on mount or mode switch (zero delay / no stale images)
  // then revalidate in background from Supabase
  useEffect(() => {
    // 1. Immediately display cached items without any wait
    const cached = CatalogService.getCachedCatalog(mode);
    setCatalogItems(cached);

    if (!selectedSofa || !cached.some((i) => i.id === selectedSofa.id)) {
      if (cached.length > 0) {
        setSelectedSofa(cached[0]);
      }
    }

    // 2. Background revalidation from database
    let isMounted = true;
    CatalogService.fetchCatalogLive(mode).then((items) => {
      if (isMounted && items && items.length > 0) {
        setCatalogItems(items);
        const current = useVisualizerStore.getState().selectedSofa;
        if (!current || !items.some((i) => i.id === current.id)) {
          setSelectedSofa(items[0]);
        } else {
          const matched = items.find((i) => i.id === current.id);
          if (matched) {
            setSelectedSofa({
              ...current,
              imageUrl: matched.imageUrl,
              price: matched.price,
              variants: matched.variants
            });
          }
        }
      }
    });

    return () => {
      isMounted = false;
    };
  }, [mode, setSelectedSofa]);

  // Reset category filter and pagination when mode switches
  useEffect(() => {
    setActiveCategory('all');
    setFilterModel('all');
    setFilterVariant('all');
    setFilterVariantCategory('all');
    setOpenVariantCategory(null);
    setFilterFabric('all');
    setFilterColor('all');
    setSearchQuery('');
    setVisibleCount(12);
  }, [mode]);

  // Reset visible batch size when filters change so top matches render immediately
  useEffect(() => {
    setVisibleCount(12);
  }, [activeCategory, filterModel, filterVariant, filterVariantCategory, filterFabric, filterColor, searchQuery]);

  // Sync selected attributes & variant when model changes
  useEffect(() => {
    if (selectedSofa?.options && selectedSofa.options.length > 0) {
      if (selectedSofa.selectedVariant?.attributes) {
        setSelectedAttributes({ ...selectedSofa.selectedVariant.attributes });
        return;
      }
      if (selectedSofa.variants && selectedSofa.variants.length > 0) {
        const first = selectedSofa.variants[0];
        setSelectedAttributes({ ...first.attributes });
        if (!selectedSofa.selectedVariant || selectedSofa.selectedVariant.sku !== first.sku) {
          setSelectedSofa({
            ...selectedSofa,
            sku: first.sku,
            price: first.price,
            dimensions: first.dimensions || selectedSofa.dimensions,
            fabric: first.attributes['Fabric'] || selectedSofa.fabric,
            imageUrl: first.cutoutImage || selectedSofa.imageUrl,
            selectedVariant: first
          });
        }
        return;
      }
      const initialAttrs: Record<string, string> = {};
      selectedSofa.options.forEach((opt) => {
        initialAttrs[opt.name] = opt.values[0]?.code || '';
      });
      setSelectedAttributes(initialAttrs);
    } else {
      setSelectedAttributes({});
    }
  }, [selectedSofa?.id]);

  // 1. Available Models for current catalog
  const availableModels = useMemo(() => {
    const list = catalogItems.map((i) => i.name).filter(Boolean);
    return Array.from(new Set(list)).sort();
  }, [catalogItems]);

  // 2. Available Seater Variants / Sizes
  const availableVariants = useMemo(() => {
    const set = new Set<string>();
    catalogItems.forEach((item) => {
      if (item.variants && item.variants.length > 0) {
        item.variants.forEach((v) => {
          const val = v.attributes['Variant'] || v.attributes['Size'];
          if (val) set.add(val);
        });
      } else if (item.options) {
        const opt = item.options.find((o) => o.name === 'Variant' || o.name === 'Size');
        opt?.values.forEach((v) => set.add(v.label || v.code));
      }
    });

    return Array.from(set);
  }, [catalogItems]);

  // Categorized variant groups: Regular, Chaise, Corner, Bed Sizes
  const categorizedVariantGroups = useMemo(() => {
    return groupVariantsByCategory(availableVariants, isBed);
  }, [availableVariants, isBed]);

  // Deterministically sorted flat variant list
  const sortedVariants = useMemo(() => {
    return categorizedVariantGroups.flatMap((g) => g.variants);
  }, [categorizedVariantGroups]);

  // 3. Available Fabrics
  const availableFabrics = useMemo(() => {
    const set = new Set<string>();
    catalogItems.forEach((item) => {
      if (item.variants && item.variants.length > 0) {
        item.variants.forEach((v) => {
          const val = v.attributes['Fabric'];
          if (val) set.add(val);
        });
      } else if (item.options) {
        const opt = item.options.find((o) => o.name === 'Fabric');
        opt?.values.forEach((v) => set.add(v.label || v.code));
      } else if (item.fabric) {
        set.add(item.fabric);
      }
    });
    return Array.from(set).sort();
  }, [catalogItems]);

  // 4. Available Colors with Hex codes
  const availableColors = useMemo(() => {
    const colorMap = new Map<string, string>();
    catalogItems.forEach((item) => {
      if (item.variants && item.variants.length > 0) {
        item.variants.forEach((v) => {
          const colorName = v.attributes['Color'];
          if (colorName && !colorMap.has(colorName)) {
            const colorOpt = item.options?.find((o) => o.name === 'Color');
            const foundVal = colorOpt?.values.find((cv) => cv.code === colorName || cv.label === colorName);
            const hex = foundVal?.metadata?.hex || '#999999';
            colorMap.set(colorName, hex);
          }
        });
      } else if (item.options) {
        const colorOpt = item.options.find((o) => o.name === 'Color');
        colorOpt?.values.forEach((v) => {
          const name = v.label || v.code;
          if (name && !colorMap.has(name)) {
            colorMap.set(name, v.metadata?.hex || '#999999');
          }
        });
      }
    });
    return Array.from(colorMap.entries())
      .map(([name, hex]) => ({ name, hex }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [catalogItems]);

  const activeFilterCount =
    (filterModel !== 'all' ? 1 : 0) +
    (filterVariant !== 'all' || filterVariantCategory !== 'all' ? 1 : 0) +
    (filterFabric !== 'all' ? 1 : 0) +
    (filterColor !== 'all' ? 1 : 0) +
    (searchQuery.trim() !== '' ? 1 : 0);

  const resetAllFilters = () => {
    setFilterModel('all');
    setFilterVariant('all');
    setFilterVariantCategory('all');
    setOpenVariantCategory(null);
    setFilterFabric('all');
    setFilterColor('all');
    setSearchQuery('');
    setActiveCategory('all');
  };

  const filteredItems = useMemo(() => {
    return catalogItems.filter((item) => {
      // 1. Category filter
      if (activeCategory !== 'all' && item.category !== activeCategory) {
        return false;
      }

      // 2. Model filter
      if (filterModel !== 'all' && item.name !== filterModel) {
        return false;
      }

      // 3. Search query filter
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = item.name.toLowerCase().includes(q);
        const styleMatch = item.style.toLowerCase().includes(q);
        const descMatch = (item.description || '').toLowerCase().includes(q);
        const skuMatch = (item.sku || '').toLowerCase().includes(q);
        const fabricMatch = (item.fabric || '').toLowerCase().includes(q);
        const variantMatch = item.variants?.some((v) =>
          Object.values(v.attributes).some((attr) => attr.toLowerCase().includes(q)) ||
          v.sku.toLowerCase().includes(q)
        );
        if (!nameMatch && !styleMatch && !descMatch && !skuMatch && !fabricMatch && !variantMatch) {
          return false;
        }
      }

      // 4. Seater Variant / Bed Size filter (supports category grouping & specific variants)
      if (filterVariant !== 'all') {
        if (filterVariant.startsWith('category:')) {
          const targetCat = filterVariant.replace('category:', '');
          const hasCatVariant = item.variants && item.variants.length > 0
            ? item.variants.some((v) => {
                const val = v.attributes['Variant'] || v.attributes['Size'] || '';
                return categorizeVariant(val, isBed, v.variant_category) === targetCat;
              })
            : item.options?.some((o) =>
                (o.name === 'Variant' || o.name === 'Size') &&
                o.values.some((val) => categorizeVariant(val.label || val.code, isBed) === targetCat)
              );
          if (!hasCatVariant) return false;
        } else {
          const hasVariant = item.variants && item.variants.length > 0
            ? item.variants.some((v) => v.attributes['Variant'] === filterVariant || v.attributes['Size'] === filterVariant)
            : item.options?.some((o) => (o.name === 'Variant' || o.name === 'Size') && o.values.some((val) => val.code === filterVariant || val.label === filterVariant));
          if (!hasVariant) return false;
        }
      } else if (filterVariantCategory !== 'all') {
        const hasCatVariant = item.variants && item.variants.length > 0
          ? item.variants.some((v) => {
              const val = v.attributes['Variant'] || v.attributes['Size'] || '';
              return categorizeVariant(val, isBed, v.variant_category) === filterVariantCategory;
            })
          : item.options?.some((o) =>
              (o.name === 'Variant' || o.name === 'Size') &&
              o.values.some((val) => categorizeVariant(val.label || val.code, isBed) === filterVariantCategory)
            );
        if (!hasCatVariant) return false;
      }

      // 5. Fabric filter
      if (filterFabric !== 'all') {
        const hasFabric = item.variants && item.variants.length > 0
          ? item.variants.some((v) => v.attributes['Fabric'] === filterFabric)
          : (item.options?.some((o) => o.name === 'Fabric' && o.values.some((val) => val.code === filterFabric || val.label === filterFabric)) || item.fabric === filterFabric);
        if (!hasFabric) return false;
      }

      // 6. Color filter
      if (filterColor !== 'all') {
        const hasColor = item.variants && item.variants.length > 0
          ? item.variants.some((v) => v.attributes['Color'] === filterColor)
          : (item.options?.some((o) => o.name === 'Color' && o.values.some((val) => val.code === filterColor || val.label === filterColor)) || item.colors?.includes(filterColor));
        if (!hasColor) return false;
      }

      return true;
    });
  }, [catalogItems, activeCategory, filterModel, filterVariant, filterVariantCategory, filterFabric, filterColor, searchQuery, isBed]);

  const visibleItems = useMemo(() => {
    return filteredItems.slice(0, visibleCount);
  }, [filteredItems, visibleCount]);

  // Auto-reveal next batch when scrolling near the bottom of the visible catalog
  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || visibleCount >= filteredItems.length) return;
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + 12, filteredItems.length));
        }
      },
      { rootMargin: '400px 0px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [visibleCount, filteredItems.length]);

  // Distribute custom upload tile + visible catalog items across columns in left-to-right round-robin order
  const columnBuckets = useMemo(() => {
    const buckets: Array<Array<{ type: 'custom' } | { type: 'item'; item: SofaItem; slotIndex: number }>> = Array.from(
      { length: columnCount },
      () => []
    );

    // Slot 0 is always custom upload tile in column 0
    buckets[0].push({ type: 'custom' });

    // Subsequent catalog items distributed round-robin across columns for natural horizontal ordering
    visibleItems.forEach((item, index) => {
      const targetCol = (index + 1) % columnCount;
      buckets[targetCol].push({ type: 'item', item, slotIndex: index });
    });

    return buckets;
  }, [columnCount, visibleItems]);

  const handleSelectItem = (item: SofaItem) => {
    setCustomSofaImage(null);
    setShowCatalogFilters(false);
    analyticsTracker.setModel(item.name);
    analyticsTracker.trackEvent('select_model', 'model', item.name, {
      category: isBed ? 'bed' : 'sofa',
      style: item.style
    });
    let itemToSelect = item;

    // If active filters match a specific variant or category, pre-select that matching variant
    if (item.variants && item.variants.length > 0) {
      const matched = item.variants.find((v) => {
        const vVal = v.attributes['Variant'] || v.attributes['Size'] || '';
        let matchV = true;
        if (filterVariant !== 'all') {
          if (filterVariant.startsWith('category:')) {
            matchV = categorizeVariant(vVal, isBed, v.variant_category) === filterVariant.replace('category:', '');
          } else {
            matchV = vVal === filterVariant;
          }
        } else if (filterVariantCategory !== 'all') {
          matchV = categorizeVariant(vVal, isBed, v.variant_category) === filterVariantCategory;
        }
        const matchF = filterFabric === 'all' || v.attributes['Fabric'] === filterFabric;
        const matchC = filterColor === 'all' || v.attributes['Color'] === filterColor;
        return matchV && matchF && matchC;
      });

      const effectiveVariant = matched || item.variants[0];

      if (effectiveVariant) {
        const cutout = normalizeImageUrl(
          effectiveVariant.cutoutImage ||
          (effectiveVariant as any).image_url ||
          (effectiveVariant as any).cutout_image_url ||
          (effectiveVariant as any).imageUrl ||
          item.imageUrl
        );
        itemToSelect = {
          ...item,
          sku: effectiveVariant.sku,
          price: effectiveVariant.price,
          dimensions: effectiveVariant.dimensions || item.dimensions,
          fabric: effectiveVariant.attributes['Fabric'] || (effectiveVariant.attributes as any)['fabric'] || item.fabric,
          imageUrl: cutout,
          selectedVariant: {
            ...effectiveVariant,
            cutoutImage: cutout
          }
        };
        setSelectedAttributes({ ...effectiveVariant.attributes });
      }
    }

    setSelectedSofa(itemToSelect);
  };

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

  // Helper to get dynamically cascaded options for a sofa/bed:
  // Variant/Size -> filters available Fabrics -> filters available Colors
  const getFilteredOptions = useCallback((sofa: SofaItem, currentAttrs: Record<string, string>) => {
    if (!sofa.options || sofa.options.length === 0) return [];
    if (!sofa.variants || sofa.variants.length === 0) return sofa.options;

    const sizeKey = isBed ? 'Size' : 'Variant';
    const currentSize = currentAttrs[sizeKey] ||
      currentAttrs['Variant'] ||
      currentAttrs['Size'] ||
      sofa.selectedVariant?.attributes?.[sizeKey] ||
      sofa.selectedVariant?.attributes?.['Variant'] ||
      sofa.selectedVariant?.attributes?.['Size'] ||
      sofa.options.find((o) => o.name === 'Variant' || o.name === 'Size')?.values[0]?.code;

    // 1. Variants matching the currently selected size/variant
    const matchingSizeVariants = sofa.variants.filter((v) => {
      const vSize = v.attributes['Variant'] || v.attributes['Size'];
      return !currentSize || vSize === currentSize;
    });
    const effectiveSizeVariants = matchingSizeVariants.length > 0 ? matchingSizeVariants : sofa.variants;

    // Available fabric names/codes for this size
    const availableFabricCodes = new Set(
      effectiveSizeVariants.map((v) => v.attributes['Fabric']).filter(Boolean)
    );

    const currentFabric = currentAttrs['Fabric'] ||
      sofa.selectedVariant?.attributes?.['Fabric'] ||
      Array.from(availableFabricCodes)[0];

    // 2. Variants matching BOTH currently selected size and fabric
    const matchingSizeAndFabricVariants = effectiveSizeVariants.filter(
      (v) => !currentFabric || v.attributes['Fabric'] === currentFabric
    );
    const effectiveColorVariants = matchingSizeAndFabricVariants.length > 0
      ? matchingSizeAndFabricVariants
      : effectiveSizeVariants;

    // Available color names/codes for this size + fabric
    const availableColorCodes = new Set(
      effectiveColorVariants.map((v) => v.attributes['Color']).filter(Boolean)
    );

    return sofa.options.map((opt) => {
      if (opt.name === 'Variant' || opt.name === 'Size') {
        return opt;
      }
      if (opt.name === 'Fabric') {
        const filteredValues = opt.values.filter(
          (v) => availableFabricCodes.has(v.code) || availableFabricCodes.has(v.label)
        );
        availableFabricCodes.forEach((fCode) => {
          if (!filteredValues.some((v) => v.code === fCode || v.label === fCode)) {
            filteredValues.push({ label: fCode, code: fCode });
          }
        });
        return {
          ...opt,
          values: filteredValues.length > 0 ? filteredValues : opt.values
        };
      }
      if (opt.name === 'Color') {
        const filteredValues = opt.values.filter(
          (v) => availableColorCodes.has(v.code) || availableColorCodes.has(v.label)
        );
        availableColorCodes.forEach((cCode) => {
          if (!filteredValues.some((v) => v.code === cCode || v.label === cCode)) {
            filteredValues.push({
              label: cCode,
              code: cCode,
              metadata: { hex: '#999999' }
            });
          }
        });
        return {
          ...opt,
          values: filteredValues.length > 0 ? filteredValues : opt.values
        };
      }
      return opt;
    });
  }, [isBed]);

  // Helper to get price for an option (e.g. Variant, Size, Fabric) considering active cascade
  const getOptionPrice = (optName: string, valCode: string): string | null => {
    if (!selectedSofa?.variants || selectedSofa.variants.length === 0) return null;

    const sizeOrVariantKey = isBed ? 'Size' : 'Variant';
    const curSize = selectedAttributes[sizeOrVariantKey] || selectedAttributes['Variant'] || selectedAttributes['Size'] || '';
    const curFabric = selectedAttributes['Fabric'] || '';
    const curColor = selectedAttributes['Color'] || '';

    let matched: ProductVariant | undefined;

    if (optName === 'Variant' || optName === 'Size') {
      matched = selectedSofa.variants.find(
        (v) => (v.attributes['Variant'] === valCode || v.attributes['Size'] === valCode) &&
          v.attributes['Fabric'] === curFabric &&
          v.attributes['Color'] === curColor
      );
      if (!matched) {
        matched = selectedSofa.variants.find(
          (v) => (v.attributes['Variant'] === valCode || v.attributes['Size'] === valCode) &&
            v.attributes['Fabric'] === curFabric
        );
      }
      if (!matched) {
        matched = selectedSofa.variants.find(
          (v) => (v.attributes['Variant'] === valCode || v.attributes['Size'] === valCode)
        );
      }
    } else if (optName === 'Fabric') {
      matched = selectedSofa.variants.find(
        (v) => (v.attributes['Variant'] === curSize || v.attributes['Size'] === curSize) &&
          v.attributes['Fabric'] === valCode &&
          v.attributes['Color'] === curColor
      );
      if (!matched) {
        matched = selectedSofa.variants.find(
          (v) => (v.attributes['Variant'] === curSize || v.attributes['Size'] === curSize) &&
            v.attributes['Fabric'] === valCode
        );
      }
      if (!matched) {
        matched = selectedSofa.variants.find((v) => v.attributes['Fabric'] === valCode);
      }
    } else if (optName === 'Color') {
      matched = selectedSofa.variants.find(
        (v) => (v.attributes['Variant'] === curSize || v.attributes['Size'] === curSize) &&
          v.attributes['Fabric'] === curFabric &&
          v.attributes['Color'] === valCode
      );
      if (!matched) {
        matched = selectedSofa.variants.find(
          (v) => v.attributes['Fabric'] === curFabric && v.attributes['Color'] === valCode
        );
      }
      if (!matched) {
        matched = selectedSofa.variants.find((v) => v.attributes['Color'] === valCode);
      }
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

  // Helper to safely extract attribute value from variant regardless of key casing
  const getVariantAttr = (v: ProductVariant | undefined, key: string): string => {
    if (!v || !v.attributes) return '';
    const target = key.toLowerCase();
    for (const [k, val] of Object.entries(v.attributes)) {
      if (k.toLowerCase() === target && typeof val === 'string') return val.trim();
    }
    if (target === 'variant' || target === 'size' || target === 'seating') {
      for (const [k, val] of Object.entries(v.attributes)) {
        const kl = k.toLowerCase();
        if ((kl === 'variant' || kl === 'size' || kl === 'seating') && typeof val === 'string') {
          return val.trim();
        }
      }
    }
    return '';
  };

  // When user toggles any variant option (Seating/Size, Fabric, Color) with cascading dependencies
  const handleOptionChange = (optionName: string, valueCode: string) => {
    if (!selectedSofa) return;

    const sizeOrVariantKey = isBed ? 'Size' : 'Variant';

    if (!selectedSofa.variants || selectedSofa.variants.length === 0) {
      const newAttributes = {
        ...selectedAttributes,
        [optionName]: valueCode
      };
      setSelectedAttributes(newAttributes);
      return;
    }

    let nextVariantVal =
      selectedAttributes[sizeOrVariantKey] ||
      selectedAttributes['Variant'] ||
      selectedAttributes['Size'] ||
      getVariantAttr(selectedSofa.selectedVariant, 'Variant') ||
      getVariantAttr(selectedSofa.selectedVariant, 'Size') ||
      selectedSofa.options?.find((o) => o.name.toLowerCase() === 'variant' || o.name.toLowerCase() === 'size')?.values[0]?.code ||
      '';

    let nextFabricVal =
      selectedAttributes['Fabric'] ||
      getVariantAttr(selectedSofa.selectedVariant, 'Fabric') ||
      selectedSofa.fabric ||
      '';

    let nextColorVal =
      selectedAttributes['Color'] ||
      getVariantAttr(selectedSofa.selectedVariant, 'Color') ||
      '';

    const optLower = optionName.toLowerCase();
    if (optLower === 'variant' || optLower === 'size' || optLower === 'seating') {
      nextVariantVal = valueCode.trim();

      // 1. Get all variants matching the newly selected size/variant
      const matchingSizeVariants = selectedSofa.variants.filter((v) => {
        const vVal = getVariantAttr(v, 'Variant') || getVariantAttr(v, 'Size');
        return vVal.toLowerCase() === nextVariantVal.toLowerCase();
      });
      const candidateVariants = matchingSizeVariants.length > 0 ? matchingSizeVariants : selectedSofa.variants;

      // 2. Check if currently selected fabric is available in this new variant
      const availableFabrics = Array.from(
        new Set(candidateVariants.map((v) => getVariantAttr(v, 'Fabric')).filter(Boolean))
      );

      if (!availableFabrics.some((f) => f.toLowerCase() === nextFabricVal.toLowerCase())) {
        nextFabricVal = availableFabrics[0] || nextFabricVal;
      }

      // 3. Check if currently selected color is available in this variant + fabric
      const matchingSizeAndFabricVariants = candidateVariants.filter(
        (v) => getVariantAttr(v, 'Fabric').toLowerCase() === nextFabricVal.toLowerCase()
      );
      const colorCandidateVariants = matchingSizeAndFabricVariants.length > 0 ? matchingSizeAndFabricVariants : candidateVariants;

      const availableColors = Array.from(
        new Set(colorCandidateVariants.map((v) => getVariantAttr(v, 'Color')).filter(Boolean))
      );

      if (!availableColors.some((c) => c.toLowerCase() === nextColorVal.toLowerCase())) {
        nextColorVal = availableColors[0] || nextColorVal;
      }
    } else if (optLower === 'fabric') {
      nextFabricVal = valueCode.trim();

      const matchingSizeVariants = selectedSofa.variants.filter((v) => {
        const vVal = getVariantAttr(v, 'Variant') || getVariantAttr(v, 'Size');
        return vVal.toLowerCase() === nextVariantVal.toLowerCase();
      });
      const candidateVariants = matchingSizeVariants.length > 0 ? matchingSizeVariants : selectedSofa.variants;

      const matchingSizeAndFabricVariants = candidateVariants.filter(
        (v) => getVariantAttr(v, 'Fabric').toLowerCase() === nextFabricVal.toLowerCase()
      );
      const colorCandidateVariants = matchingSizeAndFabricVariants.length > 0 ? matchingSizeAndFabricVariants : candidateVariants;

      const availableColors = Array.from(
        new Set(colorCandidateVariants.map((v) => getVariantAttr(v, 'Color')).filter(Boolean))
      );

      if (!availableColors.some((c) => c.toLowerCase() === nextColorVal.toLowerCase())) {
        nextColorVal = availableColors[0] || nextColorVal;
      }
    } else if (optLower === 'color') {
      nextColorVal = valueCode.trim();
    }

    const newAttributes: Record<string, string> = {
      ...selectedAttributes,
      [sizeOrVariantKey]: nextVariantVal,
      Variant: nextVariantVal,
      Size: nextVariantVal,
      Fabric: nextFabricVal,
      Color: nextColorVal,
      [optionName]: valueCode
    };

    setSelectedAttributes(newAttributes);

    // Find exact matching variant with case-insensitivity
    let matchedVariant = selectedSofa.variants.find((v) => {
      const vSize = getVariantAttr(v, 'Variant') || getVariantAttr(v, 'Size');
      const vFabric = getVariantAttr(v, 'Fabric');
      const vColor = getVariantAttr(v, 'Color');
      return (
        vSize.toLowerCase() === nextVariantVal.toLowerCase() &&
        vFabric.toLowerCase() === nextFabricVal.toLowerCase() &&
        vColor.toLowerCase() === nextColorVal.toLowerCase()
      );
    });

    if (!matchedVariant) {
      matchedVariant = selectedSofa.variants.find((v) => {
        const vSize = getVariantAttr(v, 'Variant') || getVariantAttr(v, 'Size');
        const vFabric = getVariantAttr(v, 'Fabric');
        return (
          vSize.toLowerCase() === nextVariantVal.toLowerCase() &&
          vFabric.toLowerCase() === nextFabricVal.toLowerCase()
        );
      });
    }

    if (!matchedVariant) {
      matchedVariant = selectedSofa.variants.find((v) => {
        const vSize = getVariantAttr(v, 'Variant') || getVariantAttr(v, 'Size');
        return vSize.toLowerCase() === nextVariantVal.toLowerCase();
      });
    }

    if (!matchedVariant) {
      matchedVariant = selectedSofa.variants[0];
    }

    if (matchedVariant) {
      const variantCutout = normalizeImageUrl(
        matchedVariant.cutoutImage ||
        (matchedVariant as any).image_url ||
        (matchedVariant as any).cutout_image_url ||
        (matchedVariant as any).imageUrl ||
        selectedSofa.imageUrl
      );

      setSelectedSofa({
        ...selectedSofa,
        sku: matchedVariant.sku,
        price: matchedVariant.price,
        dimensions: matchedVariant.dimensions || selectedSofa.dimensions,
        fabric: getVariantAttr(matchedVariant, 'Fabric') || nextFabricVal || selectedSofa.fabric,
        imageUrl: variantCutout || selectedSofa.imageUrl,
        selectedVariant: {
          ...matchedVariant,
          cutoutImage: variantCutout
        }
      });
    }
  };

  return (
    <div className="w-full space-y-5">
      {/* Step Navigation Bar: Return to Room Selection */}
      <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#fafafa] border border-[#ebebeb] shadow-2xs">
        <button
          type="button"
          onClick={() => {
            useVisualizerStore.getState().setActiveStep(1);
            const el = document.getElementById('studio');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white border shadow-2xs hover:shadow-xs transition-all cursor-pointer touch-manipulation group ${
            isBed
              ? 'border-[#ede7f6] text-[#502880] hover:bg-[#f5f2fb]'
              : 'border-[#fed7aa] text-[#ea580c] hover:bg-[#fff7ed]'
          }`}
          title="Return to room selection and upload"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
          <span>← Back to Room Selector</span>
        </button>
        <span className="text-[11px] font-medium text-[#737373] hidden sm:inline">
          Step 2 of 2: Select & Customize {isBed ? 'Bed' : 'Sofa'}
        </span>
      </div>

      {/* If custom photo is active, show custom status bar with Alignment */}
      {customSofaImage && (
        <div className={`p-4 sm:p-5 rounded-2xl border ${theme.primaryBorder} ${theme.softBg} shadow-sm flex flex-wrap items-center justify-between gap-4 animate-in fade-in duration-300`}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg overflow-hidden bg-neutral-200 border border-[#ebebeb] shrink-0">
              <img src={customSofaImage} alt="Custom reference" className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className={`w-4 h-4 ${theme.primaryText}`} />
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
            <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setAlignment('left')}
                className={`flex-1 sm:flex-none justify-center min-h-[38px] px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border touch-manipulation active:scale-98 ${
                  alignment === 'left'
                    ? `${theme.primaryBg} text-white ${theme.primaryBorder} shadow-xs font-semibold`
                    : `bg-white text-[#4d4d4d] border-[#ebebeb] hover:${theme.primaryBorder} hover:${theme.primaryText}`
                }`}
                title="Align the sofa or bed with respect to the left side"
              >
                <AlignLeft className="w-3.5 h-3.5" />
                <span>Left</span>
              </button>

              <button
                type="button"
                onClick={() => setAlignment('center')}
                className={`flex-1 sm:flex-none justify-center min-h-[38px] px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border touch-manipulation active:scale-98 ${
                  alignment === 'center'
                    ? `${theme.primaryBg} text-white ${theme.primaryBorder} shadow-xs font-semibold`
                    : `bg-white text-[#4d4d4d] border-[#ebebeb] hover:${theme.primaryBorder} hover:${theme.primaryText}`
                }`}
                title="Align the sofa or bed with respect to center position"
              >
                <AlignCenter className="w-3.5 h-3.5" />
                <span>Center</span>
              </button>

              <button
                type="button"
                onClick={() => setAlignment('right')}
                className={`flex-1 sm:flex-none justify-center min-h-[38px] px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border touch-manipulation active:scale-98 ${
                  alignment === 'right'
                    ? `${theme.primaryBg} text-white ${theme.primaryBorder} shadow-xs font-semibold`
                    : `bg-white text-[#4d4d4d] border-[#ebebeb] hover:${theme.primaryBorder} hover:${theme.primaryText}`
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


      {/* CATALOG FILTERS TOGGLE & DRAWER (COLLAPSIBLE / REPLACED BY VARIANT OPTIONS) */}
      <div className="space-y-3">
        {/* Toggle button when a sofa is selected */}
        {selectedSofa && !customSofaImage && (
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#ebebeb]">
            <button
              type="button"
              onClick={() => setShowCatalogFilters(!showCatalogFilters)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer touch-manipulation ${
                showCatalogFilters || activeFilterCount > 0
                  ? `${theme.primaryBg} text-white ${theme.primaryBorder} shadow-2xs`
                  : 'bg-white text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{showCatalogFilters ? 'Hide Catalog Filters' : `Browse / Filter All ${isBed ? 'Beds' : 'Sofas'}`}</span>
              {activeFilterCount > 0 && (
                <span className="bg-[#f87614] text-white text-[9px] font-bold px-1.5 rounded-full font-mono">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${showCatalogFilters ? 'rotate-180' : ''}`} />
            </button>

            <span className="text-[11px] text-[#8f8f8f] font-mono">
              {filteredItems.length} {filteredItems.length === 1 ? 'model' : 'models'}
            </span>
          </div>
        )}

        {/* Filter Bar & Pills (Shown if toggled open OR if no sofa is selected) */}
        {(!selectedSofa || showCatalogFilters || activeFilterCount > 0) && (
          <div className="space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
            {/* Category Filter Pills & Supabase Status Badge */}
      <div className="flex items-center justify-between gap-3 overflow-x-auto pb-1.5 scrollbar-none touch-scroll-x -mx-1 px-1">
        <div className="flex items-center gap-1.5 sm:gap-2">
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
                className={`whitespace-nowrap text-xs px-3.5 sm:px-4 py-2 sm:py-1.5 min-h-[38px] sm:min-h-[36px] rounded-full font-medium transition-all cursor-pointer border touch-manipulation active:scale-95 ${
                  activeCategory === cat.value ? theme.activePill : theme.inactivePill
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Right side controls: Live camera quick action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => startCamera()}
            className={`text-xs flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 min-h-[36px] bg-white cursor-pointer transition-colors shadow-2xs font-medium border touch-manipulation ${theme.softBorder} ${theme.primaryText}`}
            title={`Snap live photo of any ${isBed ? 'bed' : 'sofa'}`}
          >
            <Camera className={`w-3.5 h-3.5 ${theme.primaryText}`} />
            <span className="hidden sm:inline">Camera</span>
          </button>
        </div>
      </div>

      {/* SEARCH & ADVANCED FILTERS BAR (COLOR, FABRIC, MODEL, SEATER VARIANT) */}
      <div className="bg-white border border-[#e9ecef] rounded-2xl p-3.5 sm:p-4 shadow-2xs space-y-3">
        {/* Top Control Bar: Search Input, Quick Filter Toggle, Count, Reset */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search Wakefit ${isBed ? 'beds' : 'sofas'} by model, fabric, color, or variant...`}
              aria-label={`Search Wakefit ${isBed ? 'beds' : 'sofas'} by model, fabric, color, or variant`}
              className={`w-full pl-9 pr-8 py-2 bg-[#faf8fd] border border-[#e9ecef] rounded-xl text-xs text-[#101137] placeholder:text-[#8f8f8f] focus:outline-none transition-all focus-visible:ring-2 focus-visible:ring-[#171717]`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#101137] p-1 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]"
                title="Clear search"
                aria-label="Clear search input"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 justify-between sm:justify-end">
            {/* Filter Toggle Button */}
            <button
              type="button"
              onClick={() => setIsFilterExpanded(!isFilterExpanded)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer ${
                isFilterExpanded || activeFilterCount > 0
                  ? `${theme.primaryBg} text-white ${theme.primaryBorder} shadow-xs`
                  : `bg-white text-[#4d4d4d] border-[#e9ecef] hover:${theme.primaryBorder} hover:${theme.primaryText}`
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="bg-[#f87614] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full font-mono">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isFilterExpanded ? 'rotate-180' : ''}`} />
            </button>

            {/* Results Counter */}
            <span className={`text-[11px] font-semibold font-mono px-2.5 py-1.5 rounded-lg border ${theme.chipBg}`}>
              {filteredItems.length} {filteredItems.length === 1 ? (isBed ? 'bed' : 'sofa') : (isBed ? 'beds' : 'sofas')}
            </span>

            {/* Reset All Filters button if active */}
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs text-[#f87614] hover:underline font-semibold px-2 py-1 cursor-pointer flex items-center gap-1"
                title="Reset all filters"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Expandable Filter Controls Drawer */}
        {(isFilterExpanded || activeFilterCount > 0) && (
          <div className="pt-3 border-t border-[#ebebeb] space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {/* 1. Sofa / Bed Model Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-[#4d4d4d] uppercase tracking-wider mb-1">
                  {isBed ? 'Bed Model' : 'Sofa Model'}
                </label>
                <select
                  value={filterModel}
                  onChange={(e) => setFilterModel(e.target.value)}
                  className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717] cursor-pointer"
                >
                  <option value="all">All Models ({availableModels.length})</option>
                  {availableModels.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Seater Variant / Bed Size Filter with Category Grouping */}
              <div>
                <label className="block text-[11px] font-semibold text-[#4d4d4d] uppercase tracking-wider mb-1">
                  {isBed ? 'Bed Size' : 'Seater Variant'}
                </label>
                <select
                  value={filterVariant}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFilterVariant(val);
                    if (val.startsWith('category:')) {
                      const cat = val.replace('category:', '');
                      setFilterVariantCategory(cat);
                      setOpenVariantCategory(cat);
                    } else if (val === 'all') {
                      setFilterVariantCategory('all');
                      setOpenVariantCategory(null);
                    } else {
                      const cat = categorizeVariant(val, isBed);
                      setFilterVariantCategory(cat);
                      setOpenVariantCategory(cat);
                    }
                  }}
                  className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717] cursor-pointer"
                >
                  <option value="all">
                    {isBed ? 'All Bed Sizes' : 'All Seater Variants'} ({sortedVariants.length})
                  </option>
                  {categorizedVariantGroups.map((group) => (
                    <optgroup key={group.category} label={`── ${group.category} (${group.variants.length}) ──`}>
                      {!isBed && (
                        <option value={`category:${group.category}`} className="font-semibold text-amber-700">
                          ★ All {group.category} ({group.variants.length})
                        </option>
                      )}
                      {group.variants.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              {/* 3. Fabric Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-[#4d4d4d] uppercase tracking-wider mb-1">
                  Fabric Upholstery
                </label>
                <select
                  value={filterFabric}
                  onChange={(e) => setFilterFabric(e.target.value)}
                  className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717] cursor-pointer"
                >
                  <option value="all">All Fabrics ({availableFabrics.length})</option>
                  {availableFabrics.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. Color Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-[#4d4d4d] uppercase tracking-wider mb-1">
                  Color Scheme
                </label>
                <select
                  value={filterColor}
                  onChange={(e) => setFilterColor(e.target.value)}
                  className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717] cursor-pointer"
                >
                  <option value="all">All Colors ({availableColors.length})</option>
                  {availableColors.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Seater & Category Bar with Expandable Options Drawer */}
            {categorizedVariantGroups.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-[#f0f0f0]">
                {/* 1. Category Switcher Tabs: All Types | Regular ▾ | Chaise ▾ | Corner ▾ | Combo ▾ */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] uppercase font-semibold text-[#8f8f8f] tracking-wider mr-1">
                    {isBed ? 'Sizes' : 'Categories'}:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterVariantCategory('all');
                      setFilterVariant('all');
                      setOpenVariantCategory(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                      filterVariantCategory === 'all' && filterVariant === 'all' && !openVariantCategory
                        ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                        : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717]'
                    }`}
                  >
                    All Types
                  </button>

                  {categorizedVariantGroups.map((grp) => {
                    const isOpen = openVariantCategory === grp.category;
                    const isFilteringCategory =
                      filterVariantCategory === grp.category ||
                      filterVariant === `category:${grp.category}` ||
                      (filterVariant !== 'all' && categorizeVariant(filterVariant, isBed) === grp.category);

                    return (
                      <button
                        key={grp.category}
                        type="button"
                        onClick={() => {
                          if (isOpen) {
                            setOpenVariantCategory(null);
                          } else {
                            setOpenVariantCategory(grp.category);
                            setFilterVariantCategory(grp.category);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${
                          isOpen || isFilteringCategory
                            ? `${theme.primaryBg} text-white ${theme.primaryBorder} shadow-xs font-semibold`
                            : 'bg-white text-[#333333] border-[#e0e0e0] hover:border-[#171717] hover:bg-neutral-50'
                        }`}
                      >
                        <span>{grp.label}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                            isOpen || isFilteringCategory ? 'bg-white/25 text-white' : 'bg-[#f0f0f0] text-[#666666]'
                          }`}
                        >
                          {grp.variants.length}
                        </span>
                        {isOpen ? (
                          <ChevronUp className="w-3.5 h-3.5 opacity-90" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* 2. OPEN CATEGORY OPTIONS TRAY: Opens when any category (e.g. Regular, Chaise, Combo) is clicked */}
                {openVariantCategory && (
                  (() => {
                    const activeGroup = categorizedVariantGroups.find((g) => g.category === openVariantCategory);
                    if (!activeGroup) return null;

                    return (
                      <div className="bg-[#f9fafb] border border-[#e5e7eb] rounded-xl p-3 space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
                        <div className="flex items-center justify-between gap-2 flex-wrap pb-1.5 border-b border-[#e5e7eb]">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#171717]">
                              {activeGroup.category} Options ({activeGroup.variants.length})
                            </span>
                            <span className="text-[10px] text-[#6b7280]">
                              (Click to select a variant)
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {!isBed && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFilterVariant(`category:${activeGroup.category}`);
                                  setFilterVariantCategory(activeGroup.category);
                                }}
                                className={`text-[11px] px-2.5 py-1 rounded-md font-medium border transition-all cursor-pointer ${
                                  filterVariant === `category:${activeGroup.category}`
                                    ? `${theme.primaryBg} text-white ${theme.primaryBorder} font-semibold shadow-2xs`
                                    : 'bg-white text-[#374151] border-[#d1d5db] hover:border-[#171717]'
                                }`}
                              >
                                ★ Select All {activeGroup.category}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setOpenVariantCategory(null)}
                              className="text-[11px] text-[#6b7280] hover:text-[#111827] px-1.5 py-0.5 rounded hover:bg-[#e5e7eb] transition-colors cursor-pointer"
                              title="Close drawer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* List of open options for this category */}
                        <div className="flex items-center gap-2 flex-wrap pt-0.5">
                          {activeGroup.variants.map((v) => {
                            const isSelected = filterVariant === v;

                            return (
                              <button
                                key={v}
                                type="button"
                                onClick={() => {
                                  if (filterVariant === v) {
                                    setFilterVariant('all');
                                    setFilterVariantCategory('all');
                                  } else {
                                    setFilterVariant(v);
                                    setFilterVariantCategory(categorizeVariant(v, isBed));
                                  }
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer flex items-center gap-1.5 touch-manipulation active:scale-98 ${
                                  isSelected
                                    ? `${theme.primaryBg} text-white ${theme.primaryBorder} shadow-xs font-semibold`
                                    : 'bg-white text-[#374151] border-[#d1d5db] hover:border-[#171717] hover:bg-neutral-50'
                                }`}
                              >
                                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                <span>{v}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            )}

            {/* Quick Popular Color Swatches Bar */}
            {availableColors.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                <span className="text-[10px] uppercase font-semibold text-[#8f8f8f] tracking-wider mr-1">
                  Quick Color:
                </span>
                <button
                  type="button"
                  onClick={() => setFilterColor('all')}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition-all cursor-pointer ${
                    filterColor === 'all'
                      ? 'bg-[#171717] text-white border-[#171717]'
                      : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717]'
                  }`}
                >
                  All
                </button>
                {availableColors.slice(0, 10).map((c) => {
                  const isColorActive = filterColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setFilterColor(isColorActive ? 'all' : c.name)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] transition-all cursor-pointer ${
                        isColorActive
                          ? 'border-[#171717] bg-[#171717] text-white'
                          : 'border-[#ebebeb] bg-white text-[#4d4d4d] hover:border-[#171717]'
                      }`}
                      title={c.name}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span className="truncate max-w-[90px]">{c.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Active Filter Chips Strip */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#ebebeb]">
            <span className="text-[10px] font-semibold text-[#8f8f8f] uppercase tracking-wider mr-1">
              Active Filters:
            </span>

            {filterModel !== 'all' && (
              <button
                type="button"
                onClick={() => setFilterModel('all')}
                className={`inline-flex items-center gap-1 text-[11px] text-white px-2.5 py-0.5 rounded-full cursor-pointer transition-all ${theme.primaryBg} hover:opacity-90 shadow-2xs`}
              >
                <span>Model: {filterModel}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filterVariant !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  setFilterVariant('all');
                  setFilterVariantCategory('all');
                }}
                className={`inline-flex items-center gap-1 text-[11px] text-white px-2.5 py-0.5 rounded-full cursor-pointer transition-all ${theme.primaryBg} hover:opacity-90 shadow-2xs`}
              >
                <span>
                  {filterVariant.startsWith('category:')
                    ? `Category: ${filterVariant.replace('category:', '')}`
                    : `${isBed ? 'Size' : 'Variant'}: ${filterVariant}`}
                </span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filterVariant === 'all' && filterVariantCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setFilterVariantCategory('all')}
                className={`inline-flex items-center gap-1 text-[11px] text-white px-2.5 py-0.5 rounded-full cursor-pointer transition-all ${theme.primaryBg} hover:opacity-90 shadow-2xs`}
              >
                <span>Category: {filterVariantCategory}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filterFabric !== 'all' && (
              <button
                type="button"
                onClick={() => setFilterFabric('all')}
                className={`inline-flex items-center gap-1 text-[11px] text-white px-2.5 py-0.5 rounded-full cursor-pointer transition-all ${theme.primaryBg} hover:opacity-90 shadow-2xs`}
              >
                <span>Fabric: {filterFabric}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filterColor !== 'all' && (
              <button
                type="button"
                onClick={() => setFilterColor('all')}
                className={`inline-flex items-center gap-1.5 text-[11px] text-white px-2.5 py-0.5 rounded-full cursor-pointer transition-all ${theme.primaryBg} hover:opacity-90 shadow-2xs`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/40"
                  style={{ backgroundColor: availableColors.find((c) => c.name === filterColor)?.hex || '#999999' }}
                />
                <span>Color: {filterColor}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {searchQuery.trim() !== '' && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className={`inline-flex items-center gap-1 text-[11px] text-white px-2.5 py-0.5 rounded-full cursor-pointer transition-all ${theme.primaryBg} hover:opacity-90 shadow-2xs`}
              >
                <span>&quot;{searchQuery}&quot;</span>
                <X className="w-3 h-3" />
              </button>
            )}

            <button
              type="button"
              onClick={resetAllFilters}
              className={`text-[11px] font-semibold hover:underline px-1.5 py-0.5 cursor-pointer ml-auto ${theme.primaryText}`}
            >
              Clear all
            </button>
          </div>
        )}
      </div>
          </div>
        )}
      </div>


      {/* Furniture Grid Header & Results Counter */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-semibold text-[#171717] uppercase tracking-wider">
            {isBed ? 'Wakefit Beds' : 'Wakefit Sofas'}
          </h3>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#f2f2f2] text-[#4d4d4d] border border-[#ebebeb]">
            {filteredItems.length} {filteredItems.length === 1 ? 'model' : 'models'}
          </span>
        </div>
        {activeFilterCount > 0 && (
          <span className="text-[11px] text-[#8f8f8f]">
            Filtered by {activeFilterCount} {activeFilterCount === 1 ? 'criteria' : 'criteria'}
          </span>
        )}
      </div>

      {/* Hidden file pickers for custom upload */}
      <input
        ref={customFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleCustomUpload}
        className="hidden"
      />

      <input
        ref={mobileCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleCustomUpload}
        className="hidden"
      />

      {/* Furniture Catalog Layout with Responsive Column Masonry (Tightly packed, no empty drop down void) */}
      {filteredItems.length === 0 ? (
        <div className="p-8 bg-white border border-[#ebebeb] rounded-2xl text-center space-y-3 my-2 w-full">
          <div className="w-12 h-12 rounded-full bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mx-auto text-[#8f8f8f]">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[#171717]">No {isBed ? 'beds' : 'sofas'} found</h4>
            <p className="text-xs text-[#8f8f8f] mt-1 max-w-sm mx-auto">
              No items match your active filter combination. Try clearing some filters to explore more Wakefit models.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAllFilters}
            className={`px-4 py-2 ${theme.primaryBg} hover:opacity-90 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer shadow-xs inline-flex items-center gap-1.5`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset All Filters</span>
          </button>
        </div>
      ) : (
        <div className="flex gap-4 md:gap-5 items-start w-full">
          {columnBuckets.map((bucket, colIdx) => (
            <div key={colIdx} className="flex flex-col gap-4 md:gap-5 flex-1 min-w-0">
              {bucket.map((entry) => {
                if (entry.type === 'custom') {
                  return (
                    <div
                      key="custom-tile"
                      className={`relative border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-between text-center min-h-[230px] h-fit transition-all group ${
                        customSofaImage
                          ? `${theme.primaryBorder} ${theme.softBg} shadow-xs`
                          : `border-[#ebebeb] hover:${theme.primaryBorder} bg-white`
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
                                onClick={() => startCamera()}
                                className={`btn-square-sm text-[11px] py-1 px-2.5 flex items-center gap-1 cursor-pointer font-medium ${theme.primaryText}`}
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
                            <div className={`w-11 h-11 rounded-full bg-white border border-[#ebebeb] flex items-center justify-center mb-2 group-hover:scale-105 transition-transform ${theme.softBorder}`}>
                              <Camera className={`w-5 h-5 ${theme.primaryText}`} />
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
                              onClick={() => startCamera()}
                              className={`w-full py-2 px-3 rounded-lg min-h-[40px] ${theme.primaryBg} hover:opacity-90 text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all touch-manipulation`}
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>Take Photo</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => customFileInputRef.current?.click()}
                              className={`w-full py-2 px-3 rounded-lg min-h-[40px] bg-white hover:bg-neutral-50 text-[#4d4d4d] hover:${theme.primaryText} border border-[#ebebeb] text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all touch-manipulation`}
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>Upload</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                const item = entry.item;
                const isSelected = selectedSofa?.id === item.id && !customSofaImage;
                const hasExpandedVariants = isSelected && Boolean(selectedSofa?.options && selectedSofa.options.length > 0);

                // Find active matching variant for live card preview
                const previewVariant = item.variants?.find((v) => {
                  const vVal = v.attributes['Variant'] || v.attributes['Size'] || '';
                  let matchV = true;
                  if (filterVariant !== 'all') {
                    if (filterVariant.startsWith('category:')) {
                      matchV = categorizeVariant(vVal, isBed, v.variant_category) === filterVariant.replace('category:', '');
                    } else {
                      matchV = vVal === filterVariant;
                    }
                  } else if (filterVariantCategory !== 'all') {
                    matchV = categorizeVariant(vVal, isBed, v.variant_category) === filterVariantCategory;
                  }
                  const matchF = filterFabric === 'all' || v.attributes['Fabric'] === filterFabric;
                  const matchC = filterColor === 'all' || v.attributes['Color'] === filterColor;
                  return matchV && matchF && matchC;
                });

                const liveVariantImg = isSelected && selectedSofa?.id === item.id && selectedSofa?.selectedVariant
                  ? (selectedSofa.selectedVariant.cutoutImage ||
                     (selectedSofa.selectedVariant as any)?.image_url ||
                     (selectedSofa.selectedVariant as any)?.cutout_image_url ||
                     (selectedSofa.selectedVariant as any)?.imageUrl ||
                     selectedSofa.imageUrl)
                  : (previewVariant?.cutoutImage ||
                     (previewVariant as any)?.image_url ||
                     (previewVariant as any)?.cutout_image_url ||
                     item.imageUrl);
                const displayImage = liveVariantImg;
                const displayPrice = isSelected && selectedSofa?.id === item.id && selectedSofa?.price
                  ? selectedSofa.price
                  : (previewVariant?.price || item.price);
                const displayMrp = isSelected && selectedSofa?.id === item.id && selectedSofa?.selectedVariant?.mrp
                  ? selectedSofa.selectedVariant.mrp
                  : (previewVariant?.mrp || item.variants?.[0]?.mrp);
                const numericPrice = parseInt((displayPrice || '').replace(/[^0-9]/g, ''), 10);
                const computedMrpNum = displayMrp
                  ? parseInt(displayMrp.replace(/[^0-9]/g, ''), 10)
                  : (numericPrice > 0 ? Math.round((numericPrice * 1.28) / 100) * 100 : 0);
                const cardDiscountPct = numericPrice > 0 && computedMrpNum > numericPrice
                  ? Math.round(((computedMrpNum - numericPrice) / computedMrpNum) * 100)
                  : 0;
                const monthlyEmi = numericPrice > 0 ? Math.max(499, Math.round(numericPrice / 6)) : 0;
                const colorOptionValues = item.options?.find((o) => o.name.toLowerCase() === 'color')?.values || [];
                const cardColorSwatches = colorOptionValues.length > 0
                  ? colorOptionValues.slice(0, 5).map((val) => ({
                      name: val.label || val.code,
                      hex: val.metadata?.hex || '#8f8f8f'
                    }))
                  : (item.colors || []).slice(0, 5).map((c) => ({
                      name: c,
                      hex: c.startsWith('#') ? c : '#8f8f8f'
                    }));
                const productPageUrl =
                  (isSelected ? selectedSofa?.selectedVariant?.product_url : previewVariant?.product_url) ||
                  item.product_url ||
                  item.product_link ||
                  `https://www.wakefit.co/search?q=${encodeURIComponent(item.name)}`;

                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    aria-label={`Select ${item.name}, priced at ${displayPrice}`}
                    onClick={() => handleSelectItem(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectItem(item);
                      }
                    }}
                    className={`hairline-card p-3 cursor-pointer flex flex-col transition-all duration-200 relative group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] focus-visible:ring-offset-2 hover:-translate-y-0.5 h-fit ${
                      isSelected ? `${theme.activeCard} ring-1` : `hover:${theme.primaryBorder} hover:shadow-md`
                    }`}
                  >
                    <div className="space-y-2">
                      {/* Image & Storefront Badges */}
                      <div className="relative aspect-4/3 w-full rounded-lg overflow-hidden bg-[#f7f7f8] shimmer-skeleton border border-[#f0f0f0] mb-2">
                        <img
                          src={getThumbnailUrl(displayImage, 480)}
                          alt={item.name}
                          loading={entry.slotIndex < 4 ? 'eager' : 'lazy'}
                          decoding="async"
                          fetchPriority={entry.slotIndex < 4 ? 'high' : 'auto'}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => {
                            const imgEl = e.target as HTMLImageElement;
                            if (!imgEl.dataset.retriedFull) {
                              imgEl.dataset.retriedFull = '1';
                              imgEl.src = normalizeImageUrl(displayImage);
                            } else {
                              imgEl.src = 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=75';
                            }
                          }}
                        />
                        {item.tag && (
                          <span className="absolute top-2 left-2 bg-[#433487]/95 backdrop-blur-md text-white text-[10px] px-2 py-0.5 rounded-[4px] font-semibold border border-white/15 shadow-2xs">
                            {item.tag}
                          </span>
                        )}
                        {cardDiscountPct > 0 && !isSelected && (
                          <span className="absolute bottom-2 left-2 bg-[#D24B39] text-white text-[9px] px-1.5 py-0.5 rounded-[4px] font-bold shadow-2xs">
                            {cardDiscountPct}% OFF
                          </span>
                        )}
                        {isSelected ? (
                          <div className={`absolute top-2 right-2 w-5 h-5 rounded-full text-white flex items-center justify-center shadow-md ${theme.checkBg}`}>
                            <Check className="w-3 h-3 text-white stroke-[3]" />
                          </div>
                        ) : (
                          <span className="absolute bottom-2 right-2 bg-white/95 backdrop-blur-xs text-[#171717] text-[9px] font-semibold px-1.5 py-0.5 rounded-[4px] border border-[#ebebeb] shadow-2xs">
                            ★ 4.7
                          </span>
                        )}
                      </div>

                      {/* Title & Wakefit Shopping Price Block */}
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-semibold text-xs sm:text-[13px] text-[#171717] leading-snug">
                            {item.name}
                          </h4>
                          <span className="text-[10px] font-mono text-[#8f8f8f] shrink-0 pt-0.5">
                            {item.dimensions.split('x')[0]}
                          </span>
                        </div>

                        <div className="flex items-baseline flex-wrap gap-1.5">
                          <span className={`text-sm font-bold font-mono ${theme.primaryText}`}>
                            {displayPrice}
                          </span>
                          {cardDiscountPct > 0 && (
                            <>
                              <span className="text-[11px] text-[#8f8f8f] line-through font-mono">
                                ₹{computedMrpNum.toLocaleString('en-IN')}
                              </span>
                              <span className="text-[10px] font-bold text-emerald-700">
                                ({cardDiscountPct}% off)
                              </span>
                            </>
                          )}
                        </div>

                        {monthlyEmi > 0 && (
                          <p className="text-[10px] text-[#4d4d4d]">
                            No-Cost EMI from <span className="font-semibold text-[#171717]">₹{monthlyEmi.toLocaleString('en-IN')}/mo</span>
                          </p>
                        )}
                      </div>

                      <p className="text-[11px] text-[#8f8f8f] line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>

                      {/* Swatch Preview + Specs + Wakefit Link Footer */}
                      <div className="pt-2 border-t border-[#ebebeb] flex items-center justify-between gap-2 text-[10px] text-[#8f8f8f]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {cardColorSwatches.length > 0 && (
                            <div className="flex items-center -space-x-1 shrink-0" title="Available finishes">
                              {cardColorSwatches.map((sw) => (
                                <span
                                  key={sw.name}
                                  className="w-3 h-3 rounded-full border border-white ring-1 ring-black/10"
                                  style={{ backgroundColor: sw.hex }}
                                  title={sw.name}
                                />
                              ))}
                            </div>
                          )}
                          <span className="truncate font-medium text-[#4d4d4d]">{item.fabric}</span>
                        </div>

                        <a
                          href={productPageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#502880] hover:underline shrink-0"
                          title={`View ${item.name} on wakefit.co`}
                        >
                          <span>wakefit.co</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    </div>

                    {/* Inline Variant Options for clicked sofa (Appears right below the sofa on click) */}
                    {hasExpandedVariants && selectedSofa && selectedSofa.options && selectedSofa.options.length > 0 && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="pt-3 mt-2 border-t border-[#ebebeb] space-y-2.5 text-left animate-in fade-in duration-200"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#737373]">
                            {isBed ? 'Bed Variants & Colors' : 'Sofa Variants & Colors'}:
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[10px] font-mono font-bold ${theme.primaryText}`}>
                              {selectedSofa.price}
                            </span>
                            {(() => {
                              const disc = getDiscountInfo(selectedSofa.price, selectedSofa.selectedVariant?.mrp);
                              return disc ? (
                                <span className="text-[9px] font-bold text-emerald-800 bg-emerald-100/80 border border-emerald-200 px-1 py-0.2 rounded shrink-0">
                                  {disc.pct}% OFF
                                </span>
                              ) : null;
                            })()}
                          </div>
                        </div>

                        {getFilteredOptions(selectedSofa, selectedAttributes).map((option) => (
                          <div key={option.name} className="space-y-1">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="font-semibold text-[#4d4d4d]">
                                {option.name}:
                                {option.name === 'Fabric' && (
                                  <span className="font-normal text-[#8f8f8f] text-[9px] ml-1">
                                    ({option.values.length} avail)
                                  </span>
                                )}
                                {option.name === 'Color' && (
                                  <span className="font-normal text-[#8f8f8f] text-[9px] ml-1">
                                    ({option.values.length} avail)
                                  </span>
                                )}
                              </span>
                              <span className={`font-mono font-medium ${theme.primaryText}`}>
                                {selectedAttributes[option.name] || ''}
                              </span>
                            </div>

                            {option.type === 'color_swatch' ? (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {option.values.map((val) => {
                                  const curColor = selectedAttributes[option.name] || selectedAttributes['Color'] || selectedAttributes['color'] || '';
                                  const isOptionActive = curColor.toLowerCase() === val.code.toLowerCase();
                                  const hexColor = val.metadata?.hex || '#999999';
                                  const optPrice = getOptionPrice(option.name, val.code);
                                  return (
                                    <button
                                      key={val.code}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOptionChange(option.name, val.code);
                                      }}
                                      title={`${val.label} (${hexColor})${optPrice ? ` • ${optPrice}` : ''}`}
                                      style={{ backgroundColor: hexColor }}
                                      className={`w-6 h-6 rounded-full border-2 transition-all cursor-pointer shadow-2xs touch-manipulation active:scale-95 ${
                                        isOptionActive
                                          ? `border-[#171717] ring-2 ${theme.primaryRing} scale-110`
                                          : 'border-white hover:scale-105'
                                      }`}
                                    />
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 flex-wrap">
                                {option.values.map((val) => {
                                  const sizeKey = isBed ? 'Size' : 'Variant';
                                  const curVal = selectedAttributes[option.name] ||
                                    selectedAttributes[option.name.toLowerCase()] ||
                                    (option.name.toLowerCase() === 'variant' || option.name.toLowerCase() === 'size'
                                      ? (selectedAttributes['Variant'] || selectedAttributes['variant'] || selectedAttributes['Size'] || selectedAttributes['size'])
                                      : (selectedAttributes[sizeKey] || selectedAttributes[sizeKey.toLowerCase()])) ||
                                    '';
                                  const isOptionActive = curVal.toLowerCase() === val.code.toLowerCase();
                                  const optPrice = getOptionPrice(option.name, val.code);
                                  return (
                                    <button
                                      key={val.code}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOptionChange(option.name, val.code);
                                      }}
                                      title={optPrice ? `${val.label} • ${optPrice}` : val.label}
                                      className={`px-2 py-1 rounded-md text-[10px] font-medium border transition-all cursor-pointer touch-manipulation active:scale-95 flex items-center gap-1 ${
                                        isOptionActive
                                          ? `${theme.primaryBg} text-white ${theme.primaryBorder} font-semibold shadow-2xs`
                                          : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717]'
                                      }`}
                                    >
                                      <span>{val.label}</span>
                                      {optPrice && isOptionActive && (
                                        <span className="text-[9px] opacity-90 font-mono">({optPrice})</span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ))}

                        {/* Room Alignment */}
                        <div className="space-y-1 pt-1.5 border-t border-[#f0f0f0]">
                          <span className="text-[10px] font-semibold text-[#4d4d4d] block">Alignment:</span>
                          <div className="flex items-center gap-1">
                            {(['left', 'center', 'right'] as const).map((pos) => (
                              <button
                                key={pos}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setAlignment(pos);
                                }}
                                className={`flex-1 py-1 rounded-md text-[10px] font-medium border capitalize cursor-pointer transition-all ${
                                  alignment === pos
                                    ? `${theme.primaryBg} text-white ${theme.primaryBorder} font-semibold shadow-2xs`
                                    : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717]'
                                }`}
                              >
                                {pos}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Fallback inline menu when item has 0 complex variants */}
                    {isSelected && selectedSofa && (!selectedSofa.options || selectedSofa.options.length === 0) && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="pt-3 mt-2 border-t border-[#ebebeb] space-y-2 text-left animate-in fade-in duration-200"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#737373]">
                            {selectedSofa.name}:
                          </span>
                          <span className={`text-[10px] font-mono font-bold ${theme.primaryText}`}>
                            {selectedSofa.price}
                          </span>
                        </div>
                        {/* Room Alignment */}
                        <div className="space-y-1 pt-1.5 border-t border-[#f0f0f0]">
                          <span className="text-[10px] font-semibold text-[#4d4d4d] block">Alignment:</span>
                          <div className="flex items-center gap-1">
                            {(['left', 'center', 'right'] as const).map((pos) => (
                              <button
                                key={pos}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setAlignment(pos);
                                }}
                                className={`flex-1 py-1 rounded-md text-[10px] font-medium border capitalize cursor-pointer transition-all ${
                                  alignment === pos
                                    ? `${theme.primaryBg} text-white ${theme.primaryBorder} font-semibold shadow-2xs`
                                    : 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb] hover:border-[#171717]'
                                }`}
                              >
                                {pos}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* Progressive Pagination Controls & Infinite-Scroll Sentinel */}
      {visibleCount < filteredItems.length && (
        <div ref={loadMoreRef} className="pt-2 pb-1 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => Math.min(prev + 12, filteredItems.length))}
            className="px-5 py-2 rounded-full bg-white hover:bg-[#efecf8] text-[#433487] border border-[#e0d8f9] hover:border-[#433487] text-xs font-semibold shadow-2xs transition-all cursor-pointer"
          >
            Load More ({filteredItems.length - visibleCount} remaining)
          </button>
          <button
            type="button"
            onClick={() => setVisibleCount(filteredItems.length)}
            className="text-[11px] font-medium text-[#8f8f8f] hover:text-[#171717] underline cursor-pointer"
          >
            Show all {filteredItems.length}
          </button>
        </div>
      )}

      {/* LIVE FULLSCREEN CAMERA VIEWFINDER (PORTRAIT & LANDSCAPE ADAPTIVE) */}
      {isCameraActive && (
        <div className="fixed inset-0 z-[9999] w-screen h-[100dvh] bg-black text-white flex flex-col justify-between overflow-hidden select-none animate-in fade-in duration-200">
          {/* Main Fullscreen Video Viewport */}
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-black">
            {/* Natural Video Frame Container */}
            <div className="relative w-full h-full flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full ${
                  isPortrait ? 'object-cover' : 'object-contain'
                } transition-transform duration-200`}
                style={{
                  maxHeight: '100dvh',
                  maxWidth: '100vw'
                }}
              />

              {/* Shutter flash animation */}
              {isShutterFlashing && (
                <div className="absolute inset-0 bg-white z-40 animate-out fade-out duration-200 pointer-events-none" />
              )}

              {/* Natural Framing Guides & Rule of Thirds */}
              <div className="absolute inset-4 sm:inset-8 pointer-events-none flex flex-col justify-between border-2 border-dashed border-white/20 rounded-2xl z-20">
                {/* Horizontal rule of thirds */}
                <div className="absolute inset-x-0 top-1/3 border-b border-white/10" />
                <div className="absolute inset-x-0 bottom-1/3 border-b border-white/10" />
                {/* Vertical rule of thirds */}
                <div className="absolute inset-y-0 left-1/3 border-r border-white/10" />
                <div className="absolute inset-y-0 right-1/3 border-r border-white/10" />

                {/* Corner guide markers */}
                <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-amber-400 rounded-tl-lg" />
                <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-amber-400 rounded-tr-lg" />
                <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-amber-400 rounded-bl-lg" />
                <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-amber-400 rounded-br-lg" />

                {/* Top framing metadata */}
                <div className="flex items-center justify-between p-3 text-[11px] font-mono text-white/70">
                  <span className="bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/15">
                    {isPortrait ? '[ PORTRAIT SENSOR ]' : '[ 16:9 WIDESCREEN ]'}
                  </span>
                  <span className="bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/15">
                    [ REAR CAMERA ]
                  </span>
                </div>

                {/* Center Horizon Level Line */}
                <div className="absolute inset-x-4 sm:inset-x-8 top-1/2 -translate-y-1/2 flex items-center justify-between opacity-70">
                  <div className="h-0.5 w-12 sm:w-16 bg-amber-400/80 shadow-sm" />
                  <div className="text-[10px] font-mono tracking-widest text-amber-300 uppercase px-3 py-0.5 bg-black/70 rounded-full border border-amber-400/30">
                    ALIGN {isBed ? 'BED' : 'SOFA'} LEVEL
                  </div>
                  <div className="h-0.5 w-12 sm:w-16 bg-amber-400/80 shadow-sm" />
                </div>

                <div className="p-3 text-center">
                  <span className="text-[12px] text-white/90 font-medium bg-black/70 backdrop-blur-md py-1.5 px-4 rounded-full border border-white/20 shadow-lg">
                    Fit entire {isBed ? 'bed' : 'sofa'} horizontally inside frame
                  </span>
                </div>
              </div>
            </div>

            {/* Camera loading indicator */}
            {isCameraLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 z-40 text-white space-y-3">
                <div className="w-10 h-10 border-3 border-white/20 border-t-amber-400 rounded-full animate-spin" />
                <p className="text-sm font-medium font-mono text-white/90">Starting Camera...</p>
              </div>
            )}

            {/* Camera error message */}
            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 z-50 text-white p-6 text-center space-y-4">
                <AlertCircle className="w-10 h-10 text-rose-400" />
                <p className="text-base font-medium text-white max-w-md">{cameraError}</p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      mobileCameraInputRef.current?.click();
                    }}
                    className="btn-pill-primary text-xs"
                  >
                    Use Native Camera App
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

            {/* TOP BAR CONTROLS (Floating Glass Header) */}
            <div className="absolute top-4 inset-x-3 sm:inset-x-8 flex items-center justify-between z-30 pointer-events-auto gap-2">
              <div className="flex items-center gap-1.5 sm:gap-2 bg-black/70 backdrop-blur-md px-2.5 sm:px-3.5 py-1.5 rounded-full border border-white/15 text-white text-xs shadow-lg shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-semibold tracking-wide">
                  Live {isBed ? 'Bed' : 'Sofa'} Camera
                </span>
                <span className="text-white/40 hidden sm:inline">|</span>
                <span className="font-mono text-[11px] text-amber-300 hidden sm:inline">
                  {isPortrait ? 'Portrait' : 'Landscape'}
                </span>
              </div>

              {/* CENTER: CAMERA SHUTTER PLACED ABOVE FOR IMMEDIATE ACCESSIBILITY */}
              <button
                type="button"
                onClick={capturePhoto}
                disabled={isCameraLoading}
                aria-label="Capture Furniture Photo"
                className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-1.5 sm:py-2 rounded-full bg-white hover:bg-neutral-100 text-[#171717] shadow-2xl font-bold text-xs sm:text-sm transition-all duration-150 hover:scale-105 active:scale-95 cursor-pointer border-2 border-white/90 shrink-0"
              >
                <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#171717] flex items-center justify-center text-white shrink-0 shadow-inner">
                  <Camera className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </div>
                <span className="font-bold tracking-tight">Capture Photo</span>
              </button>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {/* Close camera */}
                <button
                  onClick={stopCamera}
                  type="button"
                  title="Close Camera (Esc)"
                  className="p-2 sm:p-2.5 rounded-full bg-black/60 hover:bg-rose-600 text-white backdrop-blur-md border border-white/20 transition-all active:scale-90 cursor-pointer shadow-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* BOTTOM SHUTTER & CONTROLS BAR (Floating Pro Bar) */}
            <div className="absolute bottom-6 inset-x-4 sm:inset-x-8 flex items-center justify-center gap-6 sm:gap-12 z-30 pointer-events-auto">
              <button
                type="button"
                onClick={stopCamera}
                className="text-white/80 hover:text-white text-xs font-medium px-4 py-2.5 rounded-full bg-black/70 backdrop-blur-md border border-white/15 cursor-pointer transition-colors shadow-lg"
              >
                Cancel
              </button>

              {/* Large Circular Shutter Trigger */}
              <button
                type="button"
                onClick={capturePhoto}
                disabled={isCameraLoading}
                aria-label="Capture Photo"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white border-4 border-amber-400/80 shadow-2xl flex items-center justify-center group hover:scale-105 active:scale-90 transition-all duration-150 cursor-pointer"
              >
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#171717] group-hover:bg-[#ea580c] flex items-center justify-center transition-colors">
                  <Camera className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
