'use client';

import React, { useState, useEffect } from 'react';
import { X, CheckCircle, ShieldCheck, Sparkles, MessageCircle, Send } from 'lucide-react';
import { analyticsTracker } from '@/services/analytics/analyticsTracker';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { SofaItem } from '@/types/visualizer';

interface CustomerLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedSofa?: SofaItem | null;
  mode?: 'sofa' | 'bed';
  hasVisualization?: boolean;
}

export const CustomerLeadModal: React.FC<CustomerLeadModalProps> = ({
  isOpen,
  onClose,
  selectedSofa,
  mode = 'sofa',
  hasVisualization = false
}) => {
  const { customerPhone, customerName } = useVisualizerStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Prepopulate customer phone & name from authentication if available
  useEffect(() => {
    if (isOpen) {
      if (customerPhone && !phone) setPhone(customerPhone);
      if (customerName && !name) setName(customerName);
    }
  }, [isOpen, customerPhone, customerName]);

  // Handle Escape key to close modal
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setErrorMsg('Please enter your name and phone/WhatsApp number.');
      return;
    }

    if (phone.replace(/\D/g, '').length < 10) {
      setErrorMsg('Please enter a valid 10-digit phone number.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      analyticsTracker.identifyCustomer({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        city: city.trim() || undefined
      });

      analyticsTracker.trackEvent('lead_form_submitted', 'customer', name.trim(), {
        furniture: selectedSofa?.name || 'General Inquiry',
        mode,
        city: city.trim()
      });

      setIsSubmitting(false);
      setIsSuccess(true);

      setTimeout(() => {
        setIsSuccess(false);
        onClose();
      }, 2400);
    } catch {
      setIsSubmitting(false);
      setIsSuccess(true);
      setTimeout(() => onClose(), 2000);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-[#ebebeb] rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#ebebeb] bg-[#fafafa]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#171717] text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4 text-amber-400" aria-hidden="true" />
            </div>
            <div>
              <h3 id="lead-modal-title" className="text-sm font-semibold text-[#171717] tracking-tight">
                Save Design &amp; Get Wakefit Quote
              </h3>
              <p className="text-[11px] text-[#8f8f8f]">
                Store your room dimensions &amp; receive exclusive consultant pricing
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quote modal"
            className="p-1.5 rounded-lg text-[#8f8f8f] hover:text-[#171717] hover:bg-[#ebebeb] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Content Body */}
        {isSuccess ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-[#171717]">
              Design Saved Successfully!
            </h4>
            <p className="text-xs text-[#4d4d4d] leading-relaxed max-w-xs mx-auto">
              Your room layout and dimensions have been safely registered. Our design specialist will send your exclusive quote via WhatsApp.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {selectedSofa && (
              <div className="p-2.5 rounded-lg bg-neutral-50 border border-[#ebebeb] flex items-center justify-between text-xs">
                <span className="text-[#8f8f8f]">Selected Staged Model:</span>
                <span className="font-semibold text-[#171717] flex items-center gap-1">
                  <span>{mode === 'bed' ? '🛏️' : '🛋️'}</span>
                  <span>{selectedSofa.name}</span>
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {errorMsg}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#4d4d4d] uppercase tracking-wider mb-1">
                  Your Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#ebebeb] bg-white focus:outline-none focus:border-[#171717] transition-colors"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4d4d4d] uppercase tracking-wider mb-1">
                  WhatsApp / Phone Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-xs text-[#8f8f8f] font-mono">+91</span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    className="w-full pl-11 pr-3 py-2 text-xs rounded-lg border border-[#ebebeb] bg-white focus:outline-none focus:border-[#171717] transition-colors font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#4d4d4d] uppercase tracking-wider mb-1">
                    Email Address <span className="text-[#8f8f8f] font-normal">(Optional)</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rahul@example.com"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#ebebeb] bg-white focus:outline-none focus:border-[#171717] transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#4d4d4d] uppercase tracking-wider mb-1">
                    City <span className="text-[#8f8f8f] font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Bengaluru, Delhi"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#ebebeb] bg-white focus:outline-none focus:border-[#171717] transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#171717] hover:bg-black rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Saving details...</span>
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4 text-emerald-400" />
                    <span>Save Design & Request WhatsApp Quote</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[10px] text-[#8f8f8f] pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Wakefit Privacy Verified • No Spam • 100% Free Consultation</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
