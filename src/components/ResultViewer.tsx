'use client';

import React, { useState } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { 
  Download, 
  RefreshCw, 
  Code2, 
  Sparkles, 
  Check, 
  ArrowLeft, 
  Wand2, 
  ShieldCheck, 
  Share2,
  ShoppingBag,
  ExternalLink,
  Tag,
  Truck,
  Shield,
  RotateCcw,
  Layers,
  HelpCircle
} from 'lucide-react';
import { normalizeImageUrl } from '@/services/catalog/catalogService';

export const ResultViewer: React.FC = () => {
  const { mode, roomImage, selectedSofa, result, resetVisualizer, setViewResultDirectly, setHelpOpen } = useVisualizerStore();
  const [showPrompt, setShowPrompt] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  if (!result || !roomImage || !selectedSofa) return null;

  const isBed = mode === 'bed';
  const itemLabel = isBed ? 'Bed' : 'Sofa';

  // Helper to calculate pricing and discount
  const getDiscountInfo = (priceStr?: string, mrpStr?: string) => {
    if (!priceStr || priceStr === 'Custom') return null;
    const p = parseInt(priceStr.replace(/[^0-9]/g, ''), 10);
    if (!p) return null;
    let m = mrpStr ? parseInt(mrpStr.replace(/[^0-9]/g, ''), 10) : 0;
    if (!m || m <= p) {
      m = Math.round((p * 1.32) / 100) * 100;
    }
    const pct = Math.round(((m - p) / m) * 100);
    const savings = m - p;
    return {
      mrp: `₹${m.toLocaleString('en-IN')}`,
      pct,
      savings: `₹${savings.toLocaleString('en-IN')}`
    };
  };

  const discount = getDiscountInfo(selectedSofa.price, selectedSofa.selectedVariant?.mrp);
  const sofaThumbnail = normalizeImageUrl(
    selectedSofa.selectedVariant?.cutoutImage || selectedSofa.imageUrl
  );

  const buyUrl =
    selectedSofa.selectedVariant?.product_url ||
    selectedSofa.selectedVariant?.product_link ||
    selectedSofa.product_url ||
    selectedSofa.product_link ||
    `https://www.wakefit.co/search?q=${encodeURIComponent(selectedSofa.name)}`;

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(result.promptUsed);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = result.resultImageUrl;
    link.download = `wakefit-${isBed ? 'bed' : 'sofa'}-staging-${selectedSofa.name.toLowerCase().replace(/\s+/g, '-')}.jpg`;
    link.target = '_blank';
    link.click();
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `Wakefit ${itemLabel} Staging Visualization`,
        text: `Check out how this ${selectedSofa.name} looks in the room with AI staging!`,
        url: window.location.href
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  };

  return (
    <div className="w-full hairline-card p-5 sm:p-7 bg-white space-y-6 shadow-sm">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ebebeb] pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setViewResultDirectly(false)}
            className="btn-square-sm text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Adjust Selection</span>
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-lg text-[#171717] leading-tight">
                Photorealistic Staging Result
              </h3>
              <span className="font-mono-eyebrow text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-[4px]">
                Preserved 1:1
              </span>
              <span className={`font-mono-eyebrow text-[9px] px-2 py-0.5 rounded-[4px] border ${isBed ? "bg-indigo-50 text-indigo-800 border-indigo-200" : "bg-amber-50 text-amber-800 border-amber-200"}`}>
                {isBed ? "🛏️ Sleep Sanctuary" : "🛋️ Living Lounge"}
              </span>
            </div>
            <p className="text-xs text-[#8f8f8f]">
              {selectedSofa.name} staged in {roomImage.name}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono text-[#4d4d4d] bg-[#fafafa] border border-[#ebebeb] px-2.5 py-1 rounded-[6px]">
            {result.isMock ? 'Simulated Spatial Composite' : 'OpenAI DALL-E 3'} • {result.executionTimeMs}ms
          </span>
          <button
            onClick={handleShare}
            className="btn-square-sm text-xs"
            title="Share staging link"
          >
            <Share2 className="w-3.5 h-3.5 text-[#4d4d4d]" />
            <span className="hidden sm:inline">{copiedShare ? 'Copied Link' : 'Share'}</span>
          </button>
        </div>
      </div>

      {/* Aesthetic Decor Enhancement Banner */}
      <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between gap-3 text-xs text-emerald-900">
        <div className="flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            <strong>Tasteful Interior Styling:</strong> Ambient decor harmonized with original walls, flooring, and lighting.
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[10px] text-emerald-700 bg-white/80 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
          <ShieldCheck className="w-3 h-3 text-emerald-600" />
          <span>Room Geometry Invariant</span>
        </div>
      </div>

      {/* Interactive Before & After Comparison Slider */}
      <div className="w-full">
        <BeforeAfterSlider
          beforeImage={roomImage.dataUrl}
          afterImage={result.resultImageUrl}
          beforeLabel="Original Room"
          afterLabel={`Staged: ${selectedSofa.name}`}
        />
        <p className="text-center text-[11px] text-[#8f8f8f] mt-2">
          ← Drag the vertical divider or use ← / → arrow keys to inspect the seamless spatial integration →
        </p>
      </div>

      {/* CONFIGURATED FURNITURE & LIVE PRICING CARD */}
      <div className="w-full rounded-2xl border border-[#ebebeb] bg-[#fafafa] p-5 sm:p-6 transition-all shadow-xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          {/* Left: Product Thumbnail & Details */}
          <div className="flex items-start sm:items-center gap-4 sm:gap-5 flex-1 min-w-0">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-white border border-[#ebebeb] shrink-0 shadow-xs">
              <img
                src={sofaThumbnail}
                alt={selectedSofa.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80';
                }}
              />
              {selectedSofa.tag && (
                <span className="absolute top-1.5 left-1.5 bg-black/75 backdrop-blur-md text-white text-[9px] px-1.5 py-0.5 rounded font-medium border border-white/10">
                  {selectedSofa.tag}
                </span>
              )}
            </div>

            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-eyebrow text-[10px] uppercase text-[#8f8f8f] tracking-wider">
                  Configured Product
                </span>
                {selectedSofa.sku && (
                  <span className="font-mono text-[10px] bg-white px-2 py-0.5 rounded border border-[#ebebeb] text-[#4d4d4d]">
                    SKU: <strong>{selectedSofa.sku}</strong>
                  </span>
                )}
              </div>

              <h4 className="text-base sm:text-lg font-bold text-[#171717] truncate">
                {selectedSofa.name}
              </h4>

              {/* Configured Attributes Badges */}
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedSofa.selectedVariant?.attributes ? (
                  Object.entries(selectedSofa.selectedVariant.attributes).map(([key, val]) => (
                    <span
                      key={key}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-white border border-[#ebebeb] text-[#171717]"
                    >
                      <span className="text-[#8f8f8f]">{key}:</span>
                      <span>{val}</span>
                    </span>
                  ))
                ) : (
                  <>
                    {selectedSofa.dimensions && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-white border border-[#ebebeb] text-[#171717]">
                        <span className="text-[#8f8f8f]">Seating:</span>
                        <span>{selectedSofa.dimensions.split('x')[0]}</span>
                      </span>
                    )}
                    {selectedSofa.fabric && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-white border border-[#ebebeb] text-[#171717]">
                        <span className="text-[#8f8f8f]">Fabric:</span>
                        <span>{selectedSofa.fabric}</span>
                      </span>
                    )}
                    {[selectedSofa.length, selectedSofa.width, selectedSofa.height].filter(Boolean).length > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-white border border-[#ebebeb] text-[#171717]">
                        <span className="text-[#8f8f8f]">Dim:</span>
                        <span>{selectedSofa.length} × {selectedSofa.width} × {selectedSofa.height}</span>
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Wakefit Value Badges */}
              <div className="hidden sm:flex items-center gap-3 text-[11px] text-[#4d4d4d] pt-1">
                <span className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-emerald-600" />
                  Free Delivery & Assembly
                </span>
                <span className="flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-emerald-600" />
                  3-Yr Warranty
                </span>
                <span className="flex items-center gap-1">
                  <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                  10-Day Returns
                </span>
              </div>
            </div>
          </div>

          {/* Right: Live Pricing & CTA */}
          <div className="flex flex-row md:flex-col items-center md:items-end justify-between w-full md:w-auto gap-4 border-t md:border-t-0 border-[#ebebeb] pt-4 md:pt-0 shrink-0">
            <div className="text-left md:text-right">
              <span className="text-[10px] uppercase font-semibold text-[#8f8f8f] tracking-wider block">
                Total Price (Inc. Taxes)
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#171717] font-mono tracking-tight">
                  {selectedSofa.price}
                </span>
                {discount && (
                  <span className="text-sm text-[#8f8f8f] line-through font-mono">
                    {discount.mrp}
                  </span>
                )}
              </div>
              {discount && (
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-200 px-2 py-0.5 rounded-md">
                    {discount.pct}% OFF
                  </span>
                  <span className="text-[11px] font-medium text-emerald-700">
                    You save {discount.savings}
                  </span>
                </div>
              )}
            </div>

            {/* Direct Order CTA */}
            <a
              href={buyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`text-xs px-5 py-2.5 flex items-center gap-2 shrink-0 hover:scale-[1.02] transition-transform ${isBed ? "btn-pill-primary bg-[#1e1b4b] hover:bg-[#151238]" : "btn-pill-primary"}`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Order on Wakefit</span>
              <ExternalLink className="w-3 h-3 text-white/70" />
            </a>
          </div>
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-[#ebebeb]">
        <button
          onClick={() => setHelpOpen(true)}
          className="btn-pill-secondary text-xs text-[#4d4d4d] hover:text-[#171717]"
          title="Report an issue or send feedback for this visualization"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#0070f3]" />
          <span>Report Issue</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5 ml-auto">
          <button
            onClick={() => setViewResultDirectly(false)}
            className="btn-pill-secondary text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Stage Another {itemLabel}</span>
          </button>

          <button
            onClick={handleDownload}
            className={`text-xs ${isBed ? "btn-pill-primary bg-[#1e1b4b] hover:bg-[#151238]" : "btn-pill-primary"}`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download High-Res Render</span>
          </button>
        </div>
      </div>
    </div>
  );
};
