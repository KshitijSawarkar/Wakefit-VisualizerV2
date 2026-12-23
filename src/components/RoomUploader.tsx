'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import {
  Upload,
  Check,
  RefreshCw,
  Camera,
  X,
  AlertCircle,
  Ruler,
  SlidersHorizontal,
  Sun,
  LayoutGrid,
  Plus,
  Image as ImageIcon,
  Maximize2,
  Grid3x3,
  Box,
  DoorOpen,
  Square
} from 'lucide-react';
import { ROOM_3D_PRESETS, Room3DConfig, PlacedFurniture3D } from '@/lib/room3d/types';
import {
  render3DRoomToDataUrl,
  recolorRoomPhotoWalls,
  render3DRoomDollhouseThumbnails
} from '@/lib/room3d/snapshotRenderer';

const EmptyRoom3DStudio = dynamic(
  () => import('@/components/EmptyRoom3DStudio').then((m) => m.EmptyRoom3DStudio),
  { ssr: false }
);
const InlineInteractiveEmptyRoom = dynamic(
  () =>
    import('@/components/InlineInteractiveEmptyRoom').then((m) => m.InlineInteractiveEmptyRoom),
  { ssr: false }
);
import {
  EMPTY_ROOM_SHOWROOMS,
  EmptyRoomShowroom,
  EmptyRoomDimensions,
  RoomLightingDirection,
  WallTrimStyle,
  DEFAULT_EMPTY_WALL_COLOR,
  DEFAULT_EMPTY_FLOOR_COLOR,
  ROOM_COLOR_PRESETS,
  generateEmptyRoomDataUrl,
  RoomColorPreset,
  FloorColorPreset
} from '@/utils/emptyRoomRenderer';
import { EmptyRoomBuilder } from '@/components/EmptyRoomBuilder';
import { WallColorPicker } from '@/components/WallColorPicker';
import { parseFurnitureDimensions } from '@/utils/dimensionEstimator';

type RoomSourceTab = '3d' | 'empty' | 'custom' | 'upload' | 'samples';

interface SampleRoom {
  id: string;
  name: string;
  category: 'living' | 'bedroom';
  url: string;
}

const SAMPLE_ROOMS: SampleRoom[] = [
  { id: 'sample-sofa-1', name: 'Sofa 1', category: 'living', url: '/rooms/Sofa1image.jpg' },
  { id: 'sample-sofa-2', name: 'Sofa 2', category: 'living', url: '/rooms/Sofa2Image.jpg' },
  { id: 'sample-sofa-3', name: 'Sofa 3', category: 'living', url: '/rooms/Sofa3Images.jpg' },
  { id: 'sample-sofa-4', name: 'Sofa 4', category: 'living', url: '/rooms/Sofa4Image.jpg' },
  { id: 'sample-sofa-5', name: 'Sofa 5', category: 'living', url: '/rooms/sofa5Image.jpg' },
  { id: 'sample-bed-1', name: 'Bed 1', category: 'bedroom', url: '/rooms/Bed1Image.jpg' },
  { id: 'sample-bed-2', name: 'Bed 2', category: 'bedroom', url: '/rooms/Bed2Image.jpg' },
  { id: 'sample-bed-3', name: 'Bed 3', category: 'bedroom', url: '/rooms/Bed3image.jpg' },
  { id: 'sample-bed-4', name: 'Bed 4', category: 'bedroom', url: '/rooms/Bed4Image.jpg' }
];

const DEFAULT_DIMENSIONS: EmptyRoomDimensions = { widthFt: 12, depthFt: 14, ceilingFt: 10 };

export const RoomUploader: React.FC = () => {
  const {
    mode,
    roomImage,
    setRoomImage,
    selectedSofa,
    alignment,
    setAlignment,
    dimensionEstimate,
    isEstimatingDimensions,
    updateWallWidthInches
  } = useVisualizerStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [sourceTab, setSourceTab] = useState<RoomSourceTab>('3d');
  const [is3DStudioOpen, setIs3DStudioOpen] = useState(false);
  const [selected3DRoomId, setSelected3DRoomId] = useState<string | undefined>(undefined);
  const [showAll3DRooms, setShowAll3DRooms] = useState(false);
  const [showFullWallPicker, setShowFullWallPicker] = useState(false);
  const last3DStateRef = useRef<{
    config: Room3DConfig;
    placedItems: PlacedFurniture3D[];
    originalDataUrl: string;
  } | null>(null);
  const [isRecoloring, setIsRecoloring] = useState(false);
  const [room3DThumbs, setRoom3DThumbs] = useState<Record<string, string>>({});

  // Render crisp real 3D Dollhouse thumbnails for every preset card once on mount
  useEffect(() => {
    if (sourceTab !== '3d') return;
    try {
      const thumbs = render3DRoomDollhouseThumbnails(ROOM_3D_PRESETS, 560, 350);
      setRoom3DThumbs(thumbs);
    } catch {
      // Gracefully fallback if WebGL unavailable
    }
  }, [sourceTab]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showDimensionAdjust, setShowDimensionAdjust] = useState(false);
  const [showPlacementGuides, setShowPlacementGuides] = useState(true);

  // Live Camera states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isShutterFlashing, setIsShutterFlashing] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  // Custom Empty Room Builder states
  const [customWallColor, setCustomWallColor] = useState<RoomColorPreset>(DEFAULT_EMPTY_WALL_COLOR);
  const [customFloorColor, setCustomFloorColor] = useState<FloorColorPreset>(DEFAULT_EMPTY_FLOOR_COLOR);
  const [customDims, setCustomDims] = useState<EmptyRoomDimensions>(DEFAULT_DIMENSIONS);
  const [customLighting, setCustomLighting] = useState<RoomLightingDirection>('left');
  const [customTrim, setCustomTrim] = useState<WallTrimStyle>(mode === 'bed' ? 'panel' : 'smooth');
  const [customPreviewThumb, setCustomPreviewThumb] = useState<string>('');

  const isBed = mode === 'bed';
  const parsedSelectedProduct = parseFurnitureDimensions(selectedSofa, isBed);
  const currentWallInches =
    dimensionEstimate?.estimatedWallWidthInches ||
    (roomImage?.emptyRoomDimensions?.widthFt ? roomImage.emptyRoomDimensions.widthFt * 12 : 144);
  // Floor zone reticle dynamically shrinks/grows relative to WALL width while PRODUCT inches stay strictly locked
  const lockedZoneWidthPct = Math.max(
    18,
    Math.min(72, Math.round((parsedSelectedProduct.widthInches / Math.max(72, currentWallInches)) * 70))
  );
  const roomTypeLabel = isBed ? 'bedroom' : 'living room';
  const relevantShowrooms = EMPTY_ROOM_SHOWROOMS.filter((s) =>
    isBed ? s.category === 'bedroom' : s.category === 'living'
  );
  const relevantSamples = SAMPLE_ROOMS.filter((s) =>
    isBed ? s.category === 'bedroom' : s.category === 'living'
  );

  // Detect screen orientation
  useEffect(() => {
    const checkViewport = () => {
      if (typeof window !== 'undefined') {
        const isPort =
          window.innerHeight > window.innerWidth ||
          window.matchMedia('(orientation: portrait)').matches;
        setIsPortrait(isPort);
      }
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    window.addEventListener('orientationchange', checkViewport);
    const media = window.matchMedia('(orientation: portrait)');
    if (media.addEventListener) media.addEventListener('change', checkViewport);
    return () => {
      window.removeEventListener('resize', checkViewport);
      window.removeEventListener('orientationchange', checkViewport);
      if (media.removeEventListener) media.removeEventListener('change', checkViewport);
    };
  }, []);

  // Generate live thumbnail for the Custom Empty Room Builder tab card
  useEffect(() => {
    const thumb = generateEmptyRoomDataUrl({
      colorHex: customWallColor.hex,
      floorColorHex: customFloorColor.hex,
      mode: isBed ? 'bed' : 'sofa',
      dimensions: customDims,
      lightingDirection: customLighting,
      wallTrim: customTrim,
      width: 600,
      height: 400
    });
    setCustomPreviewThumb(thumb);
  }, [customWallColor.hex, customFloorColor.hex, customDims, customLighting, customTrim, isBed]);

  // Stop camera helper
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

  useEffect(() => () => stopCamera(), [stopCamera]);

  useEffect(() => {
    if (!isCameraActive) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') stopCamera();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCameraActive, stopCamera]);

  const startCamera = async () => {
    stopCamera();
    setCameraError(null);
    setIsCameraLoading(true);
    setIsCameraActive(true);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported by your current browser.');
      }

      const isPort =
        typeof window !== 'undefined'
          ? window.innerHeight > window.innerWidth ||
            window.matchMedia('(orientation: portrait)').matches
          : isPortrait;

      let stream: MediaStream;
      try {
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
            video: { facingMode: { ideal: 'environment' } },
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
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
      const sanitizedDataUrl = canvas.toDataURL('image/jpeg', 0.9);
      stopCamera();

      const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setRoomImage({
        id: `live-camera-${Date.now()}`,
        name: `Live Room Photo (${timeString})`,
        dataUrl: sanitizedDataUrl,
        width: targetWidth,
        height: targetHeight,
        isSample: false,
        isDummyRoom: false,
        isEmptyRoom: false
      });
    }
  };

  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (JPEG, PNG, WebP).');
      return;
    }

    setIsProcessing(true);
    const reader = new FileReader();
    reader.onload = (e) => {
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
          const sanitizedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
          setRoomImage({
            id: `custom-room-${Date.now()}`,
            name: file.name.replace(/\.[^/.]+$/, '') || 'Custom Room',
            dataUrl: sanitizedDataUrl,
            width,
            height,
            isSample: false,
            isDummyRoom: false,
            isEmptyRoom: false
          });
        }
        setIsProcessing(false);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Select photorealistic IKEA Kreativ-style Empty Showroom
  const handleSelectEmptyShowroom = (showroom: EmptyRoomShowroom) => {
    stopCamera();
    setSourceTab('empty');

    const basePayload = {
      id: showroom.id,
      name: showroom.name,
      dataUrl: showroom.url,
      width: 1200,
      height: 800,
      isSample: true,
      isDummyRoom: false,
      isEmptyRoom: true,
      emptyRoomStyle: showroom.style,
      emptyRoomDimensions: showroom.dimensions,
      lightingDirection: showroom.lightingDirection,
      roomColor: { hex: showroom.wallHex, name: showroom.wallFinish },
      floorColor: { hex: showroom.floorHex, name: showroom.floorFinish }
    };

    setRoomImage(basePayload);

    // Pre-convert to base64 JPEG for reliable OpenAI image editing
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const naturalW = img.naturalWidth || 1200;
        const naturalH = img.naturalHeight || 800;
        const canvas = document.createElement('canvas');
        canvas.width = naturalW;
        canvas.height = naturalH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          setRoomImage({
            ...basePayload,
            dataUrl: canvas.toDataURL('image/jpeg', 0.92),
            width: naturalW,
            height: naturalH
          });
        }
      };
      img.src = showroom.url;
    } catch {
      // Keep direct URL set above
    }
  };

  // Select Furnished Sample Room (legacy Sofas/Beds photos)
  const handleSelectSample = (sample: SampleRoom) => {
    stopCamera();
    setSourceTab('samples');
    const basePayload = {
      id: sample.id,
      name: sample.name,
      dataUrl: sample.url,
      width: 1200,
      height: 800,
      isSample: true,
      isDummyRoom: false,
      isEmptyRoom: false
    };
    setRoomImage(basePayload);

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const naturalW = img.naturalWidth || 1200;
        const naturalH = img.naturalHeight || 800;
        const canvas = document.createElement('canvas');
        canvas.width = naturalW;
        canvas.height = naturalH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          setRoomImage({
            ...basePayload,
            dataUrl: canvas.toDataURL('image/jpeg', 0.92),
            width: naturalW,
            height: naturalH
          });
        }
      };
      img.src = sample.url;
    } catch {
      // Keep direct URL
    }
  };

  // Apply Custom Empty Room Builder configuration
  const applyCustomEmptyRoom = useCallback(
    (
      wallHex: string = customWallColor.hex,
      wallName: string = customWallColor.name,
      floorHex: string = customFloorColor.hex,
      floorName: string = customFloorColor.name,
      dims: EmptyRoomDimensions = customDims,
      lighting: RoomLightingDirection = customLighting,
      trim: WallTrimStyle = customTrim
    ) => {
      const highResUrl = generateEmptyRoomDataUrl({
        colorHex: wallHex,
        floorColorHex: floorHex,
        mode: isBed ? 'bed' : 'sofa',
        dimensions: dims,
        lightingDirection: lighting,
        wallTrim: trim,
        width: 1200,
        height: 800
      });

      setRoomImage({
        id: `empty-custom-room-${mode}`,
        name: `Custom Empty Room (${wallName})`,
        dataUrl: highResUrl,
        width: 1200,
        height: 800,
        isSample: false,
        isDummyRoom: true, // marks editable procedural shell
        isEmptyRoom: true,
        emptyRoomStyle: `Custom ${trim === 'panel' ? 'Fluted' : trim === 'moulding' ? 'Moulded' : 'Smooth'} Shell`,
        emptyRoomDimensions: dims,
        lightingDirection: lighting,
        roomColor: { hex: wallHex, name: wallName },
        floorColor: { hex: floorHex, name: floorName }
      });
    },
    [
      customWallColor,
      customFloorColor,
      customDims,
      customLighting,
      customTrim,
      isBed,
      mode,
      setRoomImage
    ]
  );

  const handleOpenCustomBuilder = (seed?: EmptyRoomShowroom) => {
    stopCamera();
    setSourceTab('custom');
    if (seed) {
      const nextWall: RoomColorPreset = {
        name: seed.wallFinish,
        hex: seed.wallHex,
        category: 'neutral',
        description: seed.description
      };
      const nextFloor: FloorColorPreset = {
        name: seed.floorFinish,
        hex: seed.floorHex,
        category: 'wood',
        description: seed.description
      };
      const nextTrim: WallTrimStyle = seed.id.includes('contemporary')
        ? 'moulding'
        : seed.id.includes('master')
          ? 'panel'
          : 'smooth';
      setCustomWallColor(nextWall);
      setCustomFloorColor(nextFloor);
      setCustomDims(seed.dimensions);
      setCustomLighting(seed.lightingDirection);
      setCustomTrim(nextTrim);
      applyCustomEmptyRoom(
        nextWall.hex,
        nextWall.name,
        nextFloor.hex,
        nextFloor.name,
        seed.dimensions,
        seed.lightingDirection,
        nextTrim
      );
      return;
    }
    applyCustomEmptyRoom();
  };

  // Re-render custom shell cleanly when toggling Sofa <-> Bed mode
  useEffect(() => {
    if (roomImage?.isDummyRoom && roomImage?.isEmptyRoom) {
      applyCustomEmptyRoom(
        roomImage.roomColor?.hex || customWallColor.hex,
        roomImage.roomColor?.name || customWallColor.name,
        roomImage.floorColor?.hex || customFloorColor.hex,
        roomImage.floorColor?.name || customFloorColor.name,
        roomImage.emptyRoomDimensions || customDims,
        roomImage.lightingDirection || customLighting,
        customTrim
      );
    }
  }, [mode]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processImageFile(e.target.files[0]);
    }
  };

  const isCustomShellActive = roomImage?.isDummyRoom === true;
  const activeShowroom = EMPTY_ROOM_SHOWROOMS.find((s) => s.id === roomImage?.id);
  const alignmentPosClass =
    alignment === 'left'
      ? 'left-[14%] -translate-x-0'
      : alignment === 'right'
        ? 'right-[14%] left-auto translate-x-0'
        : 'left-1/2 -translate-x-1/2';

  const sourceTabs: { id: RoomSourceTab; label: string; icon: React.ReactNode }[] = [
    { id: '3d', label: '3D Empty Room', icon: <Box className="w-3.5 h-3.5" /> },
    { id: 'empty', label: 'Empty Showrooms', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { id: 'samples', label: 'Furnished Samples', icon: <ImageIcon className="w-3.5 h-3.5" /> }
  ];

  const handleOpen3DRoom = (roomId?: string) => {
    stopCamera();
    setSelected3DRoomId(roomId);
    setIs3DStudioOpen(true);
  };

  const handleUse3DSnapshot = ({
    dataUrl,
    config,
    placedItems
  }: {
    dataUrl: string;
    config: Room3DConfig;
    placedItems: PlacedFurniture3D[];
  }) => {
    last3DStateRef.current = {
      config: {
        ...config,
        wallColors: { ...config.wallColors },
        openings: config.openings.map((o) => ({ ...o }))
      },
      placedItems: placedItems.map((it) => ({ ...it })),
      originalDataUrl: dataUrl
    };
    const matchedPreset = ROOM_COLOR_PRESETS.find(
      (p) => p.hex.toLowerCase() === config.wallColors.north.toLowerCase()
    );
    setRoomImage({
      id: `room3d-snapshot-${config.id}`,
      name:
        placedItems.length > 0
          ? `${config.name} (${placedItems.length} 3D item${placedItems.length > 1 ? 's' : ''})`
          : `${config.name} (3D)`,
      dataUrl,
      width: 1280,
      height: 800,
      isSample: false,
      isDummyRoom: false,
      isEmptyRoom: placedItems.length === 0,
      emptyRoomStyle: `3D Dollhouse Room (${config.floorMaterial})`,
      emptyRoomDimensions: {
        widthFt: config.widthFt,
        depthFt: config.depthFt,
        ceilingFt: config.heightFt
      },
      lightingDirection: 'left',
      roomColor: {
        hex: config.wallColors.north,
        name: matchedPreset ? matchedPreset.name : config.wallColors.north
      },
      floorColor: { hex: config.floorTint, name: config.floorMaterial }
    });
    setIs3DStudioOpen(false);
  };

  // Apply REAL true-to-swatch wall recoloring (Three.js re-render for 3D rooms,
  // selective wall-pixel luminance recolor for 2D empty showroom photos)
  const applyTrueWallColor = async (hex: string, name: string) => {
    if (!roomImage) return;
    setIsRecoloring(true);
    try {
      if (roomImage.id.startsWith('room3d-snapshot-') && last3DStateRef.current) {
        const nextConfig: Room3DConfig = {
          ...last3DStateRef.current.config,
          wallColors: { north: hex, east: hex, south: hex, west: hex }
        };
        const updatedUrl = render3DRoomToDataUrl(nextConfig, last3DStateRef.current.placedItems);
        if (updatedUrl) {
          last3DStateRef.current.config = nextConfig;
          setRoomImage({
            ...roomImage,
            dataUrl: updatedUrl,
            roomColor: { hex, name }
          });
          return;
        }
      }

      if (activeShowroom) {
        const recoloredUrl = await recolorRoomPhotoWalls(activeShowroom.url, hex);
        setRoomImage({
          ...roomImage,
          dataUrl: recoloredUrl,
          roomColor: { hex, name }
        });
        return;
      }

      setRoomImage({
        ...roomImage,
        roomColor: { hex, name }
      });
    } finally {
      setIsRecoloring(false);
    }
  };

  const applyTrueFloorColor = (hex: string, name: string) => {
    if (!roomImage) return;
    if (roomImage.id.startsWith('room3d-snapshot-') && last3DStateRef.current) {
      const nextConfig: Room3DConfig = {
        ...last3DStateRef.current.config,
        floorTint: hex
      };
      const updatedUrl = render3DRoomToDataUrl(nextConfig, last3DStateRef.current.placedItems);
      if (updatedUrl) {
        last3DStateRef.current.config = nextConfig;
        setRoomImage({
          ...roomImage,
          dataUrl: updatedUrl,
          floorColor: { hex, name }
        });
        return;
      }
    }
    setRoomImage({
      ...roomImage,
      floorColor: { hex, name }
    });
  };

  const visible3DRooms = showAll3DRooms
    ? ROOM_3D_PRESETS
    : ROOM_3D_PRESETS.filter((r) => (isBed ? r.category === 'bedroom' : r.category === 'living'));

  return (
    <div className="w-full space-y-4">
      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={mobileCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Camera Error Notice */}
      {cameraError && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex items-start justify-between gap-2.5 text-amber-900 text-xs">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{cameraError}</span>
          </div>
          <button
            onClick={() => setCameraError(null)}
            className="text-amber-700 hover:text-amber-900 font-medium cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* FULLSCREEN LIVE CAMERA MODAL VIEWFINDER */}
      {isCameraActive && (
        <div className="fixed inset-0 z-[9999] w-screen h-[100dvh] bg-black text-white flex flex-col justify-between overflow-hidden select-none animate-in fade-in duration-200">
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-black">
            <div className="relative w-full h-full flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full ${isPortrait ? 'object-cover' : 'object-contain'} transition-transform duration-200`}
                style={{ maxHeight: '100dvh', maxWidth: '100vw' }}
              />
              {isShutterFlashing && (
                <div className="absolute inset-0 bg-white z-40 animate-out fade-out duration-200 pointer-events-none" />
              )}

              <div className="absolute inset-4 sm:inset-8 pointer-events-none flex flex-col justify-between border-2 border-dashed border-white/20 rounded-2xl z-20">
                <div className="absolute inset-x-0 top-1/3 border-b border-white/10" />
                <div className="absolute inset-x-0 bottom-1/3 border-b border-white/10" />
                <div className="absolute inset-y-0 left-1/3 border-r border-white/10" />
                <div className="absolute inset-y-0 right-1/3 border-r border-white/10" />
                <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-amber-400 rounded-tl-lg" />
                <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-amber-400 rounded-tr-lg" />
                <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-amber-400 rounded-bl-lg" />
                <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-amber-400 rounded-br-lg" />

                <div className="flex items-center justify-between p-3 text-[11px] font-mono text-white/70">
                  <span className="bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/15">
                    {isPortrait ? '[ PORTRAIT SENSOR ]' : '[ 16:9 WIDESCREEN ]'}
                  </span>
                  <span className="bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/15">
                    [ REAR CAMERA ]
                  </span>
                </div>

                <div className="absolute inset-x-4 sm:inset-x-8 top-1/2 -translate-y-1/2 flex items-center justify-between opacity-70">
                  <div className="h-0.5 w-12 sm:w-16 bg-amber-400/80 shadow-sm" />
                  <div className="text-[10px] font-mono tracking-widest text-amber-300 uppercase px-3 py-0.5 bg-black/70 rounded-full border border-amber-400/30">
                    ALIGN ROOM FLOOR &amp; WALL
                  </div>
                  <div className="h-0.5 w-12 sm:w-16 bg-amber-400/80 shadow-sm" />
                </div>

                <div className="p-3 text-center">
                  <span className="text-[12px] text-white/90 font-medium bg-black/70 backdrop-blur-md py-1.5 px-4 rounded-full border border-white/20 shadow-lg">
                    Align floor line and main wall inside frame
                  </span>
                </div>
              </div>
            </div>

            {isCameraLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 z-40 text-white space-y-3">
                <div className="w-10 h-10 border-3 border-white/20 border-t-amber-400 rounded-full animate-spin" />
                <p className="text-sm font-medium font-mono text-white/90">Starting Camera...</p>
              </div>
            )}

            <div className="absolute top-4 inset-x-3 sm:inset-x-8 flex items-center justify-between z-30 pointer-events-auto gap-2">
              <div className="flex items-center gap-2 bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/15 text-white text-xs shadow-lg shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-semibold tracking-wide">
                  Live {isBed ? 'Bedroom' : 'Living Room'} Camera
                </span>
              </div>
              <button
                type="button"
                onClick={capturePhoto}
                disabled={isCameraLoading}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-neutral-100 text-[#171717] shadow-2xl font-bold text-xs sm:text-sm cursor-pointer border-2 border-white/90 shrink-0"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Capture Room</span>
              </button>
              <button
                onClick={stopCamera}
                type="button"
                title="Close Camera (Esc)"
                className="p-2.5 rounded-full bg-black/60 hover:bg-rose-600 text-white backdrop-blur-md border border-white/20 cursor-pointer shadow-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="absolute bottom-6 inset-x-4 sm:inset-x-8 flex items-center justify-center gap-8 z-30 pointer-events-auto">
              <button
                type="button"
                onClick={stopCamera}
                className="text-white/80 hover:text-white text-xs font-medium px-4 py-2.5 rounded-full bg-black/70 backdrop-blur-md border border-white/15 cursor-pointer shadow-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={capturePhoto}
                disabled={isCameraLoading}
                aria-label="Capture Room Photo"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white border-4 border-amber-400/80 shadow-2xl flex items-center justify-center hover:scale-105 active:scale-90 transition-all cursor-pointer"
              >
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#171717] flex items-center justify-center">
                  <Camera className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HERO ACTION STRIP — CAMERA FEATURE PROMINENTLY HIGHLIGHTED */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-2xl border p-3 sm:p-3.5 transition-all ${
          isDragging
            ? 'border-[#0070f3] bg-[#0070f3]/5 ring-2 ring-[#0070f3]/20'
            : 'border-[#ebebeb] bg-white shadow-xs'
        }`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-stretch">
          {/* Primary Highlighted Camera CTA */}
          <button
            type="button"
            onClick={() => startCamera()}
            className={`sm:col-span-7 group relative rounded-xl px-4 py-3 text-left flex items-center justify-between gap-3 transition-all cursor-pointer active:scale-[0.99] shadow-sm hover:shadow-md ${
              isBed
                ? 'bg-[#433487] hover:bg-[#35276d] text-white'
                : 'bg-[#171717] hover:bg-[#262626] text-white'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Camera className="w-5 h-5 text-white" />
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#171717] animate-pulse" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold tracking-tight truncate">
                    Take Live Room Photo
                  </span>
                  <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 font-mono text-[9px] uppercase">
                    Live
                  </span>
                </div>
                <span className="text-[11px] text-white/75 block truncate">
                  Open camera &amp; snap your {roomTypeLabel} — best true-to-scale fit
                </span>
              </div>
            </div>
            <span className="hidden xs:inline-flex shrink-0 px-3 py-1 rounded-full bg-white text-[#171717] text-[11px] font-semibold">
              Open →
            </span>
          </button>

          {/* Secondary Upload Photo CTA */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="sm:col-span-5 group rounded-xl px-4 py-3 text-left border border-dashed border-[#d4d4d4] hover:border-[#171717] bg-[#fafafa] hover:bg-white flex items-center gap-3 transition-all cursor-pointer active:scale-[0.99]"
          >
            <div className="w-10 h-10 rounded-xl bg-white border border-[#ebebeb] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              {isProcessing ? (
                <RefreshCw className="w-4 h-4 text-[#0070f3] animate-spin" />
              ) : (
                <Upload className="w-4 h-4 text-[#171717]" />
              )}
            </div>
            <div className="min-w-0">
              <span className="text-xs sm:text-sm font-semibold text-[#171717] block truncate">
                {isProcessing ? 'Optimizing...' : 'Upload Photo'}
              </span>
              <span className="text-[11px] text-[#8f8f8f] block truncate">
                Drag &amp; drop JPG, PNG, WebP
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* CLEAN 3-TAB VIRTUAL ROOM SWITCHER */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-[#8f8f8f]">
            Or try a virtual room:
          </span>
          <div
            role="tablist"
            aria-label="Room Setup Mode"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#f2f2f2] border border-[#ebebeb] rounded-[8px]"
          >
            {sourceTabs.map((tab) => {
              const active = sourceTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSourceTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-[#171717] border border-[#ebebeb] shadow-2xs'
                      : 'text-[#4d4d4d] border border-transparent hover:text-[#171717]'
                  }`}
                >
                  <span className={active ? 'text-[#171717]' : 'text-[#8f8f8f]'}>{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSourceTab('custom')}
          className={`text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
            sourceTab === 'custom'
              ? 'text-[#171717] underline underline-offset-4'
              : 'text-[#8f8f8f] hover:text-[#171717]'
          }`}
        >
          <SlidersHorizontal className="w-3 h-3" />
          <span>Custom Size &amp; Paint</span>
        </button>
      </div>

      {/* SELECTED ROOM HERO CANVAS */}
      {roomImage && (
        <div className="space-y-3">
          <div className="relative rounded-xl overflow-hidden border border-[#ebebeb] bg-[#f5f5f5] group">
            <div
              className={`relative w-full overflow-hidden bg-[#f4f4f2] ${
                roomImage.id.startsWith('room3d-snapshot-')
                  ? 'aspect-16/10 max-h-[420px]'
                  : 'h-[230px] sm:h-[290px]'
              }`}
            >
              <img
                src={roomImage.dataUrl}
                alt={roomImage.name}
                className={`w-full h-full transition-transform duration-500 ${
                  roomImage.id.startsWith('room3d-snapshot-')
                    ? 'object-contain bg-[#f4f4f2]'
                    : 'object-cover'
                }`}
              />

              {isRecoloring && (
                <div className="absolute inset-0 bg-white/40 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
                  <span className="px-3 py-1 rounded-full bg-[#171717]/85 text-white text-[11px] font-medium inline-flex items-center gap-1.5">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    Painting walls...
                  </span>
                </div>
              )}

              {/* Subtle IKEA Kreativ-style Spatial Guides Overlay (Toggleable) */}
              {showPlacementGuides && roomImage.isEmptyRoom && (
                <div className="absolute inset-0 pointer-events-none select-none">
                  {/* Back-wall width dimension ruler */}
                  <div className="absolute top-[60%] inset-x-[15%] flex items-center justify-between">
                    <div className="h-3 border-l border-white/80 drop-shadow" />
                    <div className="flex-1 border-t border-dashed border-white/75 mx-1 relative">
                      <span className="absolute left-1/2 -translate-x-1/2 -top-5 px-2 py-0.5 rounded bg-black/65 backdrop-blur-xs text-[10px] font-mono text-white whitespace-nowrap border border-white/15">
                        {dimensionEstimate?.estimatedWallWidthFormatted ||
                          `${roomImage.emptyRoomDimensions?.widthFt || 12} ft 0 in`}{' '}
                        wall
                      </span>
                    </div>
                    <div className="h-3 border-r border-white/80 drop-shadow" />
                  </div>

                  {/* Draggable / Clickable Floor Placement Zone Reticle synced to alignment */}
                  <div
                    style={{ width: `${lockedZoneWidthPct}%` }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      const parent = e.currentTarget.parentElement;
                      if (!parent) return;
                      const rect = parent.getBoundingClientRect();
                      const pickAlign = (clientX: number) => {
                        const rel = (clientX - rect.left) / rect.width;
                        setAlignment(rel < 0.36 ? 'left' : rel > 0.64 ? 'right' : 'center');
                      };
                      pickAlign(e.clientX);
                      const onMove = (me: PointerEvent) => pickAlign(me.clientX);
                      const onUp = () => {
                        window.removeEventListener('pointermove', onMove);
                        window.removeEventListener('pointerup', onUp);
                      };
                      window.addEventListener('pointermove', onMove);
                      window.addEventListener('pointerup', onUp);
                    }}
                    title="Drag left, center, or right to place furniture"
                    className={`pointer-events-auto cursor-grab active:cursor-grabbing absolute bottom-[10%] ${alignmentPosClass} h-[18%] border-2 border-dashed border-white/90 rounded-full bg-white/15 backdrop-blur-[1px] flex items-center justify-center transition-all duration-200 hover:bg-white/25`}
                  >
                    <span className="font-mono text-[9px] uppercase tracking-wider text-white bg-black/70 px-2.5 py-0.5 rounded-full border border-white/25 whitespace-nowrap">
                      ↔ {isBed ? 'Bed' : 'Sofa'} · {Math.round(parsedSelectedProduct.widthInches)}″ · {alignment || 'center'}
                    </span>
                  </div>
                </div>
              )}

              {/* Top-left Room Badge */}
              <div className="absolute top-3 left-3 bg-[#171717]/85 backdrop-blur-md text-white text-xs px-2.5 py-1.5 rounded-[6px] flex items-center gap-1.5 border border-white/10">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="font-medium truncate max-w-[160px] sm:max-w-[240px]">
                  {roomImage.name}
                </span>
                <span className="text-[10px] text-white/75 font-mono uppercase bg-white/10 px-1.5 py-0.5 rounded hidden sm:inline">
                  {roomImage.id.startsWith('room3d-snapshot-')
                    ? '3D Room'
                    : roomImage.isEmptyRoom
                      ? isCustomShellActive
                        ? 'Custom Empty Room'
                        : 'Empty Showroom'
                      : roomImage.isSample
                        ? 'Furnished Sample'
                        : 'Your Room'}
                </span>
              </div>

              {/* Top-right Controls */}
              <div className="absolute top-3 right-3 flex items-center gap-1.5">
                {roomImage.isEmptyRoom && (
                  <button
                    type="button"
                    onClick={() => setShowPlacementGuides((v) => !v)}
                    className={`text-[11px] font-medium px-2.5 py-1.5 rounded-[6px] flex items-center gap-1 border backdrop-blur-md transition-colors cursor-pointer ${
                      showPlacementGuides
                        ? 'bg-white text-[#171717] border-white'
                        : 'bg-[#171717]/75 text-white border-white/15 hover:bg-[#171717]'
                    }`}
                    title="Toggle floor placement & wall dimension guides"
                  >
                    <Grid3x3 className="w-3 h-3" />
                    <span className="hidden xs:inline">Guides</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setRoomImage(null)}
                  className="bg-[#171717]/75 hover:bg-[#171717] text-white text-[11px] font-medium px-2.5 py-1.5 rounded-[6px] flex items-center gap-1 border border-white/15 backdrop-blur-md transition-colors cursor-pointer"
                  title="Clear selected room"
                >
                  <X className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              </div>

              {/* Interactive Bottom Action Bar: Alignment Quick-Snap + Highlighted Camera CTA */}
              <div className="absolute bottom-2.5 inset-x-2.5 sm:bottom-3 sm:inset-x-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                <div className="pointer-events-auto inline-flex items-center gap-0.5 p-1 rounded-full bg-black/70 backdrop-blur-md border border-white/15">
                  {(['left', 'center', 'right'] as const).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => setAlignment(pos)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-medium capitalize transition-all cursor-pointer ${
                        (alignment || 'center') === pos
                          ? 'bg-white text-[#171717] shadow-xs'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>

                <div className="pointer-events-auto flex items-center gap-1.5">
                  {roomImage.id.startsWith('room3d-snapshot-') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleOpen3DRoom(roomImage.id.replace('room3d-snapshot-', ''))
                      }
                      className="btn-square-sm bg-white/95 backdrop-blur-md text-[#171717] border-white hover:bg-white text-xs font-medium py-1.5 px-2.5 min-h-[34px] shadow-sm"
                    >
                      <Box className="w-3.5 h-3.5" />
                      <span>Edit 3D</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startCamera()}
                    className={`rounded-full text-xs font-semibold py-1.5 px-3 min-h-[34px] inline-flex items-center gap-1.5 shadow-md transition-all cursor-pointer ${
                      isBed
                        ? 'bg-[#433487] hover:bg-[#35276d] text-white'
                        : 'bg-[#171717] hover:bg-[#2a2a2a] text-white'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <Camera className="w-3.5 h-3.5" />
                    <span>Retake Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-square-sm bg-white/95 backdrop-blur-md text-[#171717] hover:bg-white text-xs py-1.5 px-2.5 min-h-[34px] shadow-sm"
                    title="Upload another room photo"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Upload</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Empty Showroom Spec Strip (with Customize Shell CTA) */}
            {roomImage.isEmptyRoom && !isCustomShellActive && activeShowroom && (
              <div className="px-3.5 py-2.5 border-t border-[#ebebeb] bg-[#fafafa] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#4d4d4d]">
                  <span className="font-mono text-[#171717] font-medium">
                    {activeShowroom.dimensions.widthFt} × {activeShowroom.dimensions.depthFt} ft
                  </span>
                  <span className="text-[#d4d4d4]">|</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: roomImage.roomColor?.hex || activeShowroom.wallHex }}
                    />
                    <span>{roomImage.roomColor?.name || activeShowroom.wallFinish}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: activeShowroom.floorHex }}
                    />
                    <span>{activeShowroom.floorFinish}</span>
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 text-[#8f8f8f]">
                    <Sun className="w-3 h-3" />
                    <span>{activeShowroom.lightingLabel}</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenCustomBuilder(activeShowroom)}
                  className="btn-square-sm text-[11px] py-1 px-2.5 text-[#171717]"
                >
                  <SlidersHorizontal className="w-3 h-3 text-[#4d4d4d]" />
                  <span>Customize Colors &amp; Size</span>
                </button>
              </div>
            )}
          </div>

          {/* INSTANT WALL COLOR OPTIONS (for Empty Showroom photos & 3D Room snapshots) */}
          {!isCustomShellActive &&
            (roomImage.isEmptyRoom || roomImage.id.startsWith('room3d-snapshot-')) && (
              <div className="p-3.5 rounded-xl border border-[#ebebeb] bg-white space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                      style={{
                        backgroundColor:
                          roomImage.roomColor?.hex || activeShowroom?.wallHex || '#F3EFE6'
                      }}
                    />
                    <div>
                      <span className="text-xs font-semibold text-[#171717] block leading-tight">
                        Wall Color Options
                      </span>
                      <span className="text-[10px] text-[#8f8f8f]">
                        Active:{' '}
                        <strong className="text-[#171717] font-medium">
                          {roomImage.roomColor?.name || activeShowroom?.wallFinish || 'Default'}
                        </strong>{' '}
                        <span className="font-mono">
                          ({roomImage.roomColor?.hex || activeShowroom?.wallHex || '#F3EFE6'})
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowFullWallPicker((v) => !v)}
                      className="btn-square-sm text-[11px] py-1 px-2.5 text-[#171717]"
                    >
                      <SlidersHorizontal className="w-3 h-3 text-[#4d4d4d]" />
                      <span>{showFullWallPicker ? 'Compact' : 'More Colors & Wheel'}</span>
                    </button>
                    {activeShowroom &&
                      roomImage.roomColor?.hex?.toLowerCase() !==
                        activeShowroom.wallHex.toLowerCase() && (
                        <button
                          type="button"
                          onClick={() => {
                            applyTrueWallColor(activeShowroom.wallHex, activeShowroom.wallFinish);
                          }}
                          className="btn-square-sm text-[11px] py-1 px-2 text-[#8f8f8f] hover:text-[#171717]"
                        >
                          Reset
                        </button>
                      )}
                  </div>
                </div>

                {showFullWallPicker ? (
                  <WallColorPicker
                    currentColorHex={
                      roomImage.roomColor?.hex || activeShowroom?.wallHex || '#F3EFE6'
                    }
                    currentColorName={
                      roomImage.roomColor?.name || activeShowroom?.wallFinish || 'Warm Alabaster'
                    }
                    onColorChange={(hex, name) => {
                      applyTrueWallColor(hex, name);
                    }}
                    currentFloorColorHex={
                      roomImage.floorColor?.hex ||
                      activeShowroom?.floorHex ||
                      DEFAULT_EMPTY_FLOOR_COLOR.hex
                    }
                    currentFloorColorName={
                      roomImage.floorColor?.name ||
                      activeShowroom?.floorFinish ||
                      DEFAULT_EMPTY_FLOOR_COLOR.name
                    }
                    onFloorColorChange={(hex, name) => {
                      applyTrueFloorColor(hex, name);
                    }}
                  />
                ) : (
                  <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                    {ROOM_COLOR_PRESETS.map((preset) => {
                      const activeHex = (
                        roomImage.roomColor?.hex ||
                        activeShowroom?.wallHex ||
                        ''
                      ).toLowerCase();
                      const isSelected = activeHex === preset.hex.toLowerCase();
                      const isLight = [
                        '#FAFAFA',
                        '#F3EFE6',
                        '#EAE4DA',
                        '#D6CEBE',
                        '#D2ACA3'
                      ].includes(preset.hex);
                      return (
                        <button
                          key={preset.hex}
                          type="button"
                          title={`${preset.name} (${preset.hex})`}
                          aria-label={`Set wall color to ${preset.name}`}
                          onClick={() => {
                            applyTrueWallColor(preset.hex, preset.name);
                          }}
                          className={`group relative h-7 sm:h-8 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#171717] ring-1 ring-[#171717] scale-105'
                              : 'border-black/15 hover:border-[#171717]'
                          }`}
                          style={{ backgroundColor: preset.hex }}
                        >
                          {isSelected && (
                            <Check
                              className={`w-3.5 h-3.5 ${
                                isLight ? 'text-[#171717]' : 'text-white'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

          {/* FULL LIVE EMPTY ROOM BUILDER (when Custom Empty Room shell is active) */}
          {isCustomShellActive && (
            <EmptyRoomBuilder
              dimensions={roomImage.emptyRoomDimensions || customDims}
              onDimensionsChange={(dims) => {
                setCustomDims(dims);
                applyCustomEmptyRoom(
                  roomImage.roomColor?.hex || customWallColor.hex,
                  roomImage.roomColor?.name || customWallColor.name,
                  roomImage.floorColor?.hex || customFloorColor.hex,
                  roomImage.floorColor?.name || customFloorColor.name,
                  dims,
                  roomImage.lightingDirection || customLighting,
                  customTrim
                );
              }}
              lightingDirection={roomImage.lightingDirection || customLighting}
              onLightingChange={(dir) => {
                setCustomLighting(dir);
                applyCustomEmptyRoom(
                  roomImage.roomColor?.hex || customWallColor.hex,
                  roomImage.roomColor?.name || customWallColor.name,
                  roomImage.floorColor?.hex || customFloorColor.hex,
                  roomImage.floorColor?.name || customFloorColor.name,
                  roomImage.emptyRoomDimensions || customDims,
                  dir,
                  customTrim
                );
              }}
              wallTrim={customTrim}
              onWallTrimChange={(trim) => {
                setCustomTrim(trim);
                applyCustomEmptyRoom(
                  roomImage.roomColor?.hex || customWallColor.hex,
                  roomImage.roomColor?.name || customWallColor.name,
                  roomImage.floorColor?.hex || customFloorColor.hex,
                  roomImage.floorColor?.name || customFloorColor.name,
                  roomImage.emptyRoomDimensions || customDims,
                  roomImage.lightingDirection || customLighting,
                  trim
                );
              }}
              wallColorHex={roomImage.roomColor?.hex || customWallColor.hex}
              wallColorName={roomImage.roomColor?.name || customWallColor.name}
              onWallColorChange={(hex, name) => {
                setCustomWallColor({
                  name,
                  hex,
                  category: 'neutral',
                  description: 'Custom wall paint'
                });
                applyCustomEmptyRoom(
                  hex,
                  name,
                  roomImage.floorColor?.hex || customFloorColor.hex,
                  roomImage.floorColor?.name || customFloorColor.name,
                  roomImage.emptyRoomDimensions || customDims,
                  roomImage.lightingDirection || customLighting,
                  customTrim
                );
              }}
              floorColorHex={roomImage.floorColor?.hex || customFloorColor.hex}
              floorColorName={roomImage.floorColor?.name || customFloorColor.name}
              onFloorColorChange={(hex, name) => {
                setCustomFloorColor({
                  name,
                  hex,
                  category: 'wood',
                  description: 'Custom floor finish'
                });
                applyCustomEmptyRoom(
                  roomImage.roomColor?.hex || customWallColor.hex,
                  roomImage.roomColor?.name || customWallColor.name,
                  hex,
                  name,
                  roomImage.emptyRoomDimensions || customDims,
                  roomImage.lightingDirection || customLighting,
                  customTrim
                );
              }}
            />
          )}

          {/* SPATIAL WALL DIMENSION CALIBRATION BAR */}
          {dimensionEstimate && !isCustomShellActive && (
            <div className="p-3.5 rounded-xl border border-[#ebebeb] bg-[#fafafa] space-y-2.5 animate-in fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-[6px] bg-white border border-[#ebebeb] flex items-center justify-center text-[#171717] shrink-0">
                    <Ruler className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-[#171717]">
                        {roomImage.isEmptyRoom ? 'Room Wall Width:' : 'Estimated Wall Width:'}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#0070f3] bg-[#d3e5ff]/40 px-2 py-0.5 rounded-[4px] border border-[#d3e5ff]">
                        {dimensionEstimate.estimatedWallWidthFormatted} (
                        {Math.round(dimensionEstimate.estimatedWallWidthInches)}″)
                      </span>
                      {selectedSofa && (
                        <span className="font-mono text-[10px] font-medium text-[#171717] bg-white px-2 py-0.5 rounded-[4px] border border-[#ebebeb]">
                          {isBed ? 'Bed' : 'Sofa'} locked: {Math.round(parsedSelectedProduct.widthInches)}″
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[#8f8f8f] mt-0.5 flex items-center gap-1">
                      <span>
                        {roomImage.isEmptyRoom
                          ? 'Empty showroom architectural wall scale for true-to-size staging'
                          : `Calibrated from photo using existing ${isBed ? 'bed height (23.0″)' : 'sofa height (17.5″)'} reference`}
                      </span>
                      {isEstimatingDimensions && (
                        <span className="inline-flex items-center gap-1 text-[#0070f3] ml-1">
                          <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                          <span>Refining...</span>
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowDimensionAdjust(!showDimensionAdjust)}
                  className="btn-square-sm text-[11px] py-1 px-2.5 text-[#4d4d4d] hover:text-[#171717]"
                >
                  <SlidersHorizontal className="w-3 h-3 text-[#8f8f8f]" />
                  <span>{showDimensionAdjust ? 'Done' : 'Adjust Wall'}</span>
                </button>
              </div>

              {showDimensionAdjust && (
                <div className="p-3 bg-white rounded-lg border border-[#ebebeb] space-y-2 mt-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8f8f8f]">Wall Width:</span>
                    <span className="font-mono font-semibold text-[#171717]">
                      {dimensionEstimate.estimatedWallWidthFormatted} (
                      {Math.round(dimensionEstimate.estimatedWallWidthInches)}″)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={72}
                    max={264}
                    step={2}
                    value={dimensionEstimate.estimatedWallWidthInches}
                    onChange={(e) => updateWallWidthInches(parseFloat(e.target.value))}
                    aria-label="Adjust Wall Width in Inches"
                    className="w-full accent-[#171717] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-[#8f8f8f]">
                    <span>6 ft (72″)</span>
                    <span>Standard 12 ft (144″)</span>
                    <span>22 ft (264″)</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* FULLSCREEN INTERACTIVE 3D EMPTY ROOM DESIGNER (IKEA Kreativ Style) */}
      {is3DStudioOpen && (
        <EmptyRoom3DStudio
          initialRoomId={selected3DRoomId}
          mode={isBed ? 'bed' : 'sofa'}
          fullscreen
          onClose={() => setIs3DStudioOpen(false)}
          onUseSnapshot={handleUse3DSnapshot}
        />
      )}

      {/* TAB PANELS */}
      {sourceTab === '3d' && (
        <div className="space-y-2.5">
          {/* LIVE INLINE INTERACTIVE 3D EMPTY ROOM */}
          <InlineInteractiveEmptyRoom
            key={isBed ? 'inline-bed' : 'inline-sofa'}
            mode={isBed ? 'bed' : 'sofa'}
            onOpenFullscreen={(roomId) => handleOpen3DRoom(roomId)}
            onCaptureToVisualizer={handleUse3DSnapshot}
          />
        </div>
      )}

      {sourceTab === 'empty' && (
        <div className="space-y-2.5">
          <div
            role="radiogroup"
            aria-label={`Empty ${roomTypeLabel} showrooms`}
            className="grid grid-cols-2 lg:grid-cols-4 gap-2.5"
          >
            {relevantShowrooms.map((showroom) => {
              const isSelected = roomImage?.id === showroom.id;
              return (
                <button
                  key={showroom.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectEmptyShowroom(showroom)}
                  className={`group text-left rounded-xl overflow-hidden border transition-all cursor-pointer bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] ${
                    isSelected
                      ? 'border-[#171717] ring-1 ring-[#171717] shadow-xs'
                      : 'border-[#ebebeb] hover:border-[#b5b5b5]'
                  }`}
                >
                  <div className="aspect-16/10 relative overflow-hidden bg-neutral-100 border-b border-[#ebebeb]">
                    <img
                      src={showroom.url}
                      alt={`${showroom.name} empty ${roomTypeLabel}`}
                      className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
                    />

                    {/* Subtle top-left architectural tag */}
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-[4px] bg-white/90 backdrop-blur-xs text-[#171717] font-mono text-[9px] uppercase tracking-wider border border-black/5">
                      {showroom.badge}
                    </span>

                    {isSelected && (
                      <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#171717] text-white flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3" />
                      </span>
                    )}

                    <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-[4px] bg-black/65 backdrop-blur-xs text-white font-mono text-[9px]">
                      {showroom.dimensions.widthFt}×{showroom.dimensions.depthFt} ft
                    </span>
                  </div>

                  <div className="p-3 space-y-2">
                    <div>
                      <p className="text-xs font-semibold text-[#171717] truncate">
                        {showroom.name}
                      </p>
                      <p className="text-[11px] text-[#8f8f8f] truncate">{showroom.style}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#f2f2f2]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: showroom.wallHex }}
                          title={`Wall: ${showroom.wallFinish}`}
                        />
                        <span
                          className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: showroom.floorHex }}
                          title={`Floor: ${showroom.floorFinish}`}
                        />
                        <span className="text-[10px] text-[#8f8f8f] truncate">
                          {showroom.floorFinish}
                        </span>
                      </div>
                      <span className="text-[10px] font-medium text-[#171717] shrink-0">
                        {isSelected ? 'Selected' : 'Select →'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {sourceTab === 'custom' && !isCustomShellActive && (
        <div className="rounded-xl border border-[#ebebeb] bg-white p-3.5 flex flex-col sm:flex-row items-center gap-4">
          <div className="w-full sm:w-56 shrink-0 aspect-16/10 rounded-lg overflow-hidden border border-[#ebebeb] bg-[#fafafa] relative">
            {customPreviewThumb && (
              <img
                src={customPreviewThumb}
                alt="Custom empty room shell preview"
                className="w-full h-full object-cover"
              />
            )}
            <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-[4px] bg-black/65 text-white font-mono text-[9px]">
              {customDims.widthFt}×{customDims.depthFt}×{customDims.ceilingFt} ft
            </span>
          </div>

          <div className="flex-1 space-y-2 text-left">
            <h3 className="text-sm font-semibold text-[#171717]">
              Custom {roomTypeLabel} size, trim &amp; paint
            </h3>
            <p className="text-xs text-[#8f8f8f]">
              Adjust width, ceiling height, wall finish, floor material, and daylight direction.
            </p>
            <button
              type="button"
              onClick={() => handleOpenCustomBuilder()}
              className="btn-pill-primary text-xs px-4 py-2"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Customize Room</span>
            </button>
          </div>
        </div>
      )}

      {sourceTab === 'samples' && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <span className="font-mono-eyebrow text-[#8f8f8f] text-[10px]">
              Existing Furnished {isBed ? 'Bedrooms' : 'Living Rooms'}
            </span>
            <span className="text-[11px] text-[#8f8f8f]">Replace existing furniture</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {relevantSamples.map((sample) => {
              const isSelected = roomImage?.id === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSelectSample(sample)}
                  className={`group text-left rounded-lg overflow-hidden border p-1 transition-all cursor-pointer bg-white ${
                    isSelected
                      ? 'border-[#171717] ring-1 ring-[#171717]'
                      : 'border-[#ebebeb] hover:border-[#b5b5b5]'
                  }`}
                >
                  <div className="aspect-16/10 rounded overflow-hidden relative mb-1.5 bg-neutral-100">
                    <img
                      src={sample.url}
                      alt={sample.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {isSelected && (
                      <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#171717] text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] font-medium text-[#171717] truncate px-1">
                    {sample.name}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
