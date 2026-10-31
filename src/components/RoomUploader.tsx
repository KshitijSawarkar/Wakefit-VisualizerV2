'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import {
  Upload,
  Check,
  RefreshCw,
  Sparkles,
  Camera,
  CameraOff,
  X,
  RotateCcw,
  AlertCircle
} from 'lucide-react';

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
  const { mode, roomImage, setRoomImage } = useVisualizerStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Live Camera states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [isShutterFlashing, setIsShutterFlashing] = useState(false);

  const isBed = mode === 'bed';
  const roomTypeLabel = isBed ? 'bedroom' : 'living room';
  const relevantSamples = SAMPLE_ROOMS.filter(s => isBed ? s.category === 'bedroom' : s.category === 'living');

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
        // Fallback to basic video constraint if ideal facingMode fails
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

  // Capture instant photo from live video stream
  const capturePhoto = () => {
    if (!videoRef.current) return;

    // Trigger visual shutter flash feedback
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
      // Mirror image horizontally if front/webcam was used for intuitive orientation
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
        isSample: false
      });
    }
  };

  // Client-side canvas preprocessing: resizes large photos to optimal dimensions & JPEG format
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
            isSample: false
          });
        }
        setIsProcessing(false);
      };
      img.src = e.target?.result as string;
    };

    reader.readAsDataURL(file);
  };

  const handleSelectSample = (sample: SampleRoom) => {
    stopCamera();
    setRoomImage({
      id: sample.id,
      name: sample.name,
      dataUrl: sample.url,
      width: 1200,
      height: 800,
      isSample: true
    });
  };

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

  return (
    <div className="w-full space-y-5">
        {/* Hidden File Inputs */ }
        < input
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
            className="text-amber-700 hover:text-amber-900 font-medium"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* MODE 1: LIVE CAMERA VIEWFINDER */}
      {isCameraActive ? (
        <div className="relative rounded-xl overflow-hidden border border-[#171717] bg-black shadow-lg">
          <div className="relative aspect-video sm:aspect-16/10 w-full overflow-hidden flex items-center justify-center bg-black">
            {/* Live Video Element */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />

            {/* Shutter Click Flash Overlay */}
            {isShutterFlashing && (
              <div className="absolute inset-0 bg-white opacity-80 pointer-events-none transition-opacity duration-150" />
            )}

            {/* Loading Indicator while camera powers up */}
            {isCameraLoading && (
              <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-white gap-2">
                <RefreshCw className="w-6 h-6 animate-spin text-[#0070f3]" />
                <span className="text-xs font-mono">Activating live camera...</span>
              </div>
            )}

            {/* Top Bar Controls */}
            <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-auto">
              <div className="bg-black/70 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-[6px] flex items-center gap-2 border border-white/15">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-mono text-[11px] uppercase tracking-wider">Live Camera</span>
              </div>

              <div className="flex items-center gap-2">
                {hasMultipleCameras && (
                  <button
                    onClick={toggleCameraFacing}
                    type="button"
                    title="Flip Camera (Front/Rear)"
                    className="p-2 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md border border-white/20 transition-transform active:scale-90"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={stopCamera}
                  type="button"
                  title="Close Camera"
                  className="p-2 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md border border-white/20 transition-transform active:scale-90"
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
                className="text-white/80 hover:text-white text-xs font-medium px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/10"
              >
                Cancel
              </button>

              {/* Shutter Button */}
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
                className="text-white/80 hover:text-white text-xs font-medium px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/10 hidden sm:block"
              >
                Native App
              </button>
            </div>
          </div>
        </div>
      ) : roomImage ? (
        /* MODE 2: ROOM PHOTO ALREADY LOADED */
        <div className="relative rounded-xl overflow-hidden border border-[#ebebeb] bg-[#ffffff] group shadow-xs">
          <div className="relative aspect-video sm:aspect-16/10 w-full overflow-hidden bg-neutral-900">
            <img
              src={roomImage.dataUrl}
              alt={roomImage.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-102"
            />

            {/* Top info badge */}
            <div className="absolute top-3 left-3 bg-black/75 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-[6px] flex items-center gap-1.5 border border-white/10 shadow-sm">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-medium">{roomImage.name}</span>
                  {roomImage.isSample ? (
                    <span className="text-[10px] text-white/70 ml-1 font-mono uppercase bg-white/10 px-1.5 py-0.5 rounded">
                      Curated Room
                    </span>
                  ) : (
                    <span className="text-[10px] text-emerald-400 ml-1 font-mono uppercase bg-emerald-950/40 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                      Your Room
                    </span>
                  )}
                </div>

              {/* Action Buttons Overlay: Take Camera Photo or Upload File */}
              <div className="absolute bottom-3 right-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startCamera('environment')}
                  className="btn-square-sm bg-white/95 backdrop-blur-md text-[#171717] hover:bg-white text-xs shadow-sm font-medium"
                >
                  <Camera className="w-3.5 h-3.5 text-[#0070f3]" />
                  <span>Take Live Photo</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-square-sm bg-white/95 backdrop-blur-md text-[#171717] hover:bg-white text-xs shadow-sm"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Photo</span>
                </button>
              </div>
            </div>
          </div>
          ) : (
          /* MODE 3: EMPTY DROPZONE WITH CAMERA & UPLOAD OPTIONS */
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
                  ? 'border-[#0070f3] bg-[#0070f3]/5'
              : 'border-[#ebebeb] hover:border-[#b5b5b5] bg-[#ffffff]'
          }`}
        >
          <div className="w-12 h-12 rounded-full bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mb-3">
            {isProcessing ? (
              <RefreshCw className="w-5 h-5 text-[#0070f3] animate-spin" />
            ) : (
              <Camera className="w-5 h-5 text-[#171717]" />
            )}
          </div>

          <p className="text-sm font-semibold text-[#171717] mb-1">
            {isProcessing ? 'Optimizing room image...' : `Add your ${roomTypeLabel} photo`}
          </p>
            <p className="text-xs text-[#8f8f8f] max-w-sm mb-5">
              Take a live photo of your room with your camera, or upload an existing photo from your device.
            </p>

            {/* Dual Action CTAs: Live Camera & Browse Files */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => startCamera('environment')}
                className="btn-pill-primary text-xs shadow-xs hover:shadow-md"
              >
                <Camera className="w-3.5 h-3.5 text-white" />
                <span>Take Live Room Photo</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-pill-secondary text-xs"
              >
                <Upload className="w-3.5 h-3.5 text-[#4d4d4d]" />
                <span>Browse Photos</span>
              </button>
            </div>

            <span className="text-[11px] text-[#a1a1a1] mt-3">
              Supports JPEG, PNG, or WebP. Drag & drop supported.
            </span>
        </div>
      )}

      {/* 1-Click Curated Sample Rooms */}
      <div className="pt-2">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#0070f3]" />
            <span className="font-mono-eyebrow text-[#171717] text-[11px]">
              Or Try a Curated Sample {isBed ? 'Bedroom' : 'Living Room'}
            </span>
          </div>
          <span className="text-[11px] text-[#8f8f8f]">1-click test</span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {relevantSamples.map((sample) => {
            const isSelected = roomImage?.id === sample.id;
            return (
              <div
                key={sample.id}
                onClick={() => handleSelectSample(sample)}
                className={`group cursor-pointer rounded-lg overflow-hidden border p-1 transition-all ${isSelected
                    ? 'border-[#171717] bg-neutral-50 ring-1 ring-[#171717]'
                    : 'border-[#ebebeb] hover:border-[#8f8f8f] bg-white'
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
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
