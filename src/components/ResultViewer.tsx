'use client';

import React, { useState } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import {
  Download,
  RefreshCw,
  ArrowLeft,
  Wand2,
  ShieldCheck,
  Share2,
  ShoppingBag,
  ExternalLink,
  Info,
  Truck,
  Shield,
  RotateCcw,
  HelpCircle,
  Ruler,
  X,
  Sparkles,
  Phone,
  CheckCircle,
  MessageCircle,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react';
import { normalizeImageUrl } from '@/services/catalog/catalogService';
import { DimensionOverlay } from './DimensionOverlay';
import { CustomerLeadModal } from './CustomerLeadModal';
import { analyticsTracker } from '@/services/analytics/analyticsTracker';
import {
  parseFurnitureDimensions,
  calculateWallFit,
  drawDimensionsOnCanvas,
  DimensionEstimate
} from '@/utils/dimensionEstimator';

export const ResultViewer: React.FC = () => {
  const {
    mode,
    roomImage,
    selectedSofa,
    alignment,
    dimensionEstimate,
    result,
    customerPhone,
    customerName,
    setActiveStep,
    setViewResultDirectly,
    setHelpOpen,
    setMockMode,
    updateFurnitureDimensionPosition,
    setCustomPrompt,
    runVisualizer
  } = useVisualizerStore();
  const [copiedShare, setCopiedShare] = useState(false);
  const [showDimensions, setShowDimensions] = useState(false);
  const [isNoticeDismissed, setIsNoticeDismissed] = useState(false);
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [sliderPos, setSliderPos] = useState(100); // Show full staged room by default so entire sofa is immediately visible
  const [isDownloadingDimensions, setIsDownloadingDimensions] = useState(false);
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false);
  const [whatsAppSuccessMessage, setWhatsAppSuccessMessage] = useState<string | null>(null);

  // Customer Satisfaction Feedback State: 'unanswered' | 'yes' | 'no'
  const [satisfactionStatus, setSatisfactionStatus] = useState<'unanswered' | 'yes' | 'no'>('unanswered');
  const [customerRequirement, setCustomerRequirement] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);

  const handleBackToSofaSelector = () => {
    setActiveStep(2);
    setViewResultDirectly(false);
    const el = document.getElementById('studio');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleRegenerateWithRequirement = async () => {
    if (!customerRequirement.trim() || isRegenerating) return;

    setIsRegenerating(true);
    analyticsTracker.trackEvent('satisfaction_feedback', 'feedback', 'no', {
      requirement: customerRequirement.trim()
    });

    const requirementPrompt = `Customer Regeneration Requirement: ${customerRequirement.trim()}`;
    setCustomPrompt(requirementPrompt);

    const studioEl = document.getElementById('studio');
    if (studioEl) {
      studioEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    try {
      await runVisualizer();
      setSatisfactionStatus('unanswered');
      setCustomerRequirement('');
    } catch (err) {
      console.error('[ResultViewer] Regeneration error:', err);
    } finally {
      setIsRegenerating(false);
    }
  };

  if (!result || !roomImage || !selectedSofa) return null;

  const isBed = mode === 'bed';
  const itemLabel = isBed ? 'Bed' : 'Sofa';

  const handleToggleDimensions = () => {
    const next = !showDimensions;
    setShowDimensions(next);
    analyticsTracker.setDimensionsVisible(next);
    if (next) {
      setSliderPos(100); // Reveal full staged sofa when dimensions are on
    }
  };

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

  // Dimension spatial calculations
  const activeEstimate: DimensionEstimate = dimensionEstimate || roomImage.dimensionEstimate || {
    furnitureType: mode,
    referenceHeightInches: isBed ? 23.0 : 17.5,
    estimatedWallWidthInches: isBed ? 132 : 140,
    estimatedWallWidthFormatted: isBed ? '11 ft 0 in' : '11 ft 8 in',
    wallXPctStart: 0,
    wallXPctEnd: 100,
    wallYPct: 16,
    furnitureXPctStart: isBed ? 14 : 8,
    furnitureXPctEnd: isBed ? 86 : 92,
    furnitureYPct: 48,
    confidence: 'estimated'
  };

  const parsedFurn = parseFurnitureDimensions(selectedSofa, isBed);
  const fit = calculateWallFit(activeEstimate.estimatedWallWidthInches, parsedFurn.widthInches, alignment);

  /**
   * Builds the download filename in the exact requested order:
   * "sofa model, fabric, color, variant, sku id"
   */
  const buildDownloadFilename = (suffix?: string): string => {
    const sanitize = (val?: string) =>
      (val || '')
        .replace(/[/\\?%*:|"<>]/g, '-') // Replace characters forbidden in file systems
        .replace(/\s+/g, ' ')           // Normalize whitespace
        .trim();

    const variant = selectedSofa.selectedVariant || (selectedSofa.variants && selectedSofa.variants[0]);
    const attrs = variant?.attributes || {};

    // 1. Sofa / Bed Model
    const model = sanitize(selectedSofa.name || (isBed ? 'Bed' : 'Sofa'));

    // 2. Fabric
    const fabric = sanitize(
      attrs['Fabric'] ||
      attrs['fabric'] ||
      attrs['Material'] ||
      attrs['material'] ||
      selectedSofa.fabric ||
      attrs['Finish'] ||
      attrs['Wood'] ||
      'Fabric'
    );

    // 3. Color
    let rawColor =
      attrs['Color'] ||
      attrs['color'] ||
      attrs['Colour'] ||
      attrs['colour'] ||
      '';

    if (!rawColor && variant?.aiPromptTag) {
      const match = variant.aiPromptTag.match(/\sin\s+([A-Za-z\s]+?)(?:\s+(?:Fabric|Leatherette|Velvet|Cotton|Jute|Linen|Boucle|Wood|Sheesham)|$)/i);
      if (match && match[1]) {
        rawColor = match[1].trim();
      }
    }
    if (!rawColor && Array.isArray(selectedSofa.colors) && selectedSofa.colors.length > 0) {
      const firstCol = selectedSofa.colors[0];
      if (typeof firstCol === 'string' && !firstCol.startsWith('#')) {
        rawColor = firstCol;
      }
    }
    const color = sanitize(rawColor || 'Standard Color');

    // 4. Variant (e.g. 3 Seater, 2 Seater, L-Shape, Queen, King)
    const variantType = sanitize(
      attrs['Variant'] ||
      attrs['variant'] ||
      attrs['Size'] ||
      attrs['size'] ||
      attrs['Seater'] ||
      attrs['seating'] ||
      selectedSofa.dimensions?.split('x')[0] ||
      'Standard'
    );

    // 5. SKU ID
    const sku = sanitize(
      variant?.sku ||
      selectedSofa.sku ||
      selectedSofa.id ||
      'SKU'
    );

    // Order: sofa model, fabric, color, variant, sku id
    const parts = [model, fabric, color, variantType, sku].filter(Boolean);
    let base = parts.join(', ');

    if (suffix) {
      base += `, ${sanitize(suffix)}`;
    }

    return `${base}.jpg`;
  };

  /**
   * Triggers file download with reliable blob conversion for cross-origin URLs
   */
  const downloadImageFile = async (dataUrlOrUrl: string, filename: string) => {
    try {
      if (dataUrlOrUrl.startsWith('data:')) {
        const link = document.createElement('a');
        link.href = dataUrlOrUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      }

      // Fetch as blob to ensure browser respects custom filename across origins
      const response = await fetch(dataUrlOrUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    } catch (e) {
      console.warn('Fallback direct download:', e);
      const link = document.createElement('a');
      link.href = dataUrlOrUrl;
      link.download = filename;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDownload = () => {
    if (!result?.resultImageUrl) return;
    analyticsTracker.trackDownload('staged_room_render');
    const filename = buildDownloadFilename();
    downloadImageFile(result.resultImageUrl, filename);
  };

  const handleDownloadDimensions = async () => {
    if (!result?.resultImageUrl) return;
    analyticsTracker.trackDownload('blueprint_with_dimensions');
    setIsDownloadingDimensions(true);
    try {
      const annotated = await drawDimensionsOnCanvas(
        result.resultImageUrl,
        activeEstimate,
        selectedSofa,
        alignment
      );
      const filename = buildDownloadFilename('Dimensions');
      downloadImageFile(annotated, filename);
    } catch (e) {
      console.warn('Annotated download failed:', e);
      handleDownload();
    } finally {
      setIsDownloadingDimensions(false);
    }
  };

  const handleShare = () => {
    analyticsTracker.trackEvent('share_visualization', 'feature', 'share');
    if (navigator.share) {
      navigator.share({
        title: `Wakefit ${itemLabel} Staging Visualization`,
        text: `Check out how this ${selectedSofa.name} looks in the room with AI staging!`,
        url: window.location.href
      }).catch(() => { });
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  };

  const handleSendToWhatsApp = async () => {
    if (!result?.resultImageUrl) return;
    setIsSendingWhatsApp(true);
    setWhatsAppSuccessMessage(null);

    const cleanPhone = (customerPhone || '').replace(/\D/g, '').slice(-10);
    const itemType = isBed ? 'Bed' : 'Sofa';
    const messageText = `Hi ${customerName || 'there'}! 🛋️ Here is your personalized Wakefit AI Room Staging for the *${selectedSofa.name}* ${itemType} (Price: ${selectedSofa.price}). Staged in ${roomImage.name}.`;

    try {
      // 1. Mobile Native Web Share API with actual File blob (Direct image file into WhatsApp)
      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          const res = await fetch(result.resultImageUrl);
          const blob = await res.blob();
          const file = new File(
            [blob],
            `${selectedSofa.name.replace(/\s+/g, '_')}_Wakefit_Staged.jpg`,
            { type: 'image/jpeg' }
          );
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `Wakefit ${selectedSofa.name} Staging`,
              text: `${messageText}\n\nCheck out your design: ${window.location.href}`,
              files: [file]
            });
            analyticsTracker.trackEvent('whatsapp_share_native', 'feature', selectedSofa.name, { phone: cleanPhone });
            setWhatsAppSuccessMessage('Staging image shared to WhatsApp!');
            setIsSendingWhatsApp(false);
            return;
          }
        } catch (shareErr) {
          console.debug('[WhatsApp Share] Native file share cancelled or unsupported:', shareErr);
        }
      }

      // 2. Dispatch to server API (calls Meta Cloud API or Twilio if keys configured)
      fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: cleanPhone,
          imageUrl: result.resultImageUrl,
          modelName: selectedSofa.name,
          category: mode,
          price: selectedSofa.price,
          customerName: customerName || '',
          buyUrl
        })
      }).catch(() => { });

      // 3. Open WhatsApp Web / App directly to their number with image & staging details
      const waUrl = `https://api.whatsapp.com/send?phone=91${cleanPhone}&text=${encodeURIComponent(
        `${messageText}\n\n📸 High-Res Staging Image: ${result.resultImageUrl.startsWith('data:')
          ? 'Generated in your active session'
          : result.resultImageUrl
        }\n🛒 Order on Wakefit: ${buyUrl}`
      )}`;

      window.open(waUrl, '_blank');
      analyticsTracker.trackEvent('whatsapp_image_sent', 'feature', selectedSofa.name, { phone: cleanPhone });
      setWhatsAppSuccessMessage(`Opening WhatsApp with your room staging image (+91 ${cleanPhone})...`);
    } catch (e: any) {
      console.warn('[WhatsApp Send]', e);
    } finally {
      setIsSendingWhatsApp(false);
      setTimeout(() => setWhatsAppSuccessMessage(null), 6000);
    }
  };

  return (
    <div className="w-full hairline-card p-4 sm:p-7 bg-white space-y-5 sm:space-y-6 shadow-sm pb-24 lg:pb-7">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ebebeb] pb-4">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={handleBackToSofaSelector}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-semibold bg-[#171717] hover:bg-neutral-800 text-white shadow-xs transition-all cursor-pointer touch-manipulation group shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] active:scale-95 min-h-[36px]"
            title={`Back to ${itemLabel} Selector`}
            aria-label={`Return to ${itemLabel} selection`}
          >
            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
            <span className="hidden xs:inline">← Back</span>
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <h3 className="font-bold text-base sm:text-lg text-[#171717] leading-tight truncate">
                Staging Result
              </h3>
              <span className="font-mono-eyebrow text-[8px] sm:text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 sm:px-2 py-0.5 rounded-[4px]">
                1:1 Scale
              </span>
              <span className={`font-mono-eyebrow text-[8px] sm:text-[9px] px-1.5 sm:px-2 py-0.5 rounded-[4px] border ${isBed ? "bg-indigo-50 text-indigo-800 border-indigo-200" : "bg-amber-50 text-amber-800 border-amber-200"}`}>
                {isBed ? "Bedroom" : "Living"}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-[#8f8f8f] truncate">
              {selectedSofa.name} staged in {roomImage.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          {customerPhone && (
            <button
              type="button"
              onClick={handleSendToWhatsApp}
              disabled={isSendingWhatsApp}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs touch-manipulation active:scale-95 min-h-[34px]"
              title={`Send this generated image to WhatsApp (+91 ${customerPhone})`}
            >
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isSendingWhatsApp ? 'Sending...' : 'WhatsApp'}</span>
            </button>
          )}

          <button
            onClick={handleShare}
            className="btn-square-sm text-xs min-h-[34px] px-2.5"
            title="Share staging link"
          >
            <Share2 className="w-3.5 h-3.5 text-[#4d4d4d]" />
            <span className="hidden sm:inline">{copiedShare ? 'Copied' : 'Share'}</span>
          </button>
        </div>
      </div>

      {/* OpenAI Quota / Project Balance Notice */}
      {result?.fallbackNotice && !isNoticeDismissed && (
        <div className="p-3 rounded-xl bg-amber-50/95 border border-amber-300 text-amber-950 text-xs flex items-start justify-between gap-3 shadow-2xs animate-in fade-in">
          <div className="flex items-start gap-2.5 flex-1 min-w-0">
            <div className="w-5 h-5 rounded-md bg-amber-100 flex items-center justify-center shrink-0 text-amber-700 mt-0.5">
              <Info className="w-3 h-3" />
            </div>
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-amber-950">
                  Simulated Studio Staging
                </span>
                <span className="text-[10px] bg-amber-200/80 text-amber-900 font-mono px-1.5 py-0.2 rounded font-medium">
                  Zero Cost
                </span>
              </div>
              <p className="leading-relaxed text-[11px] text-amber-900">
                {result.fallbackNotice}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMockMode(true);
                    setIsNoticeDismissed(true);
                  }}
                  className="text-[10px] font-semibold text-white bg-amber-700 hover:bg-amber-800 px-2.5 py-0.5 rounded transition-colors cursor-pointer"
                  title="Keep Simulated Studio active for instant zero-cost testing"
                >
                  Keep Simulated Mode Active
                </button>
                <span className="text-amber-400">•</span>
                <a
                  href="https://platform.openai.com/settings/organization/limits"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] font-semibold text-amber-950 underline hover:text-black inline-flex items-center gap-1"
                >
                  <span>OpenAI Project Limits</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsNoticeDismissed(true)}
            className="text-amber-700 hover:text-amber-950 p-1 rounded hover:bg-amber-100 transition-colors cursor-pointer shrink-0"
            title="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Aesthetic Decor Enhancement Banner */}
      <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between gap-3 text-xs text-emerald-900">
        <div className="flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            <strong>Interior Harmony:</strong> Staged with matching lighting, floor shadows, and room perspective.
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[10px] text-emerald-700 bg-white/80 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
          <ShieldCheck className="w-3 h-3 text-emerald-600" />
          <span>True-to-Scale Placement</span>
        </div>
      </div>

      {/* Interactive Before & After Comparison Slider with Architectural Dimensions */}
      <div className="w-full">
        <BeforeAfterSlider
          beforeImage={roomImage.dataUrl}
          afterImage={result.resultImageUrl}
          beforeLabel="Original Room"
          afterLabel={`Staged: ${selectedSofa.name}`}
          sliderPosition={sliderPos}
          onSliderPositionChange={setSliderPos}
        >
          <DimensionOverlay
            dimensionEstimate={activeEstimate}
            sofaItem={selectedSofa}
            alignment={alignment}
            isBed={isBed}
            isVisible={showDimensions}
            onToggleVisible={handleToggleDimensions}
            onUpdatePosition={updateFurnitureDimensionPosition}
          />
        </BeforeAfterSlider>
        <p className="text-center text-[11px] text-[#8f8f8f] mt-2">
          Move the horizontal slider below to compare your original room with the AI staged room
        </p>
      </div>

      {/* SATISFACTION FEEDBACK CARD: "Are you satisfied?" Yes or No */}
      <section
        aria-label="Customer Satisfaction Feedback"
        className="w-full"
      >
        {satisfactionStatus === 'unanswered' && (
          <div className="w-full rounded-2xl border border-[#ebebeb] bg-gradient-to-r from-white via-[#fafafa] to-white p-4 sm:p-5 shadow-xs transition-all animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shrink-0 shadow-2xs">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-[#171717] flex items-center gap-2">
                    <span>Are you satisfied with this room visualization?</span>
                  </h4>
                  <p className="text-xs text-[#8f8f8f] mt-0.5">
                    Help us ensure your room staging is 100% perfect.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSatisfactionStatus('yes');
                    analyticsTracker.trackEvent('satisfaction_feedback', 'feedback', 'yes');
                  }}
                  className="flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 touch-manipulation"
                  title="Yes, I am satisfied with this staging"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>Yes</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSatisfactionStatus('no');
                    analyticsTracker.trackEvent('satisfaction_feedback', 'feedback', 'no');
                  }}
                  className="flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-neutral-100 border border-[#d4d4d4] text-[#171717] flex items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer active:scale-95 touch-manipulation"
                  title="No, I would like to make changes"
                >
                  <ThumbsDown className="w-3.5 h-3.5 text-[#8f8f8f]" />
                  <span>No</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {satisfactionStatus === 'yes' && (
          <div className="w-full rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 sm:p-5 shadow-xs transition-all animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-700 shrink-0 shadow-2xs">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-emerald-950 flex items-center gap-2">
                    <span>Thank you for your feedback! 😊</span>
                  </h4>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    We&apos;re glad you loved the visualization! You can save your design, send it to WhatsApp, or download the high-resolution render below.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSatisfactionStatus('unanswered')}
                className="text-[11px] font-medium text-emerald-700 hover:text-emerald-950 underline self-end sm:self-auto cursor-pointer"
              >
                Change feedback
              </button>
            </div>
          </div>
        )}

        {satisfactionStatus === 'no' && (
          <div className="w-full rounded-2xl border border-amber-300 bg-gradient-to-b from-amber-50/80 via-white to-amber-50/30 p-5 sm:p-6 shadow-sm transition-all space-y-4 animate-in fade-in zoom-in-98 duration-200">
            <div className="flex items-start justify-between gap-3 border-b border-amber-200/80 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700 shrink-0 shadow-2xs">
                  <RefreshCw className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-amber-950">
                    Tell us your requirement to regenerate
                  </h4>
                  <p className="text-xs text-amber-800 mt-0.5">
                    What would you like to adjust or improve? We will regenerate your room staging based on your requirements.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSatisfactionStatus('unanswered')}
                className="text-amber-700 hover:text-amber-950 p-1.5 rounded-lg hover:bg-amber-100/60 transition-colors cursor-pointer"
                title="Cancel and close form"
                aria-label="Close feedback form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Requirement Suggestion Pills */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-[#4d4d4d] block">
                Quick Suggestions (click to add):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  '🛋️ Shift furniture position & angle',
                  '💡 Make room lighting warmer & brighter',
                  '☀️ Soften floor contact shadows',
                  '🎨 Enhance fabric texture & color contrast',
                  '🌿 Add subtle home decor accents',
                  '📐 Adjust wall clearance & scale'
                ].map((pill, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const cleanText = pill.replace(/^[^\s]+\s*/, '');
                      setCustomerRequirement((prev) =>
                        prev ? `${prev}, ${cleanText}` : cleanText
                      );
                    }}
                    className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white hover:bg-amber-100 border border-amber-200 text-amber-950 hover:border-amber-300 transition-all cursor-pointer shadow-2xs active:scale-95"
                  >
                    {pill}
                  </button>
                ))}
              </div>
            </div>

            {/* Customer Requirement Text Input Area */}
            <div className="space-y-1.5">
              <label htmlFor="customer-requirement-input" className="text-xs font-bold text-[#171717] flex items-center justify-between">
                <span>Your Specific Requirement:</span>
                <span className="text-[10px] font-normal text-[#8f8f8f]">
                  Be as detailed as you like
                </span>
              </label>
              <textarea
                id="customer-requirement-input"
                rows={3}
                value={customerRequirement}
                onChange={(e) => setCustomerRequirement(e.target.value)}
                placeholder="e.g., Please shift the sofa slightly more to the left, make the daylight warmer from the window, and enhance the floor contact shadow..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 bg-white text-xs sm:text-sm text-[#171717] placeholder:text-[#8f8f8f] focus:outline-none focus:ring-2 focus:ring-[#ea580c] focus:border-transparent transition-all shadow-inner resize-y"
              />
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSatisfactionStatus('unanswered')}
                className="text-xs text-[#8f8f8f] hover:text-[#171717] cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={!customerRequirement.trim() || isRegenerating}
                onClick={handleRegenerateWithRequirement}
                className={`px-5 py-2.5 rounded-full text-xs font-bold text-white flex items-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 ${
                  isBed ? 'bg-[#502880] hover:bg-[#381c5a]' : 'bg-[#ea580c] hover:bg-[#c2410c]'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`} />
                <span>{isRegenerating ? 'Regenerating Image...' : 'Regenerate Image with Requirements'}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* SPATIAL WALL FIT & ARCHITECTURAL DIMENSIONS CARD */}
      <div className="w-full rounded-2xl border border-[#ebebeb] bg-[#fafafa] p-5 sm:p-6 transition-all shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebebeb] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shadow-2xs shrink-0">
              <Ruler className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#171717] flex items-center gap-2">
                <span>Spatial Fit & Dimensions</span>
                <span className="text-[10px] font-mono bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200 font-semibold">
                  Photo Calibrated
                </span>
              </h4>
              <p className="text-[11px] text-[#8f8f8f]">
                Estimated from your uploaded photo using existing {isBed ? 'bed height (23.0″)' : 'sofa height (17.5″)'} reference
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={showDimensions}
              aria-label={showDimensions ? 'Hide room dimensions' : 'Show room dimensions'}
              onClick={handleToggleDimensions}
              className="btn-square-sm text-xs py-1.5 px-3 touch-manipulation cursor-pointer flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0070f3] active:scale-95"
            >
              <Ruler className="w-3.5 h-3.5 text-[#0070f3]" aria-hidden="true" />
              <span>{showDimensions ? 'Hide Dimensions' : 'Show Dimensions'}</span>
            </button>
          </div>
        </div>

        {/* 4-Metric Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 1. Wall Width */}
          <div className="bg-white p-3.5 rounded-xl border border-[#ebebeb] space-y-1 shadow-2xs">
            <span className="text-[10px] uppercase font-semibold text-[#8f8f8f] tracking-wider block">
              Wall Width (Edge to Edge)
            </span>
            <div className="font-mono text-lg font-bold text-[#171717]">
              {activeEstimate.estimatedWallWidthFormatted}
            </div>
            <span className="text-[10px] text-[#8f8f8f] block">
              {Math.round(activeEstimate.estimatedWallWidthInches)}″ edge-to-edge wall span
            </span>
          </div>

          {/* 2. New Furniture Width */}
          <div className="bg-white p-3.5 rounded-xl border border-[#ebebeb] space-y-1 shadow-2xs">
            <span className="text-[10px] uppercase font-semibold text-[#8f8f8f] tracking-wider block">
              {isBed ? 'New Bed Width' : 'Exact Sofa Length'}
            </span>
            <div className={`font-mono text-lg font-bold ${isBed ? 'text-[#502880]' : 'text-[#ea580c]'}`}>
              {isBed ? parsedFurn.formatted : (parsedFurn.lengthFormatted || parsedFurn.formatted)}
            </div>
            <span className="text-[10px] text-[#8f8f8f] block truncate" title={parsedFurn.fullSpecs || selectedSofa.name}>
              {parsedFurn.fullSpecs ? `${parsedFurn.fullSpecs} • ${selectedSofa.name}` : selectedSofa.name}
            </span>
          </div>

          {/* 3. Wall Coverage % */}
          <div className="bg-white p-3.5 rounded-xl border border-[#ebebeb] space-y-1.5 shadow-2xs">
            <div className="flex items-center justify-between text-[10px] uppercase font-semibold text-[#8f8f8f] tracking-wider">
              <span>Wall Coverage</span>
              <span className="font-mono font-bold text-[#171717]">{fit.coveragePct}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#ebebeb] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${fit.fitAssessment === 'tight' ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                style={{ width: `${Math.min(100, fit.coveragePct)}%` }}
              />
            </div>
            <span className="text-[10px] text-[#8f8f8f] block">
              Occupies ~{fit.coveragePct}% of edge-to-edge wall
            </span>
          </div>

          {/* 4. Side Clearance */}
          <div className="bg-white p-3.5 rounded-xl border border-[#ebebeb] space-y-1 shadow-2xs">
            <span className="text-[10px] uppercase font-semibold text-[#8f8f8f] tracking-wider block">
              Clearance & Walkway
            </span>
            <div className="font-mono text-lg font-bold text-emerald-600">
              {fit.totalClearanceFormatted}
            </div>
            <span className="text-[10px] text-[#8f8f8f] block">
              ~{fit.leftClearanceFormatted} left • ~{fit.rightClearanceFormatted} right
            </span>
          </div>
        </div>

        {/* Fit Assessment Message */}
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-blue-50/60 border border-blue-200/60 text-xs text-blue-900">
          <Ruler className="w-4 h-4 text-blue-600 shrink-0" />
          <span>{fit.fitDescription}</span>
        </div>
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
              className={`text-xs px-5 py-2.5 rounded-full font-bold flex items-center gap-2 shrink-0 hover:scale-[1.02] transition-transform shadow-md text-white ${isBed
                ? 'bg-[#502880] hover:bg-[#381c5a] shadow-purple-900/20'
                : 'bg-[#ea580c] hover:bg-[#c2410c] shadow-orange-900/20'
                }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Order on Wakefit</span>
              <ExternalLink className="w-3 h-3 text-white/70" />
            </a>
          </div>
        </div>
      </div>

      {/* WhatsApp Dispatched Status Alert */}
      {whatsAppSuccessMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-950 flex items-center justify-between gap-2 shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{whatsAppSuccessMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setWhatsAppSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-950 p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Action Controls - Mobile, Tablet & Desktop Responsive */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#ebebeb]">
        <button
          onClick={() => setHelpOpen(true)}
          className="btn-pill-secondary text-xs text-[#4d4d4d] hover:text-[#171717] justify-center sm:justify-start order-last sm:order-first"
          title="Report an issue or send feedback for this visualization"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#0070f3]" />
          <span>Report Issue</span>
        </button>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5 sm:ml-auto">
          {customerPhone && (
            <button
              type="button"
              onClick={handleSendToWhatsApp}
              disabled={isSendingWhatsApp}
              className="btn-pill-secondary text-xs text-emerald-950 bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-500 font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-xs touch-manipulation active:scale-95"
              title={`Send this generated staging image directly to your WhatsApp (+91 ${customerPhone})`}
            >
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                {isSendingWhatsApp ? 'Opening WhatsApp...' : `Send to WhatsApp (+91 ${customerPhone})`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleBackToSofaSelector}
            className="btn-pill-secondary text-xs justify-center flex items-center gap-1.5 font-semibold text-[#171717] cursor-pointer"
            title={`Back to ${itemLabel} Selector`}
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#171717]" />
            <span>← Back to {itemLabel} Selector</span>
          </button>

          <button
            type="button"
            onClick={() => setIsLeadModalOpen(true)}
            className="btn-pill-secondary text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
            title="Save your room design and get a custom quote on WhatsApp"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Save Design & WhatsApp Quote</span>
          </button>

          <button
            onClick={handleDownloadDimensions}
            disabled={isDownloadingDimensions}
            className="btn-pill-secondary text-xs text-[#171717] hover:border-[#171717] transition-all cursor-pointer flex items-center justify-center gap-1.5"
            title="Download high-resolution image with architectural measurement lines, wall width, and furniture dimensions embedded"
          >
            <Ruler className="w-3.5 h-3.5 text-blue-600" />
            <span>{isDownloadingDimensions ? 'Generating Blueprint...' : 'Download with Dimensions'}</span>
          </button>

          <button
            onClick={handleDownload}
            className={`text-xs rounded-full font-bold px-4 py-2.5 text-white transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5 ${isBed
              ? 'bg-[#502880] hover:bg-[#381c5a]'
              : 'bg-[#ea580c] hover:bg-[#c2410c]'
              }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download High-Res Render</span>
          </button>
        </div>
      </div>

      {/* Customer Lead & WhatsApp Quote Modal */}
      <CustomerLeadModal
        isOpen={isLeadModalOpen}
        onClose={() => setIsLeadModalOpen(false)}
        selectedSofa={selectedSofa}
        mode={mode}
        hasVisualization={true}
      />

      {/* Mobile & Tablet Portrait Floating Action Bar for Instant One-Handed Conversion */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#ebebeb] px-3.5 sm:px-6 py-2.5 sm:py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] pb-safe transition-all animate-in slide-in-from-bottom-2">
        <div className="flex items-center justify-between gap-2 sm:gap-3 max-w-xl md:max-w-2xl mx-auto w-full">
          <button
            type="button"
            onClick={handleBackToSofaSelector}
            className="p-2.5 sm:p-3 rounded-xl border border-[#ebebeb] bg-white text-[#171717] shrink-0 touch-manipulation active:scale-95 min-h-[42px] min-w-[42px] flex items-center justify-center shadow-2xs"
            title={`Back to ${itemLabel} Selector`}
            aria-label={`Back to ${itemLabel} Selector`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {customerPhone && (
            <button
              type="button"
              onClick={handleSendToWhatsApp}
              disabled={isSendingWhatsApp}
              className="flex-1 py-2.5 sm:py-3 px-3 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5 shadow-sm touch-manipulation active:scale-95 min-h-[42px]"
            >
              <Phone className="w-3.5 h-3.5" />
              <span className="truncate">{isSendingWhatsApp ? 'Sending...' : 'WhatsApp'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownload}
            className="p-2.5 sm:p-3 rounded-xl border border-[#ebebeb] bg-white text-[#171717] shrink-0 touch-manipulation active:scale-95 min-h-[42px] min-w-[42px] flex items-center justify-center shadow-2xs"
            title="Download High-Res Render"
            aria-label="Download High-Res Render"
          >
            <Download className="w-4 h-4" />
          </button>

          <a
            href={buyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex-1 py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-bold text-white flex items-center justify-center gap-1.5 shadow-md touch-manipulation active:scale-95 min-h-[42px] ${isBed ? 'bg-[#502880] hover:bg-[#381c5a]' : 'bg-[#ea580c] hover:bg-[#c2410c]'
              }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="truncate">Buy {selectedSofa.price}</span>
          </a>
        </div>
      </div>
    </div>
  );
};
