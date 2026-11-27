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
  RotateCcw,
  AlertCircle,
  Palette,
  Ruler,
  SlidersHorizontal
} from 'lucide-react';
import {
  generateDummyRoomDataUrl,
  DEFAULT_DUMMY_COLOR,
  RoomColorPreset
} from '@/utils/dummyRoomRenderer';
import { WallColorPicker } from '@/components/WallColorPicker';

interface SampleRoom {
  id: string;
  name: string;
  category: 'living' | 'bedroom';
  url: string;
}

const SAMPLE_ROOMS: SampleRoom[] = [
  // Living rooms for Sofa Visualizer
  {
    id: 'sample-living-1',
    name: 'Sunlit Minimalist Living Room',
    category: 'living',
    url: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80'
  },
  {
    id: 'sample-living-2',
    name: 'Scandinavian Warm Lounge',
    category: 'living',
    url: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80'
  },
  {
    id: 'sample-living-3',
    name: 'Contemporary Neutral Salon',
    category: 'living',
    url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80'
  },
  // Bedrooms for Bed Visualizer
  {
    id: 'sample-bedroom-1',
    name: 'Japandi Serene Bedroom',
    category: 'bedroom',
    url: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=80'
  },
  {
    id: 'sample-bedroom-2',
    name: 'Modern Minimalist Suite',
    category: 'bedroom',
    url: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80'
  },
  {
    id: 'sample-bedroom-3',
    name: 'Architectural Warm Bedroom',
    category: 'bedroom',
    url: 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef7?auto=format&fit=crop&w=1200&q=80'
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
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [isShutterFlashing, setIsShutterFlashing] = useState(false);

  // Dummy Room states
  const [dummyColor, setDummyColor] = useState<RoomColorPreset>(DEFAULT_DUMMY_COLOR);
  const [dummyRoomThumbnail, setDummyRoomThumbnail] = useState<string>('');

  const isBed = mode === 'bed';
  const roomTypeLabel = isBed ? 'bedroom' : 'living room';
  const relevantSamples = SAMPLE_ROOMS.filter(s => isBed ? s.category === 'bedroom' : s.category === 'living');

  // Generate thumbnail preview for dummy room
  useEffect(() => {
    const thumb = generateDummyRoomDataUrl({
      colorHex: dummyColor.hex,
      mode: isBed ? 'bed' : 'sofa',
      width: 480,
      height: 320
    });
    setDummyRoomThumbnail(thumb);
  }, [dummyColor.hex, isBed]);

  // Synchronize dummyColor if roomImage has custom roomColor
  useEffect(() => {
    if (roomImage?.isDummyRoom && roomImage.roomColor) {
      setDummyColor({
        name: roomImage.roomColor.name,
        hex: roomImage.roomColor.hex,
        category: 'neutral',
        description: 'Selected Room Color'
      });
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

      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter((d) => d.kind === 'videoinput');
        setHasMultipleCameras(videoDevices.length > 1);
      } catch {
        setHasMultipleCameras(false);
      }

      const isPort = typeof window !== 'undefined'
        ? (window.innerHeight > window.innerWidth || window.matchMedia('(orientation: portrait)').matches)
        : false;

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facing },
            width: { ideal: isPort ? 1080 : 1920 },
            height: { ideal: isPort ? 1920 : 1080 }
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

  // Flip camera
  const toggleCameraFacing = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    startCamera(nextFacing);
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
    setRoomImage({
      id: sample.id,
      name: sample.name,
      dataUrl: sample.url,
      width: 1200,
      height: 800,
      isSample: true,
      isDummyRoom: false
    });
  };

  // Apply Dummy Room with specific Wall Color
  const applyDummyRoomColor = (colorHex: string, colorName: string) => {
    setDummyColor({
      name: colorName,
      hex: colorHex,
      category: 'neutral',
      description: 'Custom Wall Color'
    });

    const highResUrl = generateDummyRoomDataUrl({
      colorHex,
      mode: isBed ? 'bed' : 'sofa',
      width: 1200,
      height: 800
    });

    setRoomImage({
      id: `dummy-studio-room-${mode}`,
      name: `Studio Room (${colorName})`,
      dataUrl: highResUrl,
      width: 1200,
      height: 800,
      isSample: false,
      isDummyRoom: true,
      roomColor: {
        hex: colorHex,
        name: colorName
      }
    });
  };

  // Select Dummy Room Handler
  const handleSelectDummyRoom = () => {
    stopCamera();
    applyDummyRoomColor(dummyColor.hex, dummyColor.name);
  };

  // Re-generate Dummy Room if visualizer mode changes (sofa <-> bed)
  useEffect(() => {
    if (roomImage?.isDummyRoom) {
      applyDummyRoomColor(
        roomImage.roomColor?.hex || dummyColor.hex,
        roomImage.roomColor?.name || dummyColor.name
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

      {/* MODE 1: LIVE CAMERA VIEWFINDER */}
      {isCameraActive ? (
        <div className="relative rounded-2xl overflow-hidden border border-[#171717] bg-black shadow-lg">
          <div className="relative aspect-[3/4] sm:aspect-[4/5] md:aspect-[3/4] lg:aspect-16/10 w-full max-h-[75dvh] overflow-hidden flex items-center justify-center bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />

            {isShutterFlashing && (
              <div className="absolute inset-0 bg-white opacity-80 pointer-events-none transition-opacity duration-150" />
            )}

            {isCameraLoading && (
              <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-white gap-2">
                <RefreshCw className="w-6 h-6 animate-spin text-[#0070f3]" />
                <span className="text-xs font-mono">Activating live camera...</span>
              </div>
            )}

            {/* Top Bar Controls with Prominent Above-Shutter */}
            <div className="absolute top-3 inset-x-2 sm:inset-x-3 z-30 flex items-center justify-between gap-1.5 sm:gap-2 pointer-events-auto bg-black/65 backdrop-blur-md p-1.5 sm:p-2.5 rounded-2xl border border-white/20 shadow-xl">
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="bg-white/10 text-white text-[11px] px-2 py-1 rounded-lg flex items-center gap-1.5 border border-white/10">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-mono text-[10px] uppercase tracking-wider hidden sm:inline">Live Camera</span>
                </div>
                {hasMultipleCameras && (
                  <button
                    onClick={toggleCameraFacing}
                    type="button"
                    title="Flip Camera (Front/Rear)"
                    className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-transform active:scale-90 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* CENTER: CAMERA SHUTTER PLACED ABOVE FOR IMMEDIATE ACCESSIBILITY */}
              <button
                type="button"
                onClick={capturePhoto}
                disabled={isCameraLoading}
                aria-label="Capture Room Photo"
                className="flex items-center gap-2 px-3.5 py-1.5 sm:px-5 sm:py-2 rounded-full bg-white hover:bg-neutral-100 text-[#171717] shadow-2xl font-bold text-xs sm:text-sm transition-all duration-150 hover:scale-105 active:scale-95 cursor-pointer border-2 border-white/90 shrink-0"
              >
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#171717] flex items-center justify-center text-white shrink-0 shadow-inner">
                  <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <span className="font-bold tracking-tight">Capture Room</span>
              </button>

              {/* Right: Native & Close */}
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => mobileCameraInputRef.current?.click()}
                  title="Use phone native camera app"
                  className="px-2 py-1 text-white/90 hover:text-white text-[11px] font-medium rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 transition-colors hidden md:inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Native App</span>
                </button>
                <button
                  onClick={stopCamera}
                  type="button"
                  title="Close Camera"
                  className="p-2 rounded-full bg-white/15 hover:bg-rose-600 text-white transition-transform active:scale-90 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Framing Guides Overlay */}
            <div className="absolute inset-8 border border-white/20 rounded-lg pointer-events-none flex flex-col justify-between p-3">
              <div className="flex justify-between text-[10px] text-white/50 font-mono">
                <span>[ ROOM LEVEL GUIDE ]</span>
                <span>{facingMode === 'environment' ? 'REAR' : 'FRONT'}</span>
              </div>
              <div className="text-center text-[11px] text-white/70 font-medium bg-black/40 backdrop-blur-xs py-1 px-3 rounded-full mx-auto">
                Align floor and main wall in frame
              </div>
            </div>

            {/* Bottom Shutter Controls */}
            <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-6 pointer-events-auto">
              <button
                type="button"
                onClick={stopCamera}
                className="text-white/80 hover:text-white text-xs font-medium px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/10 cursor-pointer"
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
                onClick={() => mobileCameraInputRef.current?.click()}
                title="Use phone native camera app"
                className="text-white/80 hover:text-white text-xs font-medium px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/10 hidden sm:block cursor-pointer"
              >
                Native App
              </button>
            </div>
          </div>
        </div>
      ) : roomImage ? (
        /* MODE 2: ROOM PHOTO ALREADY LOADED */
            <div className="space-y-4">
              <div className="relative rounded-xl overflow-hidden border border-[#ebebeb] bg-[#ffffff] group shadow-xs">
                <div className="relative aspect-video sm:aspect-16/10 w-full overflow-hidden bg-neutral-900">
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

                    <div className="absolute bottom-2.5 right-2.5 sm:bottom-3 sm:right-3 flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => startCamera('environment')}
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

                {/* DUMMY ROOM WALL COLOR PICKER PANEL */}
                {roomImage.isDummyRoom && (
                  <WallColorPicker
                    currentColorHex={roomImage.roomColor?.hex || dummyColor.hex}
                    currentColorName={roomImage.roomColor?.name || dummyColor.name}
                    onColorChange={applyDummyRoomColor}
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
                className={`border-2 border-dashed rounded-xl p-4 sm:p-6 md:p-8 text-center transition-all flex flex-col items-center justify-center min-h-[200px] sm:min-h-[240px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] focus-visible:ring-offset-2 ${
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
                  onClick={() => startCamera('environment')}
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
                  className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-2.5 sm:gap-3"
                >
                  {/* Card 1: Dummy Studio Room with Live Color Swatch */}
                  <div
                    role="radio"
                    tabIndex={0}
                    aria-checked={isDummyActive}
                    aria-label={`Custom Color Studio Room: ${dummyColor.name}`}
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
                        <span>Custom Color</span>
                      </div>

                      {isDummyActive && (
                        <div className={`absolute top-1.5 right-1.5 w-4 h-4 rounded-full text-white flex items-center justify-center shadow-xs ${isBed ? "bg-[#1e1b4b]" : "bg-[#171717]"}`}>
                          <Check className="w-2.5 h-2.5" />
                        </div>
                      )}

                      {/* Active Color Pill */}
                      <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1 bg-white/95 backdrop-blur-xs px-1.5 py-0.5 rounded text-[9px] font-mono border border-black/10 shadow-xs">
                        <span
                          className="w-2 h-2 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: dummyColor.hex }}
                        />
                        <span className="truncate max-w-[80px]">{dummyColor.name}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between px-1">
                      <p className="text-[11px] font-medium text-[#171717] truncate">
                        🎨 {isBed ? "Bedroom Studio" : "Living Studio"}
                      </p>
                      <span className="text-[10px] text-[#0070f3] font-medium shrink-0">
                        {isDummyActive ? 'Active' : 'Pick Color'}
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
