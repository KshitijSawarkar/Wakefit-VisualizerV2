'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import {
  Upload,
  Check,
  RefreshCw,
  Sparkles,
  Camera,
  X,
  AlertCircle,
  Palette,
  Ruler,
  SlidersHorizontal
} from 'lucide-react';
import {
  generateDummyRoomDataUrl,
  DEFAULT_DUMMY_COLOR,
  RoomColorPreset,
  DEFAULT_DUMMY_FLOOR_COLOR,
  FloorColorPreset
} from '@/utils/dummyRoomRenderer';
import { WallColorPicker } from '@/components/WallColorPicker';

interface SampleRoom {
  id: string;
  name: string;
  category: 'living' | 'bedroom';
  url: string;
}

const SAMPLE_ROOMS: SampleRoom[] = [
  // Curated Living rooms for Sofa Visualizer from References (SofaNumImage)
  {
    id: 'sample-sofa-1',
    name: 'Sofa 1',
    category: 'living',
    url: '/rooms/Sofa1image.jpg'
  },
  {
    id: 'sample-sofa-2',
    name: 'Sofa 2',
    category: 'living',
    url: '/rooms/Sofa2Image.jpg'
  },
  {
    id: 'sample-sofa-3',
    name: 'Sofa 3',
    category: 'living',
    url: '/rooms/Sofa3Images.jpg'
  },
  {
    id: 'sample-sofa-4',
    name: 'Sofa 4',
    category: 'living',
    url: '/rooms/Sofa4Image.jpg'
  },
  {
    id: 'sample-sofa-5',
    name: 'Sofa 5',
    category: 'living',
    url: '/rooms/sofa5Image.jpg'
  },
  // Curated Bedrooms for Bed Visualizer from References (BedNumImage)
  {
    id: 'sample-bed-1',
    name: 'Bed 1',
    category: 'bedroom',
    url: '/rooms/Bed1Image.jpg'
  },
  {
    id: 'sample-bed-2',
    name: 'Bed 2',
    category: 'bedroom',
    url: '/rooms/Bed2Image.jpg'
  },
  {
    id: 'sample-bed-3',
    name: 'Bed 3',
    category: 'bedroom',
    url: '/rooms/Bed3image.jpg'
  },
  {
    id: 'sample-bed-4',
    name: 'Bed 4',
    category: 'bedroom',
    url: '/rooms/Bed4Image.jpg'
  }
];

export const RoomUploader: React.FC = () => {
  const {
    mode,
    roomImage,
    setRoomImage,
    dimensionEstimate,
    isEstimatingDimensions,
    updateWallWidthInches
  } = useVisualizerStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showDimensionAdjust, setShowDimensionAdjust] = useState(false);

  // Live Camera states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isShutterFlashing, setIsShutterFlashing] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  // Detect screen orientation
  useEffect(() => {
    const checkViewport = () => {
      if (typeof window !== 'undefined') {
        const isPort = window.innerHeight > window.innerWidth || window.matchMedia('(orientation: portrait)').matches;
        setIsPortrait(isPort);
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

  // Dummy Room states (Wall Paint & Floor Finish)
  const [dummyColor, setDummyColor] = useState<RoomColorPreset>(DEFAULT_DUMMY_COLOR);
  const [dummyFloorColor, setDummyFloorColor] = useState<FloorColorPreset>(DEFAULT_DUMMY_FLOOR_COLOR);
  const [dummyRoomThumbnail, setDummyRoomThumbnail] = useState<string>('');

  const isBed = mode === 'bed';
  const roomTypeLabel = isBed ? 'bedroom' : 'living room';
  const relevantSamples = SAMPLE_ROOMS.filter(s => isBed ? s.category === 'bedroom' : s.category === 'living');

  // Generate thumbnail preview for dummy room with both wall & floor colors
  useEffect(() => {
    const thumb = generateDummyRoomDataUrl({
      colorHex: dummyColor.hex,
      floorColorHex: dummyFloorColor.hex,
      mode: isBed ? 'bed' : 'sofa',
      width: 480,
      height: 320
    });
    setDummyRoomThumbnail(thumb);
  }, [dummyColor.hex, dummyFloorColor.hex, isBed]);

  // Synchronize dummyColor & dummyFloorColor if roomImage has custom roomColor / floorColor
  useEffect(() => {
    if (roomImage?.isDummyRoom) {
      if (roomImage.roomColor) {
        setDummyColor({
          name: roomImage.roomColor.name,
          hex: roomImage.roomColor.hex,
          category: 'neutral',
          description: 'Selected Wall Color'
        });
      }
      if (roomImage.floorColor) {
        setDummyFloorColor({
          name: roomImage.floorColor.name,
          hex: roomImage.floorColor.hex,
          category: 'wood',
          description: 'Selected Floor Color'
        });
      }
    }
  }, [roomImage?.id]);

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

  // Capture instant photo from live video stream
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
      const sanitizedDataUrl = canvas.toDataURL('image/jpeg', 0.90);

      stopCamera();

      const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setRoomImage({
        id: `live-camera-${Date.now()}`,
        name: `Live Room Photo (${timeString})`,
        dataUrl: sanitizedDataUrl,
        width: targetWidth,
        height: targetHeight,
        isSample: false,
        isDummyRoom: false
      });
    }
  };

  // File upload processor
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
            isDummyRoom: false
          });
        }
        setIsProcessing(false);
      };
      img.src = e.target?.result as string;
    };

    reader.readAsDataURL(file);
  };

  // Handle Curated Sample Selection
  const handleSelectSample = (sample: SampleRoom) => {
    stopCamera();
    // 1. Immediately set the room for instant UI responsiveness
    setRoomImage({
      id: sample.id,
      name: sample.name,
      dataUrl: sample.url,
      width: 1200,
      height: 800,
      isSample: true,
      isDummyRoom: false
    });

    // 2. Load into canvas to convert to self-contained Base64 JPEG dataUrl and get actual natural dimensions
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
          const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
          setRoomImage({
            id: sample.id,
            name: sample.name,
            dataUrl: dataUrl,
            width: naturalW,
            height: naturalH,
            isSample: true,
            isDummyRoom: false
          });
        }
      };
      img.src = sample.url;
    } catch {
      // Direct sample.url already set above
    }
  };

  // Apply Dummy Room with specific Wall & Floor Colors
  const applyDummyRoomColors = (
    wallHex: string = roomImage?.roomColor?.hex || dummyColor.hex,
    wallName: string = roomImage?.roomColor?.name || dummyColor.name,
    floorHex: string = roomImage?.floorColor?.hex || dummyFloorColor.hex,
    floorName: string = roomImage?.floorColor?.name || dummyFloorColor.name
  ) => {
    setDummyColor({
      name: wallName,
      hex: wallHex,
      category: 'neutral',
      description: 'Custom Wall Color'
    });

    setDummyFloorColor({
      name: floorName,
      hex: floorHex,
      category: 'wood',
      description: 'Custom Floor Color'
    });

    const highResUrl = generateDummyRoomDataUrl({
      colorHex: wallHex,
      floorColorHex: floorHex,
      mode: isBed ? 'bed' : 'sofa',
      width: 1200,
      height: 800
    });

    setRoomImage({
      id: `dummy-studio-room-${mode}`,
      name: `Studio Room (${wallName})`,
      dataUrl: highResUrl,
      width: 1200,
      height: 800,
      isSample: false,
      isDummyRoom: true,
      roomColor: {
        hex: wallHex,
        name: wallName
      },
      floorColor: {
        hex: floorHex,
        name: floorName
      }
    });
  };

  const handleWallColorChange = (colorHex: string, colorName: string) => {
    applyDummyRoomColors(
      colorHex,
      colorName,
      roomImage?.floorColor?.hex || dummyFloorColor.hex,
      roomImage?.floorColor?.name || dummyFloorColor.name
    );
  };

  const handleFloorColorChange = (floorHex: string, floorName: string) => {
    applyDummyRoomColors(
      roomImage?.roomColor?.hex || dummyColor.hex,
      roomImage?.roomColor?.name || dummyColor.name,
      floorHex,
      floorName
    );
  };

  // Select Dummy Room Handler
  const handleSelectDummyRoom = () => {
    stopCamera();
    applyDummyRoomColors(
      dummyColor.hex,
      dummyColor.name,
      dummyFloorColor.hex,
      dummyFloorColor.name
    );
  };

  // Re-generate Dummy Room if visualizer mode changes (sofa <-> bed)
  useEffect(() => {
    if (roomImage?.isDummyRoom) {
      applyDummyRoomColors(
        roomImage.roomColor?.hex || dummyColor.hex,
        roomImage.roomColor?.name || dummyColor.name,
        roomImage.floorColor?.hex || dummyFloorColor.hex,
        roomImage.floorColor?.name || dummyFloorColor.name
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

  const isDummyActive = roomImage?.isDummyRoom === true;

  return (
    <div className="w-full space-y-5">
      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />
      {/* Native Mobile Camera Fallback */}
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
                    ALIGN ROOM FLOOR & WALL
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
                  Live {isBed ? 'Bedroom' : 'Living Room'} Camera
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
                aria-label="Capture Room Photo"
                className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-1.5 sm:py-2 rounded-full bg-white hover:bg-neutral-100 text-[#171717] shadow-2xl font-bold text-xs sm:text-sm transition-all duration-150 hover:scale-105 active:scale-95 cursor-pointer border-2 border-white/90 shrink-0"
              >
                <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#171717] flex items-center justify-center text-white shrink-0 shadow-inner">
                  <Camera className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </div>
                <span className="font-bold tracking-tight">Capture Room</span>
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
                aria-label="Capture Room Photo"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white border-4 border-amber-400/80 shadow-2xl flex items-center justify-center group hover:scale-105 active:scale-90 transition-all duration-150 cursor-pointer"
              >
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#171717] group-hover:bg-[#0070f3] flex items-center justify-center transition-colors">
                  <Camera className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: ROOM PHOTO ALREADY LOADED OR MODE 3: EMPTY STATE */}
      {roomImage ? (
        /* MODE 2: ROOM PHOTO ALREADY LOADED (Matches empty dropzone height so layout never shifts) */
            <div className="space-y-3">
              <div className="relative rounded-xl overflow-hidden border border-[#ebebeb] bg-[#ffffff] group shadow-xs">
                <div className="relative h-[220px] sm:h-[260px] w-full overflow-hidden bg-neutral-900">
                  <img
                    src={roomImage.dataUrl}
                    alt={roomImage.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-102"
                  />

                  <div className="absolute top-3 left-3 bg-black/75 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-[6px] flex items-center gap-1.5 border border-white/10 shadow-sm">
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="font-medium">{roomImage.name}</span>
                    {roomImage.isDummyRoom ? (
                      <span className="text-[10px] text-amber-300 ml-1 font-mono uppercase bg-amber-950/40 border border-amber-500/20 px-1.5 py-0.5 rounded flex items-center gap-1">
                        <Palette className="w-2.5 h-2.5" />
                        Custom Color Room
                      </span>
                    ) : roomImage.isSample ? (
                      <span className="text-[10px] text-white/70 ml-1 font-mono uppercase bg-white/10 px-1.5 py-0.5 rounded">
                        Curated Room
                      </span>
                    ) : (
                      <span className="text-[10px] text-emerald-400 ml-1 font-mono uppercase bg-emerald-950/40 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                        Your Room
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setRoomImage(null)}
                    className="absolute top-3 right-3 bg-black/70 hover:bg-black text-white text-[11px] font-medium px-2.5 py-1.5 rounded-[6px] flex items-center gap-1 border border-white/15 backdrop-blur-md transition-colors cursor-pointer"
                    title="Clear selected room"
                  >
                    <X className="w-3 h-3" />
                    <span>Clear</span>
                  </button>

                  <div className="absolute bottom-2.5 right-2.5 sm:bottom-3 sm:right-3 flex items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => startCamera()}
                      className="btn-square-sm bg-white/95 backdrop-blur-md text-[#171717] hover:bg-white text-xs shadow-sm font-medium py-1.5 px-2.5 min-h-[36px]"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#0070f3]" />
                      <span className="hidden xs:inline">Take Live Photo</span>
                      <span className="xs:hidden">Live Photo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="btn-square-sm bg-white/95 backdrop-blur-md text-[#171717] hover:bg-white text-xs shadow-sm py-1.5 px-2.5 min-h-[36px]"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span className="hidden xs:inline">Upload Photo</span>
                      <span className="xs:hidden">Upload</span>
                    </button>
                  </div>
                </div>
              </div>

                {/* DUMMY ROOM WALL & FLOOR COLOR PICKER PANEL */}
                {roomImage.isDummyRoom && (
                  <WallColorPicker
                    currentColorHex={roomImage.roomColor?.hex || dummyColor.hex}
                    currentColorName={roomImage.roomColor?.name || dummyColor.name}
                    onColorChange={handleWallColorChange}
                    currentFloorColorHex={roomImage.floorColor?.hex || dummyFloorColor.hex}
                    currentFloorColorName={roomImage.floorColor?.name || dummyFloorColor.name}
                    onFloorColorChange={handleFloorColorChange}
                  />
                )}

                {/* SPATIAL WALL DIMENSION ESTIMATOR CARD */}
                {dimensionEstimate && (
                  <div className="p-3.5 sm:p-4 rounded-xl border border-[#ebebeb] bg-[#fafafa] space-y-2.5 animate-in fade-in">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
                          <Ruler className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-[#171717]">
                              Estimated Wall Width:
                            </span>
                            <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              {dimensionEstimate.estimatedWallWidthFormatted} ({Math.round(dimensionEstimate.estimatedWallWidthInches)}″)
                            </span>
                          </div>
                          <p className="text-[10px] text-[#8f8f8f] mt-0.5 flex items-center gap-1">
                            <span>Calibrated from photo using existing {isBed ? 'bed height (23.0″)' : 'sofa height (17.5″)'} reference</span>
                            {isEstimatingDimensions && (
                              <span className="inline-flex items-center gap-1 text-blue-600 ml-1">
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
                        className="btn-square-sm text-[11px] py-1 px-2.5 text-[#4d4d4d] hover:text-[#171717] cursor-pointer"
                        title="Fine tune or calibrate wall width"
                      >
                        <SlidersHorizontal className="w-3 h-3 text-[#8f8f8f]" />
                        <span>{showDimensionAdjust ? 'Done' : 'Calibrate Wall'}</span>
                      </button>
                    </div>

                    {showDimensionAdjust && (
                      <div className="p-3 bg-white rounded-lg border border-[#ebebeb] space-y-2 mt-2 animate-in fade-in">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#8f8f8f]">Adjust Wall Width:</span>
                          <span className="font-mono font-bold text-[#171717]">
                            {dimensionEstimate.estimatedWallWidthFormatted} ({Math.round(dimensionEstimate.estimatedWallWidthInches)}″)
                          </span>
                        </div>
                        <input
                          type="range"
                          min={72}
                          max={264}
                          step={2}
                          value={dimensionEstimate.estimatedWallWidthInches}
                          onChange={(e) => updateWallWidthInches(parseFloat(e.target.value))}
                          aria-label="Adjust Estimated Wall Width in Inches"
                          aria-valuemin={72}
                          aria-valuemax={264}
                          aria-valuenow={Math.round(dimensionEstimate.estimatedWallWidthInches)}
                          className="w-full accent-blue-600 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                        />
                        <div className="flex justify-between text-[10px] font-mono text-[#8f8f8f]">
                          <span>6 ft (72″)</span>
                          <span>Standard ~12 ft (144″)</span>
                          <span>22 ft (264″)</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              ) : (
              /* MODE 3: EMPTY DROPZONE WITH CAMERA, UPLOAD, & DUMMY ROOM OPTIONS */
              <div
                role="button"
                tabIndex={0}
                aria-label={`Upload or take photo of your ${roomTypeLabel}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-4 sm:p-6 text-center transition-all flex flex-col items-center justify-center h-[220px] sm:h-[260px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] focus-visible:ring-offset-2 ${
                  isDragging
                    ? 'border-[#0070f3] bg-[#0070f3]/5'
                    : 'border-[#ebebeb] hover:border-[#171717] bg-[#ffffff]'
                }`}
              >
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mb-2 sm:mb-3 transition-transform group-hover:scale-105">
                {isProcessing ? (
                  <RefreshCw className="w-4 h-4 sm:w-5 sm:h-5 text-[#0070f3] animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="w-4 h-4 sm:w-5 sm:h-5 text-[#171717]" aria-hidden="true" />
                )}
              </div>

              <p className="text-xs sm:text-sm font-semibold text-[#171717] mb-0.5 sm:mb-1">
                {isProcessing ? 'Optimizing room image...' : `Add your ${roomTypeLabel} photo`}
              </p>
              <p className="text-[11px] sm:text-xs text-[#8f8f8f] max-w-sm mb-3 sm:mb-5">
                Take a photo of your room, upload an image, or use our customizable studio space.
              </p>

              <div
                className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-2.5 w-full max-w-sm sm:max-w-none px-2"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={handleSelectDummyRoom}
                  className={`w-full sm:w-auto text-xs min-h-[38px] sm:min-h-[42px] px-3.5 sm:px-4 shadow-xs hover:shadow-md cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] active:scale-[0.98] touch-manipulation ${
                    isBed ? "btn-pill-primary bg-[#1e1b4b] hover:bg-[#151238]" : "btn-pill-primary"
                  }`}
                  aria-label="Use custom wall color studio room"
                >
                  <Palette className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  <span>Custom Color Studio Room</span>
                </button>

                <button
                  type="button"
                  onClick={() => startCamera()}
                  className="w-full sm:w-auto btn-pill-secondary text-xs min-h-[38px] sm:min-h-[42px] px-3.5 sm:px-4 shadow-xs cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] active:scale-[0.98] touch-manipulation"
                  aria-label="Take live room photo using device camera"
                >
                  <Camera className="w-3.5 h-3.5 text-[#171717]" aria-hidden="true" />
                  <span>Take Live Room Photo</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full sm:w-auto btn-pill-secondary text-xs min-h-[38px] sm:min-h-[42px] px-3.5 sm:px-4 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] active:scale-[0.98] touch-manipulation"
                  aria-label="Browse room photos from computer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#4d4d4d]" aria-hidden="true" />
                  <span>Browse Photos</span>
                </button>
              </div>

              <span className="text-[10px] sm:text-[11px] text-[#a1a1a1] mt-2 sm:mt-3">
                Supports JPEG, PNG, or WebP. Drag &amp; drop or click to upload.
              </span>
            </div>
      )}

            {/* Curated Sample Rooms & Studio Room */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#0070f3]" aria-hidden="true" />
                  <span className="font-mono-eyebrow text-[#171717] text-[11px]">
                    Or Choose a Curated {isBed ? 'Bedroom' : 'Living Room'} Setting
                  </span>
                </div>
                <span className="text-[11px] text-[#8f8f8f]">Curated presets</span>
              </div>

                <div
                  role="radiogroup"
                  aria-label="Curated room presets"
                  className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 ${isBed ? 'lg:grid-cols-5' : 'lg:grid-cols-6'} gap-2.5 sm:gap-3`}
                >
                  {/* Card 1: Dummy Studio Room with Live Color Swatch */}
                  <div
                    role="radio"
                    tabIndex={0}
                    aria-checked={isDummyActive}
                    aria-label={`Custom Color Studio Room: Wall ${dummyColor.name}, Floor ${dummyFloorColor.name}`}
                    onClick={handleSelectDummyRoom}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectDummyRoom();
                      }
                    }}
                    className={`group cursor-pointer rounded-lg overflow-hidden border p-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] hover:-translate-y-0.5 ${isDummyActive
                        ? (isBed ? 'border-indigo-600 bg-indigo-50/20 ring-1 ring-indigo-500 shadow-xs' : 'border-amber-600 bg-amber-50/20 ring-1 ring-amber-500 shadow-xs')
                        : 'border-[#ebebeb] hover:border-[#171717] bg-white'
                      }`}
                  >
                    <div className="aspect-16/10 rounded overflow-hidden relative mb-1.5 bg-neutral-100 border border-black/5">
                      {dummyRoomThumbnail ? (
                        <img
                          src={dummyRoomThumbnail}
                          alt="Dummy Studio Room"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center"
                          style={{ backgroundColor: dummyColor.hex }}
                        >
                          <Palette className="w-6 h-6 text-[#171717]/40" />
                        </div>
                      )}

                      {/* Tag Badge */}
                      <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-black/75 backdrop-blur-xs text-white rounded text-[9px] font-medium flex items-center gap-1">
                        <Palette className="w-2.5 h-2.5 text-amber-300" />
                        <span>Custom Studio</span>
                      </div>

                      {isDummyActive && (
                        <div className={`absolute top-1.5 right-1.5 w-4 h-4 rounded-full text-white flex items-center justify-center shadow-xs ${isBed ? "bg-[#1e1b4b]" : "bg-[#171717]"}`}>
                          <Check className="w-2.5 h-2.5" />
                        </div>
                      )}

                      {/* Active Wall & Floor Color Pill */}
                      <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1.5 bg-white/95 backdrop-blur-xs px-1.5 py-0.5 rounded text-[9px] font-mono border border-black/10 shadow-xs">
                        <span className="flex items-center gap-1" title={`Wall: ${dummyColor.name}`}>
                          <span
                            className="w-2 h-2 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: dummyColor.hex }}
                          />
                          <span className="truncate max-w-[40px]">{dummyColor.name}</span>
                        </span>
                        <span className="text-[#a3a3a3]">/</span>
                        <span className="flex items-center gap-1" title={`Floor: ${dummyFloorColor.name}`}>
                          <span
                            className="w-2 h-2 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: dummyFloorColor.hex }}
                          />
                          <span className="truncate max-w-[40px]">{dummyFloorColor.name}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between px-1">
                      <p className="text-[11px] font-medium text-[#171717] truncate">
                        🎨 {isBed ? "Bedroom Studio" : "Living Studio"}
                      </p>
                      <span className="text-[10px] text-[#0070f3] font-medium shrink-0">
                        {isDummyActive ? 'Active' : 'Pick Colors'}
                      </span>
                    </div>
                  </div>

                  {/* Cards 2, 3, 4: Real Curated Rooms */}
                  {relevantSamples.map((sample) => {
                    const isSelected = roomImage?.id === sample.id;
                    return (
                      <div
                        key={sample.id}
                        role="radio"
                        tabIndex={0}
                        aria-checked={isSelected}
                        aria-label={`Curated Room: ${sample.name}`}
                        onClick={() => handleSelectSample(sample)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectSample(sample);
                          }
                        }}
                        className={`group cursor-pointer rounded-lg overflow-hidden border p-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] hover:-translate-y-0.5 ${isSelected
                            ? (isBed ? 'border-indigo-600 bg-indigo-50/20 ring-1 ring-indigo-500' : 'border-amber-600 bg-amber-50/20 ring-1 ring-amber-500')
                            : 'border-[#ebebeb] hover:border-[#171717] bg-white'
                        }`}
                      >
                        <div className="aspect-16/10 rounded overflow-hidden relative mb-1.5 bg-neutral-100">
                          <img
                            src={sample.url}
                            alt={sample.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {isSelected && (
                            <div className={`absolute top-1.5 right-1.5 w-4 h-4 rounded-full text-white flex items-center justify-center ${isBed ? "bg-[#1e1b4b]" : "bg-[#171717]"}`}>
                              <Check className="w-2.5 h-2.5" />
                            </div>
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-[#171717] truncate px-1">
                          {sample.name}
                        </p>
                      </div>
                    );
                  })}
                </div>
      </div>
    </div>
  );
};
