'use client';

import React, { useState, useEffect } from 'react';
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
  Star,
  MessageSquare
} from 'lucide-react';
import { normalizeImageUrl } from '@/services/catalog/catalogService';
import { DimensionOverlay } from './DimensionOverlay';
import { CustomerLeadModal } from './CustomerLeadModal';
import { WakefitLogo } from './WakefitLogo';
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
    updateFurnitureDimensionPosition
  } = useVisualizerStore();
  const [copiedShare, setCopiedShare] = useState(false);
  const [showDimensions, setShowDimensions] = useState(false);
  const [isNoticeDismissed, setIsNoticeDismissed] = useState(false);
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [sliderPos, setSliderPos] = useState(100); // Show full staged room by default so entire sofa is immediately visible
  const [isDownloadingDimensions, setIsDownloadingDimensions] = useState(false);
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false);
  const [whatsAppSuccessMessage, setWhatsAppSuccessMessage] = useState<string | null>(null);

  // Customer Feedback State (5 Structured Questions)
  const [feedbackStatus, setFeedbackStatus] = useState<'open' | 'submitted'>('open');
  const [colorRating, setColorRating] = useState<number>(0);
  const [colorLikedTags, setColorLikedTags] = useState<string[]>([]);
  const [colorDislikedTags, setColorDislikedTags] = useState<string[]>([]);
  const [fitRating, setFitRating] = useState<number>(0);
  const [fitLikedTags, setFitLikedTags] = useState<string[]>([]);
  const [fitDislikedTags, setFitDislikedTags] = useState<string[]>([]);
  const [overallRating, setOverallRating] = useState<number>(0);
  const [staffRating, setStaffRating] = useState<number>(0);
  const [expectationNote, setExpectationNote] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  // Reset feedback card when a brand-new visualization result arrives
  useEffect(() => {
    setFeedbackStatus('open');
    setColorRating(0);
    setColorLikedTags([]);
    setColorDislikedTags([]);
    setFitRating(0);
    setFitLikedTags([]);
    setFitDislikedTags([]);
    setOverallRating(0);
    setStaffRating(0);
    setExpectationNote('');
    setFeedbackError(null);
  }, [result?.resultImageUrl]);

  const COLOR_FEEDBACK_OPTIONS = ['Color Accuracy', 'Fabric Texture'];
  const FIT_FEEDBACK_OPTIONS = ['Position alignment', 'Variant Choices', 'Dimension matching'];

  const toggleTagInList = (
    tag: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const renderFiveStarPicker = (
    value: number,
    onSelect: (star: number) => void,
    label: string
  ) => (
    <div className="flex items-center gap-0.5 bg-white rounded-lg border border-[#E6DFF2] px-2 py-1 shrink-0">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => {
            onSelect(star);
            setFeedbackError(null);
          }}
          aria-label={`${label} ${star} out of 5`}
          className="p-0.5 transition-transform hover:scale-110 cursor-pointer touch-manipulation"
        >
          <Star
            className={`w-4 h-4 ${
              star <= value ? 'text-amber-400 fill-amber-400' : 'text-[#D6CEE6]'
            }`}
          />
        </button>
      ))}
      {value > 0 && (
        <span className="ml-1 text-[10px] font-mono font-bold text-[#433487]">
          {value}/5
        </span>
      )}
    </div>
  );

  const handleSubmitRatingsAndReview = async () => {
    const activeColorLiked = colorRating >= 4 ? colorLikedTags : [];
    const activeColorDisliked = colorRating >= 1 && colorRating <= 3 ? colorDislikedTags : [];
    const activeFitLiked = fitRating >= 4 ? fitLikedTags : [];
    const activeFitDisliked = fitRating >= 1 && fitRating <= 3 ? fitDislikedTags : [];

    const hasAnyInput =
      colorRating > 0 ||
      fitRating > 0 ||
      overallRating > 0 ||
      staffRating > 0 ||
      expectationNote.trim().length > 0;

    if (!hasAnyInput) {
      setFeedbackError('Please provide at least one rating or expectation before submitting.');
      return;
    }

    setIsSubmittingFeedback(true);
    setFeedbackError(null);

    const combinedLiked = Array.from(new Set([...activeColorLiked, ...activeFitLiked]));
    const combinedDisliked = Array.from(new Set([...activeColorDisliked, ...activeFitDisliked]));
    const noteText = expectationNote.trim() || undefined;

    const payload = {
      sessionId: analyticsTracker.getSessionId(),
      visitorId: analyticsTracker.getVisitorId(),
      customerPhone: customerPhone || analyticsTracker.getCustomerPhone() || undefined,
      customerName: customerName || analyticsTracker.getCustomerInfo()?.name || undefined,
      employeeCode: analyticsTracker.getCustomerInfo()?.employee_code || undefined,
      mode,
      productName: selectedSofa?.name,
      productSku: selectedSofa?.selectedVariant?.sku || selectedSofa?.sku,
      satisfied: overallRating > 0 ? overallRating >= 4 : undefined,
      colorRating: colorRating > 0 ? colorRating : undefined,
      fitRating: fitRating > 0 ? fitRating : undefined,
      imageRating: overallRating > 0 ? overallRating : undefined,
      staffRating: staffRating > 0 ? staffRating : undefined,
      staffAssisted: staffRating > 0 ? staffRating >= 4 : undefined,
      colorLikedTags: activeColorLiked,
      colorDislikedTags: activeColorDisliked,
      fitLikedTags: activeFitLiked,
      fitDislikedTags: activeFitDisliked,
      likedTags: combinedLiked,
      issueTags: combinedDisliked,
      featureRequestNote: noteText,
      reviewText: noteText,
      isMock: Boolean(result?.isMock)
    };

    try {
      if (typeof window !== 'undefined') {
        const existingRaw = localStorage.getItem('wakefit_customer_feedback');
        const existing = existingRaw ? JSON.parse(existingRaw) : [];
        existing.unshift({
          ...payload,
          session_id: payload.sessionId,
          visitor_id: payload.visitorId,
          customer_phone: payload.customerPhone,
          customer_name: payload.customerName,
          employee_code: payload.employeeCode,
          product_name: payload.productName,
          product_sku: payload.productSku,
          color_rating: payload.colorRating ?? null,
          fit_rating: payload.fitRating ?? null,
          image_rating: payload.imageRating ?? null,
          staff_rating: payload.staffRating ?? null,
          staff_assisted: typeof payload.staffAssisted === 'boolean' ? payload.staffAssisted : null,
          color_liked_tags: payload.colorLikedTags,
          color_disliked_tags: payload.colorDislikedTags,
          fit_liked_tags: payload.fitLikedTags,
          fit_disliked_tags: payload.fitDislikedTags,
          liked_tags: payload.likedTags,
          issue_tags: payload.issueTags,
          feature_request_note: payload.featureRequestNote ?? null,
          review_text: payload.reviewText ?? null,
          created_at: new Date().toISOString()
        });
        localStorage.setItem('wakefit_customer_feedback', JSON.stringify(existing.slice(0, 100)));
      }
    } catch { }

    let apiSucceeded = false;
    try {
      const fbRes = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      apiSucceeded = fbRes.ok;
    } catch { }

    if (!apiSucceeded) {
      try {
        analyticsTracker.trackEvent('customer_review_submitted', 'feedback', selectedSofa?.name || mode, {
          satisfied: payload.satisfied ?? null,
          color_rating: payload.colorRating ?? null,
          fit_rating: payload.fitRating ?? null,
          image_rating: payload.imageRating ?? null,
          staff_rating: payload.staffRating ?? null,
          staff_assisted: payload.staffAssisted ?? null,
          color_liked_tags: payload.colorLikedTags,
          color_disliked_tags: payload.colorDislikedTags,
          fit_liked_tags: payload.fitLikedTags,
          fit_disliked_tags: payload.fitDislikedTags,
          liked_tags: payload.likedTags,
          issue_tags: payload.issueTags,
          feature_request_note: payload.featureRequestNote ?? null,
          review_text: payload.reviewText ?? null
        });
      } catch { }
    }

    setIsSubmittingFeedback(false);
    setFeedbackStatus('submitted');
  };

  const handleBackToSofaSelector = () => {
    setActiveStep(2);
    setViewResultDirectly(false);
    const el = document.getElementById('studio');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    <div className="w-full max-w-6xl mx-auto hairline-card p-3.5 sm:p-5 bg-white space-y-3.5 shadow-sm pb-20 lg:pb-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-[#ebebeb] pb-3">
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

      {/* Aesthetic Decor Enhancement Banner (Compact single strip) */}
      <div className="px-3 py-2 rounded-lg bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between gap-2 text-xs text-emerald-900">
        <div className="flex items-center gap-2 min-w-0">
          <Wand2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="truncate text-[11px] sm:text-xs">
            <strong>Interior Harmony:</strong> Staged with matching lighting, floor shadows, and room perspective.
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-1 font-mono text-[10px] text-emerald-700 bg-white/80 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
          <ShieldCheck className="w-3 h-3 text-emerald-600" />
          <span>1:1 True Scale</span>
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
      </div>

      {/* COMPACT 2-COLUMN WORKSPACE BELOW GENERATED IMAGE (Eliminates vertical whitespace & scrolling) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        {/* LEFT COLUMN (7 cols): Satisfaction Feedback + Spatial Fit & Dimensions */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          {/* CUSTOMER FEEDBACK CARD (5 Questions) */}
          <section
            aria-label="Customer Feedback Questions"
            className="w-full"
          >
            {feedbackStatus !== 'submitted' ? (
              <div className="w-full rounded-xl border border-[#E6DFF2] bg-gradient-to-b from-[#FAF8F5] to-white p-3.5 sm:p-4 shadow-2xs space-y-3 animate-in fade-in duration-200">
                <div className="flex items-center gap-2 border-b border-[#EFEAF7] pb-2">
                  <Sparkles className="w-4 h-4 text-[#D24B39] shrink-0" />
                  <h4 className="text-xs sm:text-sm font-bold text-[#241B4C]">
                    Customer Feedback
                  </h4>
                </div>

                {/* 1. Was the color accurate? */}
                <div className="space-y-2 bg-white rounded-lg border border-[#E6DFF2] p-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#241B4C]">
                      1. Was the color accurate?
                    </span>
                    {renderFiveStarPicker(colorRating, setColorRating, 'Rate color accuracy')}
                  </div>

                  {colorRating >= 4 && (
                    <div className="pt-2 border-t border-[#F3EFF9] space-y-1.5">
                      <span className="text-[11px] font-bold text-emerald-800 block">
                        What did you like?
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {COLOR_FEEDBACK_OPTIONS.map((opt) => {
                          const active = colorLikedTags.includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => toggleTagInList(opt, setColorLikedTags)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer ${
                                active
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                  : 'bg-[#FAF8F5] text-[#4A4266] border-[#E6DFF2] hover:border-emerald-500'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {colorRating >= 1 && colorRating <= 3 && (
                    <div className="pt-2 border-t border-[#F3EFF9] space-y-1.5">
                      <span className="text-[11px] font-bold text-[#B93D2D] block">
                        What you didn&apos;t like?
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {COLOR_FEEDBACK_OPTIONS.map((opt) => {
                          const active = colorDislikedTags.includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => toggleTagInList(opt, setColorDislikedTags)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer ${
                                active
                                  ? 'bg-[#D24B39] text-white border-[#D24B39] shadow-2xs'
                                  : 'bg-[#FAF8F5] text-[#4A4266] border-[#E6DFF2] hover:border-[#D24B39]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Was it able to adjust properly as per your requirement? */}
                <div className="space-y-2 bg-white rounded-lg border border-[#E6DFF2] p-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#241B4C]">
                      2. Was it able to adjust properly as per your requirement?
                    </span>
                    {renderFiveStarPicker(fitRating, setFitRating, 'Rate requirement adjustment')}
                  </div>

                  {fitRating >= 4 && (
                    <div className="pt-2 border-t border-[#F3EFF9] space-y-1.5">
                      <span className="text-[11px] font-bold text-emerald-800 block">
                        What did you like?
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {FIT_FEEDBACK_OPTIONS.map((opt) => {
                          const active = fitLikedTags.includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => toggleTagInList(opt, setFitLikedTags)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer ${
                                active
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                  : 'bg-[#FAF8F5] text-[#4A4266] border-[#E6DFF2] hover:border-emerald-500'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {fitRating >= 1 && fitRating <= 3 && (
                    <div className="pt-2 border-t border-[#F3EFF9] space-y-1.5">
                      <span className="text-[11px] font-bold text-[#B93D2D] block">
                        What you didn&apos;t like?
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {FIT_FEEDBACK_OPTIONS.map((opt) => {
                          const active = fitDislikedTags.includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => toggleTagInList(opt, setFitDislikedTags)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer ${
                                active
                                  ? 'bg-[#D24B39] text-white border-[#D24B39] shadow-2xs'
                                  : 'bg-[#FAF8F5] text-[#4A4266] border-[#E6DFF2] hover:border-[#D24B39]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. Was the overall Visualization matched your expectation? */}
                <div className="bg-white rounded-lg border border-[#E6DFF2] p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#241B4C]">
                    3. Was the overall Visualization matched your expectation?
                  </span>
                  {renderFiveStarPicker(overallRating, setOverallRating, 'Rate overall visualization')}
                </div>

                {/* 4. Was staff able to assist you? */}
                <div className="bg-white rounded-lg border border-[#E6DFF2] p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#241B4C]">
                    4. Was staff able to assist you?
                  </span>
                  {renderFiveStarPicker(staffRating, setStaffRating, 'Rate staff assistance')}
                </div>

                {/* 5. What else are you expecting? */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#241B4C] flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#433487]" />
                    <span>5. What else are you expecting?</span>
                  </label>
                  <textarea
                    rows={3}
                    value={expectationNote}
                    onChange={(e) => {
                      setExpectationNote(e.target.value);
                      setFeedbackError(null);
                    }}
                    placeholder="Share any issues faced or additional features/expectations..."
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DFF2] bg-white text-xs text-[#241B4C] placeholder:text-[#8E84AD] focus:outline-none focus:border-[#433487] resize-y"
                  />
                </div>

                {feedbackError && (
                  <p className="text-[11px] text-[#D24B39] font-medium">{feedbackError}</p>
                )}

                <div className="flex justify-end pt-0.5">
                  <button
                    type="button"
                    disabled={isSubmittingFeedback}
                    onClick={handleSubmitRatingsAndReview}
                    className="px-5 py-2 rounded-full text-xs font-bold text-white bg-[#433487] hover:bg-[#332163] transition-all cursor-pointer shadow-xs disabled:opacity-50"
                  >
                    {isSubmittingFeedback ? 'Saving...' : 'Submit Feedback'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 shadow-2xs transition-all animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-emerald-950 flex items-center gap-1.5 flex-wrap">
                        <span>Thank you for your feedback!</span>
                        {colorRating > 0 && (
                          <span className="text-[10px] font-mono bg-white/80 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded">
                            Color: {colorRating}★
                          </span>
                        )}
                        {fitRating > 0 && (
                          <span className="text-[10px] font-mono bg-white/80 text-[#433487] border border-[#DCD2EE] px-1.5 py-0.5 rounded">
                            Adjust: {fitRating}★
                          </span>
                        )}
                        {overallRating > 0 && (
                          <span className="text-[10px] font-mono bg-white/80 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded">
                            Overall: {overallRating}★
                          </span>
                        )}
                        {staffRating > 0 && (
                          <span className="text-[10px] font-mono bg-white/80 text-blue-800 border border-blue-200 px-1.5 py-0.5 rounded">
                            Staff: {staffRating}★
                          </span>
                        )}
                      </h4>
                      <p className="text-[11px] text-emerald-800">
                        All responses have been saved to Wakefit Analytics.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFeedbackStatus('open')}
                    className="text-[11px] font-medium text-emerald-700 hover:text-emerald-950 underline self-end sm:self-auto cursor-pointer shrink-0"
                  >
                    Edit
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* SPATIAL WALL FIT & ARCHITECTURAL DIMENSIONS CARD (Compact) */}
          <div className="w-full flex-1 rounded-xl border border-[#ebebeb] bg-[#fafafa] p-3.5 sm:p-4 transition-all shadow-2xs space-y-2.5 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ebebeb] pb-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
                  <Ruler className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#171717] flex items-center gap-1.5">
                    <span>Spatial Fit &amp; Dimensions</span>
                    <span className="text-[9px] font-mono bg-blue-50 text-blue-700 px-1.5 py-0.2 rounded border border-blue-200 font-semibold">
                      Calibrated
                    </span>
                  </h4>
                  <p className="text-[10px] text-[#8f8f8f]">
                    Ref: existing {isBed ? 'bed height (23.0″)' : 'sofa height (17.5″)'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-pressed={showDimensions}
                aria-label={showDimensions ? 'Hide room dimensions' : 'Show room dimensions'}
                onClick={handleToggleDimensions}
                className="btn-square-sm text-[11px] py-1 px-2.5 touch-manipulation cursor-pointer flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0070f3]"
              >
                <Ruler className="w-3 h-3 text-[#0070f3]" aria-hidden="true" />
                <span>{showDimensions ? 'Hide Dimensions' : 'Show Dimensions'}</span>
              </button>
            </div>

            {/* Compact 4-Metric Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="bg-white p-2.5 rounded-lg border border-[#ebebeb] space-y-0.5">
                <span className="text-[9px] uppercase font-semibold text-[#8f8f8f] tracking-wider block">
                  Wall Width
                </span>
                <div className="font-mono text-sm sm:text-base font-bold text-[#171717]">
                  {activeEstimate.estimatedWallWidthFormatted}
                </div>
                <span className="text-[9px] text-[#8f8f8f] block">
                  {Math.round(activeEstimate.estimatedWallWidthInches)}″ total span
                </span>
              </div>

              <div className="bg-white p-2.5 rounded-lg border border-[#ebebeb] space-y-0.5">
                <span className="text-[9px] uppercase font-semibold text-[#8f8f8f] tracking-wider block">
                  {isBed ? 'Bed Width' : 'Sofa Length'}
                </span>
                <div className={`font-mono text-sm sm:text-base font-bold ${isBed ? 'text-[#433487]' : 'text-[#D24B39]'}`}>
                  {isBed ? parsedFurn.formatted : (parsedFurn.lengthFormatted || parsedFurn.formatted)}
                </div>
                <span className="text-[9px] text-[#8f8f8f] block truncate" title={parsedFurn.fullSpecs || selectedSofa.name}>
                  {selectedSofa.name}
                </span>
              </div>

              <div className="bg-white p-2.5 rounded-lg border border-[#ebebeb] space-y-1">
                <div className="flex items-center justify-between text-[9px] uppercase font-semibold text-[#8f8f8f] tracking-wider">
                  <span>Coverage</span>
                  <span className="font-mono font-bold text-[#171717]">{fit.coveragePct}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#ebebeb] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${fit.fitAssessment === 'tight' ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min(100, fit.coveragePct)}%` }}
                  />
                </div>
                <span className="text-[9px] text-[#8f8f8f] block">
                  Of back wall
                </span>
              </div>

              <div className="bg-white p-2.5 rounded-lg border border-[#ebebeb] space-y-0.5">
                <span className="text-[9px] uppercase font-semibold text-[#8f8f8f] tracking-wider block">
                  Clearance
                </span>
                <div className="font-mono text-sm sm:text-base font-bold text-emerald-600">
                  {fit.totalClearanceFormatted}
                </div>
                <span className="text-[9px] text-[#8f8f8f] block truncate">
                  {fit.leftClearanceFormatted} L • {fit.rightClearanceFormatted} R
                </span>
              </div>
            </div>

            {/* Compact Fit Assessment Note */}
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-blue-50/60 border border-blue-200/60 text-[11px] text-blue-900">
              <Ruler className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>{fit.fitDescription}</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols): Wakefit Product Buy Box & Immediate Export Actions */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-[#ebebeb] bg-[#fafafa] p-3.5 sm:p-4 shadow-2xs space-y-3">
          {/* Top Product + Pricing Block */}
          <div className="space-y-2.5">
            <div className="flex items-start gap-3">
              <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-white border border-[#ebebeb] shrink-0 shadow-2xs">
                <img
                  src={sofaThumbnail}
                  alt={selectedSofa.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=75';
                  }}
                />
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <WakefitLogo variant="dusk-on-light" className="h-4 w-auto" />
                  {selectedSofa.sku && (
                    <span className="font-mono text-[9px] bg-white px-1.5 py-0.5 rounded border border-[#ebebeb] text-[#4d4d4d] truncate">
                      {selectedSofa.sku}
                    </span>
                  )}
                </div>

                <h4 className="text-sm font-bold text-[#171717] truncate">
                  {selectedSofa.name}
                </h4>

                <div className="flex items-baseline flex-wrap gap-1.5">
                  <span className="text-lg sm:text-xl font-extrabold text-[#171717] font-mono tracking-tight">
                    {selectedSofa.price}
                  </span>
                  {discount && (
                    <>
                      <span className="text-xs text-[#8f8f8f] line-through font-mono">
                        {discount.mrp}
                      </span>
                      <span className="text-[9px] font-bold text-white bg-[#D24B39] px-1.5 py-0.2 rounded">
                        {discount.pct}% OFF
                      </span>
                    </>
                  )}
                </div>

                {(() => {
                  const numeric = parseInt((selectedSofa.price || '').replace(/[^0-9]/g, ''), 10);
                  if (!numeric || numeric <= 0) return null;
                  const emi = Math.max(499, Math.round(numeric / 6));
                  return (
                    <p className="text-[10px] text-[#4d4d4d]">
                      No-Cost EMI from <strong className="text-[#171717]">₹{emi.toLocaleString('en-IN')}/mo</strong> • Free Delivery
                    </p>
                  );
                })()}
              </div>
            </div>

            {/* Configured Attributes Strip */}
            <div className="flex flex-wrap items-center gap-1">
              {selectedSofa.selectedVariant?.attributes ? (
                Object.entries(selectedSofa.selectedVariant.attributes).map(([key, val]) => (
                  <span
                    key={key}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-white border border-[#ebebeb] text-[#171717]"
                  >
                    <span className="text-[#8f8f8f]">{key}:</span>
                    <span>{val}</span>
                  </span>
                ))
              ) : (
                <>
                  {selectedSofa.fabric && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-white border border-[#ebebeb] text-[#171717]">
                      <span className="text-[#8f8f8f]">Fabric:</span>
                      <span>{selectedSofa.fabric}</span>
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Primary Conversion & Export Grid */}
          <div className="space-y-2 pt-2 border-t border-[#ebebeb]">
            <div className="grid grid-cols-2 gap-2">
              <a
                href={buyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 sm:col-span-1 text-xs px-4 py-2 rounded-full font-bold flex items-center justify-center gap-1.5 shadow-sm text-white bg-[#433487] hover:bg-[#332163] transition-all"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#F39293]" />
                <span>Buy on Wakefit.co</span>
                <ExternalLink className="w-3 h-3 text-white/70" />
              </a>
              <a
                href="https://www.wakefit.co/furniture-stores"
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 sm:col-span-1 text-xs px-3 py-2 rounded-full font-semibold flex items-center justify-center gap-1.5 bg-white text-[#433487] border border-[#e0d8f9] hover:border-[#433487] hover:bg-[#efecf8] transition-all"
              >
                <span>Try In Store</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="px-3 py-2 rounded-lg text-[11px] font-bold text-white bg-[#171717] hover:bg-black flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Render</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadDimensions}
                disabled={isDownloadingDimensions}
                className="px-3 py-2 rounded-lg text-[11px] font-semibold text-[#171717] bg-white border border-[#ebebeb] hover:border-[#171717] flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                title="Download high-res image with wall & furniture dimensions embedded"
              >
                <Ruler className="w-3.5 h-3.5 text-blue-600" />
                <span>{isDownloadingDimensions ? 'Blueprint...' : 'With Dimensions'}</span>
              </button>

              {customerPhone && (
                <button
                  type="button"
                  onClick={handleSendToWhatsApp}
                  disabled={isSendingWhatsApp}
                  className="px-3 py-2 rounded-lg text-[11px] font-bold text-emerald-950 bg-emerald-50 hover:bg-emerald-100 border border-emerald-400 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isSendingWhatsApp ? 'Sending...' : 'Send WhatsApp'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsLeadModalOpen(true)}
                className={`${customerPhone ? '' : 'col-span-2'} px-3 py-2 rounded-lg text-[11px] font-semibold text-emerald-800 bg-white hover:bg-emerald-50 border border-emerald-300 flex items-center justify-center gap-1.5 cursor-pointer transition-all`}
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Save &amp; Quote</span>
              </button>
            </div>

            <div className="flex items-center justify-between text-[10px] text-[#8f8f8f] pt-1">
              <span className="inline-flex items-center gap-1">
                <Truck className="w-3 h-3 text-emerald-600" />
                Free Assembly
              </span>
              <span className="inline-flex items-center gap-1">
                <Shield className="w-3 h-3 text-emerald-600" />
                3-Yr Warranty
              </span>
              <span className="inline-flex items-center gap-1">
                <RotateCcw className="w-3 h-3 text-emerald-600" />
                10-Day Returns
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* WhatsApp Dispatched Status Alert */}
      {whatsAppSuccessMessage && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-950 flex items-center justify-between gap-2 shadow-2xs animate-in fade-in">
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

      {/* Compact Footer Utility Row */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#ebebeb]">
        <button
          type="button"
          onClick={handleBackToSofaSelector}
          className="btn-square-sm text-xs flex items-center gap-1.5 font-semibold text-[#171717] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>← Back to {itemLabel} Selector</span>
        </button>

        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          className="text-xs text-[#4d4d4d] hover:text-[#171717] flex items-center gap-1.5 cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#0070f3]" />
          <span>Report Issue</span>
        </button>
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
