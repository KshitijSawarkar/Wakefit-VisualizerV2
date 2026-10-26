'use client';

import React, { useRef, useState } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { SAMPLE_ROOMS } from '@/services/catalog/catalogService';
import { Upload, Image as ImageIcon, Check, RefreshCw } from 'lucide-react';

export const RoomUploader: React.FC = () => {
  const { roomImage, setRoomImage, selectSampleRoom } = useVisualizerStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Client-side canvas preprocessing: resizes large photos to optimal dimensions & PNG format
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
        // Max dimension 1280px for optimal speed and OpenAI token efficiency
        const maxDimension = 1280;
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
          const sanitizedDataUrl = canvas.toDataURL('image/png', 0.92);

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
    <div className="w-full">
      {/* Upload Box / Active Preview */}
      {roomImage ? (
        <div className="relative rounded-xl overflow-hidden border border-[#ebebeb] bg-[#ffffff] group">
          <div className="relative aspect-video sm:aspect-16/10 w-full overflow-hidden bg-neutral-900">
            <img
              src={roomImage.dataUrl}
              alt={roomImage.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-102"
            />
            {/* Top info badge */}
            <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md text-white text-xs px-2.5 py-1 rounded-[6px] flex items-center gap-1.5 border border-white/10">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>{roomImage.name}</span>
              {roomImage.isSample && (
                <span className="text-[10px] text-white/60 ml-1">(Sample)</span>
              )}
            </div>

            {/* Replace Button Overlay */}
            <div className="absolute bottom-3 right-3 flex items-center gap-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="btn-square-sm bg-white/90 backdrop-blur-md text-[#171717] hover:bg-white text-xs shadow-sm"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Upload Different Photo</span>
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
          className={`border-2 border-dashed rounded-xl p-8 sm:p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[260px] ${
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
          <p className="text-sm font-medium text-[#171717] mb-1">
            {isProcessing ? 'Optimizing room image...' : 'Click to upload room photo or drag & drop'}
          </p>
          <p className="text-xs text-[#8f8f8f]">
            Supports JPG, PNG, HEIC, WebP up to 15MB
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

      {/* Preset Sample Rooms for 1-Click Testing */}
      <div className="mt-4 pt-3 border-t border-[#ebebeb]">
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono-eyebrow text-[#8f8f8f] text-[11px]">
            Or test with sample rooms:
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {SAMPLE_ROOMS.map((sample) => {
            const isSelected = roomImage?.id === sample.id;
            return (
              <button
                key={sample.id}
                onClick={() => selectSampleRoom(sample.id)}
                className={`relative rounded-lg overflow-hidden border p-1 text-left transition-all ${
                  isSelected
                    ? 'border-[#171717] ring-1 ring-[#171717] bg-[#f9f9f9]'
                    : 'border-[#ebebeb] hover:border-[#8f8f8f] bg-white'
                }`}
              >
                <div className="aspect-16/10 rounded overflow-hidden bg-neutral-100 mb-1">
                  <img
                    src={sample.dataUrl}
                    alt={sample.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-[11px] font-medium text-[#171717] truncate">
                  {sample.name}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
