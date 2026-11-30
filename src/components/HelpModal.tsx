'use client';

import React, { useState, useEffect } from 'react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import {
  X,
  HelpCircle,
  Mail,
  Copy,
  Check,
  Download,
  ExternalLink,
  Armchair,
  Bed,
  Image as ImageIcon,
  Sparkles,
  CheckCircle2
} from 'lucide-react';

export const HelpModal: React.FC = () => {
  const {
    isHelpOpen,
    setHelpOpen,
    mode,
    roomImage,
    selectedSofa,
    customSofaImage,
    alignment,
    dimensionEstimate,
    result
  } = useVisualizerStore();

  const isBed = mode === 'bed';
  const RECIPIENT_EMAIL = 'ext_kshitij.s@ext.wakefit.co';

  // Subject options required by user
  type SubjectOption = 'Issue in Sofa Visualizer' | 'Issue in Bed Visualizer';
  const [selectedSubject, setSelectedSubject] = useState<SubjectOption>(
    isBed ? 'Issue in Bed Visualizer' : 'Issue in Sofa Visualizer'
  );

  // Sync subject default with current mode when modal opens
  useEffect(() => {
    if (isHelpOpen) {
      setSelectedSubject(isBed ? 'Issue in Bed Visualizer' : 'Issue in Sofa Visualizer');
    }
  }, [isHelpOpen, isBed]);

  // Form states
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [issueCategory, setIssueCategory] = useState<string>('Quality / AI Output');
  const [issueDescription, setIssueDescription] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);

  // Handle Escape key to close modal
  useEffect(() => {
    if (!isHelpOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHelpOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isHelpOpen, setHelpOpen]);

  if (!isHelpOpen) return null;

  // Resolved furniture details
  const furnitureName = selectedSofa?.name || (isBed ? 'Custom Reference Bed' : 'Custom Reference Sofa');
  const furnitureVariant = selectedSofa?.selectedVariant?.dimensions || selectedSofa?.dimensions || 'Standard';
  const furnitureFabric = selectedSofa?.selectedVariant?.attributes?.fabric || selectedSofa?.fabric || 'Default Fabric';
  const furnitureColor = selectedSofa?.selectedVariant?.attributes?.color || selectedSofa?.colors?.[0] || 'Default Color';
  const furnitureSku = selectedSofa?.selectedVariant?.sku || selectedSofa?.sku || 'N/A';
  const furnitureUrl = selectedSofa?.selectedVariant?.product_url || selectedSofa?.selectedVariant?.product_link || selectedSofa?.product_url || selectedSofa?.product_link || '';
  const furnitureImageUrl = selectedSofa?.selectedVariant?.cutoutImage || selectedSofa?.imageUrl || customSofaImage || '';

  // Has images flags
  const hasRoom = !!roomImage?.dataUrl;
  const hasFurniture = !!furnitureImageUrl;
  const hasResult = !!result?.resultImageUrl;

  // Build clean formatted email body
  const buildEmailBody = () => {
    return `Hello Kshitij,

I am writing regarding an issue in the Wakefit Visualizer.

--- ISSUE DETAILS ---
Subject: ${selectedSubject}
Category: ${issueCategory}
Customer Name: ${customerName.trim() || 'Not specified'}
Contact Email / Phone: ${customerContact.trim() || 'Not specified'}

Description:
${issueDescription.trim() || 'No additional description provided.'}

--- VISUALIZER SESSION STATE ---
- Visualizer Mode: ${selectedSubject.includes('Bed') ? 'Bed Visualizer (Sleep Sanctuary)' : 'Sofa Visualizer (Living Room Lounge)'}
- Room Alignment: ${alignment.toUpperCase()}
- Estimated Wall Width: ${dimensionEstimate ? `${dimensionEstimate.estimatedWallWidthFormatted} (${Math.round(dimensionEstimate.estimatedWallWidthInches)}″, Reference: ${dimensionEstimate.referenceHeightInches}″)` : 'N/A'}
- Selected Product: ${furnitureName} (${furnitureVariant})
- Fabric & Color: ${furnitureFabric} | ${furnitureColor}
- SKU Code: ${furnitureSku}
${furnitureUrl ? `- Product Link: ${furnitureUrl}` : ''}
${furnitureImageUrl && !furnitureImageUrl.startsWith('data:') ? `- Furniture Image URL: ${furnitureImageUrl}` : ''}

--- AUTO-INCLUDED IMAGES ---
1. Customer Room Photo: ${hasRoom ? `Included (${roomImage?.width || 'auto'}x${roomImage?.height || 'auto'}${roomImage?.roomColor ? `, Wall: ${roomImage.roomColor.name}` : ''}${roomImage?.floorColor ? `, Floor: ${roomImage.floorColor.name}` : ''})` : 'None uploaded'}
2. Selected Furniture Reference: ${hasFurniture ? `Included (${furnitureName} - ${furnitureSku})` : 'None selected'}
3. AI Generated Visualizer Image: ${hasResult ? `Included (Generated in ${result?.executionTimeMs ? (result.executionTimeMs / 1000).toFixed(1) + 's' : 'N/A'})` : 'Not yet generated'}

${hasRoom || hasResult ? '(Note: Local images have been downloaded to the customer device for direct attachment to this mail.)' : ''}

--- DIAGNOSTICS ---
- URL: ${typeof window !== 'undefined' ? window.location.href : 'https://wakefit-visualizer.pages.dev'}
- Browser: ${typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown'}
- Timestamp: ${new Date().toISOString()}
`;
  };

  // Helper to trigger image downloads so customer can easily attach them
  const triggerImageDownloads = () => {
    let count = 0;
    if (roomImage?.dataUrl) {
      downloadFile(roomImage.dataUrl, `1_room_photo_${Date.now()}.jpg`);
      count++;
    }
    if (customSofaImage) {
      downloadFile(customSofaImage, `2_custom_furniture_${Date.now()}.jpg`);
      count++;
    }
    if (result?.resultImageUrl && result.resultImageUrl.startsWith('data:')) {
      downloadFile(result.resultImageUrl, `3_ai_generated_result_${Date.now()}.png`);
      count++;
    }
    return count;
  };

  const downloadFile = (dataUrlOrHref: string, filename: string) => {
    try {
      const a = document.createElement('a');
      a.href = dataUrlOrHref;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {
      console.warn('Download error:', e);
    }
  };

  // 1. Send via Mailto (Default Mail Client)
  const handleSendMailto = async () => {
    triggerImageDownloads();
    const body = buildEmailBody();
    const mailtoUrl = `mailto:${RECIPIENT_EMAIL}?subject=${encodeURIComponent(selectedSubject)}&body=${encodeURIComponent(body)}`;

    // Optional background log to /api/support
    try {
      await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient: RECIPIENT_EMAIL,
          subject: selectedSubject,
          customerName,
          customerEmail: customerContact,
          description: issueDescription,
          mode,
          alignment,
          selectedItem: selectedSofa,
          hasRoomImage: hasRoom,
          hasResultImage: hasResult
        })
      });
    } catch {
      // Non-blocking
    }

    setSubmittedSuccess(true);
    window.location.href = mailtoUrl;
  };

  // 2. Open via Gmail Web
  const handleOpenGmail = () => {
    triggerImageDownloads();
    const body = buildEmailBody();
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(RECIPIENT_EMAIL)}&su=${encodeURIComponent(selectedSubject)}&body=${encodeURIComponent(body)}`;
    window.open(gmailUrl, '_blank', 'noopener,noreferrer');
    setSubmittedSuccess(true);
  };

  // 3. Open via Outlook Web
  const handleOpenOutlook = () => {
    triggerImageDownloads();
    const body = buildEmailBody();
    const outlookUrl = `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(RECIPIENT_EMAIL)}&subject=${encodeURIComponent(selectedSubject)}&body=${encodeURIComponent(body)}`;
    window.open(outlookUrl, '_blank', 'noopener,noreferrer');
    setSubmittedSuccess(true);
  };

  // Copy email recipient
  const handleCopyEmail = () => {
    navigator.clipboard.writeText(RECIPIENT_EMAIL);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  // Copy full report
  const handleCopyReport = () => {
    navigator.clipboard.writeText(buildEmailBody());
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto"
      onClick={() => setHelpOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl border border-[#ebebeb] shadow-2xl p-5 sm:p-6 relative my-auto animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Top Header */}
        <div className="flex items-start justify-between pb-3.5 border-b border-[#ebebeb]">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-xs ${
              selectedSubject.includes('Bed') ? 'bg-[#1e1b4b]' : 'bg-[#171717]'
            }`}>
              <HelpCircle className="w-5 h-5 text-amber-300" aria-hidden="true" />
            </div>
            <div>
              <h2 id="help-modal-title" className="text-base sm:text-lg font-semibold text-[#171717] tracking-tight flex items-center gap-2">
                <span>Help &amp; Support</span>
                <span className="text-[10px] font-mono bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full font-bold">
                  DIRECT ASSISTANCE
                </span>
              </h2>
              <div className="flex items-center gap-1.5 text-xs text-[#8f8f8f] mt-0.5">
                <span>Mail directly to:</span>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="font-mono text-xs font-semibold text-[#171717] hover:text-[#0070f3] flex items-center gap-1 bg-[#f2f2f2] px-2 py-0.5 rounded border border-[#ebebeb] transition-colors cursor-pointer"
                  title="Click to copy email address"
                >
                  <span>{RECIPIENT_EMAIL}</span>
                  {copiedEmail ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-[#8f8f8f]" />}
                </button>
              </div>
            </div>
          </div>

          <button
            onClick={() => setHelpOpen(false)}
            className="p-1.5 rounded-lg text-[#8f8f8f] hover:text-[#171717] hover:bg-[#fafafa] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="overflow-y-auto pr-1 py-4 space-y-4 text-xs">
          
          {/* SUBJECT SELECTION: The 2 user-specified options */}
          <div>
            <label className="block text-xs font-semibold text-[#171717] mb-1.5">
              Select Email Subject <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              
              {/* Option 1: Issue in Sofa Visualizer */}
              <button
                type="button"
                onClick={() => setSelectedSubject('Issue in Sofa Visualizer')}
                className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                  selectedSubject === 'Issue in Sofa Visualizer'
                    ? 'border-[#171717] bg-[#fafafa] ring-2 ring-[#171717]/10 shadow-xs'
                    : 'border-[#ebebeb] hover:border-[#d4d4d4] bg-white'
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  selectedSubject === 'Issue in Sofa Visualizer' ? 'bg-[#171717] text-white' : 'bg-[#f2f2f2] text-[#4d4d4d]'
                }`}>
                  <Armchair className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-xs text-[#171717]">Issue in Sofa Visualizer</div>
                  <div className="text-[10px] text-[#8f8f8f]">Living Room Lounge issues</div>
                </div>
                {selectedSubject === 'Issue in Sofa Visualizer' && (
                  <CheckCircle2 className="w-4 h-4 text-[#171717] shrink-0" />
                )}
              </button>

              {/* Option 2: Issue in Bed Visualizer */}
              <button
                type="button"
                onClick={() => setSelectedSubject('Issue in Bed Visualizer')}
                className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                  selectedSubject === 'Issue in Bed Visualizer'
                    ? 'border-indigo-600 bg-indigo-50/30 ring-2 ring-indigo-500/10 shadow-xs'
                    : 'border-[#ebebeb] hover:border-[#d4d4d4] bg-white'
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  selectedSubject === 'Issue in Bed Visualizer' ? 'bg-[#1e1b4b] text-white' : 'bg-[#f2f2f2] text-[#4d4d4d]'
                }`}>
                  <Bed className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-xs text-[#171717]">Issue in Bed Visualizer</div>
                  <div className="text-[10px] text-[#8f8f8f]">Bedroom Sanctuary issues</div>
                </div>
                {selectedSubject === 'Issue in Bed Visualizer' && (
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                )}
              </button>

            </div>
          </div>

          {/* AUTO-INCLUDED IMAGES & CONTEXT PREVIEW */}
          <div className="p-3.5 bg-[#fafafa] rounded-xl border border-[#ebebeb] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[11px] uppercase tracking-wider text-[#171717] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Auto-Included Images & Session Data
              </span>
              <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Auto-Attached
              </span>
            </div>
            <p className="text-[11px] text-[#4d4d4d] leading-relaxed">
              The visualizer will automatically include your room photo, chosen furniture item, and any AI generated image directly in the mail.
            </p>

            {/* Image Preview Grid */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              {/* Image 1: Room */}
              <div className="bg-white rounded-lg p-2 border border-[#ebebeb] flex flex-col justify-between">
                <span className="text-[10px] font-medium text-[#8f8f8f] mb-1 block">1. Room Photo</span>
                {hasRoom ? (
                  <div className="w-full h-16 rounded overflow-hidden bg-[#f2f2f2] border border-[#ebebeb] relative">
                    <img src={roomImage.dataUrl} alt="Room" className="w-full h-full object-cover" />
                    <span className="absolute bottom-1 right-1 bg-black/70 text-white text-[8px] px-1 rounded font-mono">
                      {roomImage.width && roomImage.height ? `${roomImage.width}x${roomImage.height}` : 'Ready'}
                    </span>
                  </div>
                ) : (
                  <div className="w-full h-16 rounded bg-[#f2f2f2] border border-dashed border-[#d4d4d4] flex flex-col items-center justify-center text-[10px] text-[#8f8f8f] text-center p-1">
                    <ImageIcon className="w-4 h-4 text-[#a1a1a1] mb-0.5" />
                    <span>No photo yet</span>
                  </div>
                )}
                <span className="text-[9px] text-[#8f8f8f] mt-1 truncate">
                  {hasRoom ? (roomImage.name || 'Uploaded Room') : 'Upload room in Stage 01'}
                </span>
              </div>

              {/* Image 2: Furniture Reference */}
              <div className="bg-white rounded-lg p-2 border border-[#ebebeb] flex flex-col justify-between">
                <span className="text-[10px] font-medium text-[#8f8f8f] mb-1 block">2. {isBed ? 'Bed' : 'Sofa'} Reference</span>
                {hasFurniture ? (
                  <div className="w-full h-16 rounded overflow-hidden bg-[#f2f2f2] border border-[#ebebeb] relative">
                    <img src={furnitureImageUrl} alt="Furniture" className="w-full h-full object-contain p-0.5" />
                    <span className="absolute bottom-1 right-1 bg-black/70 text-white text-[8px] px-1 rounded font-mono truncate max-w-[85%]">
                      {furnitureSku !== 'N/A' ? furnitureSku : 'Custom'}
                    </span>
                  </div>
                ) : (
                  <div className="w-full h-16 rounded bg-[#f2f2f2] border border-dashed border-[#d4d4d4] flex flex-col items-center justify-center text-[10px] text-[#8f8f8f] text-center p-1">
                    <ImageIcon className="w-4 h-4 text-[#a1a1a1] mb-0.5" />
                    <span>No item yet</span>
                  </div>
                )}
                <span className="text-[9px] text-[#8f8f8f] mt-1 truncate font-medium text-[#171717]">
                  {furnitureName}
                </span>
              </div>

              {/* Image 3: Generated Result */}
              <div className="bg-white rounded-lg p-2 border border-[#ebebeb] flex flex-col justify-between">
                <span className="text-[10px] font-medium text-[#8f8f8f] mb-1 block">3. Generated Output</span>
                {hasResult ? (
                  <div className="w-full h-16 rounded overflow-hidden bg-[#f2f2f2] border border-[#ebebeb] relative ring-1 ring-emerald-500/50">
                    <img src={result.resultImageUrl} alt="Generated AI Output" className="w-full h-full object-cover" />
                    <span className="absolute bottom-1 right-1 bg-emerald-600 text-white text-[8px] px-1 rounded font-mono">
                      AI Generated
                    </span>
                  </div>
                ) : (
                  <div className="w-full h-16 rounded bg-[#f2f2f2] border border-dashed border-[#d4d4d4] flex flex-col items-center justify-center text-[10px] text-[#8f8f8f] text-center p-1">
                    <Sparkles className="w-4 h-4 text-[#a1a1a1] mb-0.5" />
                    <span>Not generated</span>
                  </div>
                )}
                <span className="text-[9px] text-[#8f8f8f] mt-1 truncate">
                  {hasResult ? 'Output Included' : 'Run visualizer first'}
                </span>
              </div>
            </div>

            {/* Quick action to download the image bundle */}
            {(hasRoom || hasResult) && (
              <div className="pt-1 flex items-center justify-between text-[11px]">
                <span className="text-[#8f8f8f]">Images auto-package when you click Send:</span>
                <button
                  type="button"
                  onClick={triggerImageDownloads}
                  className="inline-flex items-center gap-1 text-[#0070f3] hover:underline cursor-pointer font-medium"
                >
                  <Download className="w-3 h-3" />
                  <span>Download Images Now</span>
                </button>
              </div>
            )}
          </div>

          {/* Customer Feedback Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">
                Your Name <span className="text-[#8f8f8f] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">
                Your Email or Phone <span className="text-[#8f8f8f] font-normal">(For follow-up)</span>
              </label>
              <input
                type="text"
                value={customerContact}
                onChange={(e) => setCustomerContact(e.target.value)}
                placeholder="e.g. customer@example.com / 9876543210"
                className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#171717] mb-1">
              Issue Category
            </label>
            <select
              value={issueCategory}
              onChange={(e) => setIssueCategory(e.target.value)}
              className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
            >
              <option value="Quality / AI Output">Image Quality / Realism / Proportions</option>
              <option value="Alignment / Placement">Furniture Alignment / Placement on Floor</option>
              <option value="Generation Failed / Slow">Generation Failed / Timeout / Error Message</option>
              <option value="Furniture Missing / Database">Missing Sofa or Bed Model / Color Variant</option>
              <option value="General Feedback">Feature Request / General Feedback</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#171717] mb-1">
              Describe the Issue <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={issueDescription}
              onChange={(e) => setIssueDescription(e.target.value)}
              placeholder="Please describe what happened, what looked off, or any error message you encountered..."
              className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717] leading-relaxed"
              required
            />
          </div>

          {submittedSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-800 text-xs animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Email client launched! Your issue report and images have been prepared for <strong>{RECIPIENT_EMAIL}</strong>.</span>
            </div>
          )}

        </div>

        {/* Modal Action Buttons Footer */}
        <div className="pt-3.5 border-t border-[#ebebeb] space-y-2.5">
          {/* Main Send Button */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={handleCopyReport}
              className="px-3.5 py-2 text-xs font-medium text-[#4d4d4d] hover:text-[#171717] bg-[#f2f2f2] hover:bg-[#ebebeb] rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              title="Copy the complete text report to clipboard"
            >
              {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedReport ? 'Report Copied!' : 'Copy Report Text'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="px-3.5 py-2 text-xs text-[#8f8f8f] hover:text-[#171717] hover:bg-[#fafafa] rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSendMailto}
                className="flex-1 sm:flex-none px-5 py-2 bg-[#171717] hover:bg-black text-white text-xs font-medium rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Send Email Directly</span>
              </button>
            </div>
          </div>

          {/* Quick Webmail Launchers */}
          <div className="flex items-center justify-center gap-3 pt-1 text-[11px] text-[#8f8f8f]">
            <span>Or open directly with:</span>
            <button
              type="button"
              onClick={handleOpenGmail}
              className="text-[#0070f3] hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Gmail Web</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={handleOpenOutlook}
              className="text-[#0070f3] hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Outlook 365 Web</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export const FloatingHelpButton: React.FC = () => {
  const { setHelpOpen, mode, activeStep, roomImage, selectedSofa } = useVisualizerStore();
  const isBed = mode === 'bed';
  const hasFloatingActionBar = activeStep === 2 && !!roomImage && !!selectedSofa;

  return (
    <aside
      aria-label="Help and Support"
      className={`fixed right-3 sm:right-5 z-30 transition-all duration-300 animate-in fade-in ${
        hasFloatingActionBar ? 'bottom-20 lg:bottom-5' : 'bottom-4 sm:bottom-5'
      }`}
    >
      <button
        onClick={() => setHelpOpen(true)}
        className="flex items-center gap-2 px-3 py-2 sm:px-3.5 sm:py-2 bg-white/95 hover:bg-white text-[#171717] border border-[#d4d4d4] hover:border-[#171717] rounded-full shadow-md hover:shadow-lg transition-all text-xs font-medium cursor-pointer backdrop-blur-xs group touch-manipulation min-h-[38px]"
        title="Need help or have an issue? Contact support"
      >
        <span className={`w-2 h-2 rounded-full ${isBed ? 'bg-indigo-500' : 'bg-amber-500'} animate-pulse`} />
        <HelpCircle className="w-3.5 h-3.5 text-[#0070f3]" />
        <span className="font-semibold text-xs hidden xs:inline">Help & Support</span>
        <span className="font-semibold text-xs xs:hidden">Help</span>
      </button>
    </aside>
  );
};
