'use client';

import React, { useRef, useState } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { Upload, Check, RefreshCw, Image as ImageIcon, Sparkles } from 'lucide-react';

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
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const isBed = mode === 'bed';
  const relevantSamples = SAMPLE_ROOMS.filter(s => isBed ? s.category === 'bedroom' : s.category === 'living');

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
            name: file.name.replace(/\.[^/.]+$/, ''),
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
      {/* Upload Box / Active Preview */}
      {roomImage ? (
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
              {roomImage.isSample && (
                <span className="text-[10px] text-white/70 ml-1 font-mono uppercase bg-white/10 px-1.5 py-0.2 rounded">
                  Curated Room
                </span>
              )}
            </div>

            {/* Replace Button Overlay */}
            <div className="absolute bottom-3 right-3 flex items-center gap-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="btn-square-sm bg-white/95 backdrop-blur-md text-[#171717] hover:bg-white text-xs shadow-sm"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Upload Custom Photo</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 sm:p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[220px] ${
            isDragging
              ? 'border-[#0070f3] bg-[#0070f3]/5'
              : 'border-[#ebebeb] hover:border-[#8f8f8f] bg-[#ffffff]'
          }`}
        >
          <div className="w-12 h-12 rounded-full bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mb-3">
            {isProcessing ? (
              <RefreshCw className="w-5 h-5 text-[#0070f3] animate-spin" />
            ) : (
              <Upload className="w-5 h-5 text-[#4d4d4d]" />
            )}
          </div>
          <p className="text-sm font-semibold text-[#171717] mb-1">
            {isProcessing ? 'Optimizing room image...' : `Upload your ${isBed ? 'bedroom' : 'living room'} photo`}
          </p>
          <p className="text-xs text-[#8f8f8f] max-w-sm">
            Drag & drop or click to browse. JPEG, PNG, or WebP (auto-optimized for spatial rendering).
          </p>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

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
                className={`group cursor-pointer rounded-lg overflow-hidden border p-1 transition-all ${
                  isSelected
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

