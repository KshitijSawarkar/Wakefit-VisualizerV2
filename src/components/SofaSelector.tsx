'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { CatalogService, SOFA_CATALOG, BED_CATALOG, normalizeImageUrl } from '@/services/catalog/catalogService';
import { SofaCategory, SofaItem, ProductVariant } from '@/types/visualizer';
import { Check, Plus, Upload, Sparkles, X, Layers, Tag } from 'lucide-react';
import { isSupabaseConfigured } from '@/lib/supabase';

const SOFA_CATEGORIES: { label: string; value: SofaCategory }[] = [
  { label: 'All Sofas (11)', value: 'all' },
  { label: 'Sectional', value: 'sectional' },
  { label: 'Minimalist', value: 'minimalist' },
  { label: 'Bouclé', value: 'boucle' },
  { label: 'Leather', value: 'leather' }
];

const BED_CATEGORIES: { label: string; value: SofaCategory }[] = [
  { label: 'All Beds (5)', value: 'all' },
  { label: 'Platform', value: 'platform' },
  { label: 'Bouclé', value: 'boucle' },
  { label: 'Leather', value: 'leather' },
  { label: 'Minimalist', value: 'minimalist' },
  { label: 'Storage', value: 'storage' }
];

export const SofaSelector: React.FC = () => {
  const { mode, selectedSofa, setSelectedSofa, customSofaImage, setCustomSofaImage } = useVisualizerStore();
  const [activeCategory, setActiveCategory] = useState<SofaCategory>('all');
  const [catalogItems, setCatalogItems] = useState<SofaItem[]>(mode === 'bed' ? BED_CATALOG : SOFA_CATALOG);
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});
  const customFileInputRef = useRef<HTMLInputElement>(null);

  const isBed = mode === 'bed';
  const categories = isBed ? BED_CATEGORIES : SOFA_CATEGORIES;

  // Load items (fetches from Supabase if configured, or falls back to master local list)
  useEffect(() => {
    let isMounted = true;
    CatalogService.fetchCatalogLive(mode).then((items) => {
      if (isMounted) {
        setCatalogItems(items);
        if (!selectedSofa || selectedSofa.category === 'all') {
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

  // Sync selected attributes when model changes
  useEffect(() => {
    if (selectedSofa?.options && selectedSofa.options.length > 0) {
      const initialAttrs: Record<string, string> = {};
      selectedSofa.options.forEach((opt) => {
        initialAttrs[opt.name] = opt.values[0]?.code || '';
      });
      setSelectedAttributes(initialAttrs);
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
              setCustomSofaImage(customDataUrl);
              setSelectedSofa({
                id: `custom-${Date.now()}`,
                name: `Custom ${isBed ? 'Bed' : 'Sofa'} Reference`,
                category: 'all',
                style: 'Custom Reference',
                colors: ['Original Reference'],
                imageUrl: customDataUrl,
                price: 'Custom',
                dimensions: 'Adaptive Scale',
                fabric: 'Uploaded Reference Photo',
                description: `Custom customer reference image uploaded for spatial replacement.`
              });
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
      const matchedVariant = selectedSofa.variants.find((v) => {
        return Object.entries(newAttributes).every(([k, val]) => v.attributes[k] === val);
      });

      if (matchedVariant) {
        setSelectedSofa({
          ...selectedSofa,
          sku: matchedVariant.sku,
          price: matchedVariant.price,
          dimensions: matchedVariant.dimensions || selectedSofa.dimensions,
          fabric: (newAttributes['Fabric'] as string) || selectedSofa.fabric,
          imageUrl: matchedVariant.cutoutImage || selectedSofa.imageUrl,
          selectedVariant: matchedVariant
        });
      } else {
        // Fallback update display attributes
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
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setActiveCategory(cat.value)}
              className={`btn-category-pill whitespace-nowrap text-xs ${
                activeCategory === cat.value ? 'active' : ''
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Cloud database sync indicator */}
        <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-[#ebebeb] bg-[#fafafa] text-[#8f8f8f] shrink-0">
          {isSupabaseConfigured ? '🟢 Supabase Cloud DB' : '⚡ Local Catalog Mode'}
        </span>
      </div>

      {/* ACTIVE MODEL CONFIGURATOR (DYNAMIC VARIANT SELECTOR) */}
      {selectedSofa && !customSofaImage && selectedSofa.options && selectedSofa.options.length > 0 && (
        <div className="p-4 rounded-xl border border-[#171717] bg-[#fafafa] shadow-xs space-y-3.5 animate-in fade-in duration-300">
          <div className="flex items-center justify-between border-b border-[#ebebeb] pb-2.5">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#0070f3]" />
              <span className="text-xs font-semibold text-[#171717]">
                Configure Variants for: {selectedSofa.name}
              </span>
            </div>

            {selectedSofa.sku && (
              <span className="font-mono text-[10px] bg-white px-2 py-0.5 rounded border border-[#ebebeb] text-[#4d4d4d]">
                SKU: <strong className="text-[#171717]">{selectedSofa.sku}</strong>
              </span>
            )}
          </div>

          {/* Render Dynamic Options (Seating, Fabric, Colors) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {selectedSofa.options.map((option) => (
              <div key={option.name} className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#4d4d4d] uppercase tracking-wider block">
                  {option.name}
                </span>

                {option.type === 'color_swatch' ? (
                  /* Color Swatch Circles */
                  <div className="flex items-center gap-2 flex-wrap">
                    {option.values.map((val) => {
                      const isOptionActive = selectedAttributes[option.name] === val.code;
                      const hexColor = val.metadata?.hex || '#999999';

                      return (
                        <button
                          key={val.code}
                          type="button"
                          onClick={() => handleOptionChange(option.name, val.code)}
                          title={`${val.label} (${hexColor})`}
                          style={{ backgroundColor: hexColor }}
                          className={`w-7 h-7 rounded-full border-2 transition-all flex items-center justify-center cursor-pointer shadow-xs ${
                            isOptionActive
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
                  /* Standard Option Pills (Seating, Fabric, Size) */
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {option.values.map((val) => {
                      const isOptionActive = selectedAttributes[option.name] === val.code;
                      return (
                        <button
                          key={val.code}
                          type="button"
                          onClick={() => handleOptionChange(option.name, val.code)}
                          className={`btn-square-sm text-[11px] py-1 px-2.5 transition-all ${
                            isOptionActive
                              ? 'bg-[#171717] text-white border-[#171717]'
                              : 'bg-white text-[#4d4d4d] hover:bg-neutral-50'
                          }`}
                        >
                          {val.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Furniture Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Custom Upload Tile */}
        <div
          onClick={() => customFileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer min-h-[230px] transition-all group ${
            customSofaImage
              ? 'border-[#171717] bg-[#fcfcfc] shadow-xs'
              : 'border-[#ebebeb] hover:border-[#8f8f8f] bg-white'
          }`}
        >
          {customSofaImage ? (
            <div className="w-full h-full flex flex-col items-center relative">
              <button
                onClick={handleClearCustom}
                className="absolute top-0 right-0 p-1 rounded-full bg-black/60 text-white hover:bg-black transition-colors"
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
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#171717]">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>{isBed ? 'Custom Bed Reference' : 'Custom Sofa Reference'}</span>
              </div>
              <span className="text-[11px] text-[#8f8f8f] mt-0.5">Click to change photo</span>
            </div>
          ) : (
            <>
              <div className="w-11 h-11 rounded-full bg-[#fafafa] border border-[#ebebeb] flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                <Plus className="w-4 h-4 text-[#4d4d4d]" />
              </div>
              <p className="text-xs font-semibold text-[#171717] mb-1">
                {isBed ? 'Upload Any Custom Bed' : 'Upload Any Custom Sofa'}
              </p>
              <p className="text-[11px] text-[#8f8f8f] max-w-[160px] leading-relaxed">
                Add your own photo from Pinterest, photoshoot, or phone camera
              </p>
            </>
          )}

          <input
            ref={customFileInputRef}
            type="file"
            accept="image/*"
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
              className={`hairline-card p-3 cursor-pointer flex flex-col justify-between transition-all relative group ${
                isSelected ? 'hairline-card-active' : ''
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
    </div>
  );
};
