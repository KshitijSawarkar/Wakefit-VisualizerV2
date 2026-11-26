'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Smartphone,
  CheckCircle,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Lock,
  User,
  X
} from 'lucide-react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { analyticsTracker } from '@/services/analytics/analyticsTracker';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export const CustomerAuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    setAuthModalOpen,
    isAuthenticated,
    customerPhone: activePhone,
    customerName: activeName,
    setCustomerAuth,
    mode
  } = useVisualizerStore();

  const [step, setStep] = useState<'phone' | 'otp' | 'success'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [countdown, setCountdown] = useState(30);
  const [canResend, setCanResend] = useState(false);

  const isBed = mode === 'bed';
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Focus input when opened
  useEffect(() => {
    if (isAuthModalOpen) {
      if (step === 'phone') {
        setTimeout(() => phoneInputRef.current?.focus(), 150);
      } else if (step === 'otp') {
        setTimeout(() => otpInputRefs.current[0]?.focus(), 150);
      }
    }
  }, [isAuthModalOpen, step]);

  // Handle ESC key to dismiss (only if already authenticated)
  useEffect(() => {
    if (!isAuthModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isAuthenticated) {
        setAuthModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthModalOpen, setAuthModalOpen, isAuthenticated]);

  // Resend Countdown Timer
  useEffect(() => {
    if (step !== 'otp') return;
    setCountdown(30);
    setCanResend(false);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [step]);

  // Pre-fill existing data if already authenticated or partially saved
  useEffect(() => {
    if (activePhone) {
      setPhoneNumber(activePhone);
    }
    if (activeName) {
      setCustomerName(activeName);
    }
  }, [activePhone, activeName]);

  if (!isAuthModalOpen) return null;

  // Format 10 digits as "98765 43210"
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (raw.length <= 10) {
      setPhoneNumber(raw);
      setErrorMessage('');
    }
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = phoneNumber.replace(/\D/g, '');
    if (clean.length !== 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number.');
      phoneInputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    // Simulate OTP sending to customer phone
    setTimeout(() => {
      setIsSubmitting(false);
      setStep('otp');
      setOtp(['', '', '', '']);
      analyticsTracker.trackEvent('auth_otp_requested', 'auth', clean, {
        name: customerName.trim() || undefined
      });
    }, 600);
  };

  const handleOtpChange = (index: number, val: string) => {
    const digit = val.replace(/\D/g, '').slice(-1);
    const updated = [...otp];
    updated[index] = digit;
    setOtp(updated);
    setErrorMessage('');

    // Auto-advance to next input
    if (digit && index < 3) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (!pasted) return;

    const updated = ['', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      updated[i] = pasted[i];
    }
    setOtp(updated);
    const targetIdx = Math.min(pasted.length, 3);
    otpInputRefs.current[targetIdx]?.focus();
  };

  const handleQuickFillDemoOtp = () => {
    setOtp(['1', '2', '3', '4']);
    setErrorMessage('');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const entered = otp.join('');
    if (entered.length !== 4) {
      setErrorMessage('Please enter the 4-digit verification code.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    // Verification check: accept '1234' or any 4-digit demo input
    setTimeout(() => {
      setIsSubmitting(false);
      setStep('success');

      const cleanPhone = phoneNumber.replace(/\D/g, '');
      const cleanName = customerName.trim();

      // Store in Zustand + persistent storage + identify in AnalyticsTracker
      setCustomerAuth(cleanPhone, cleanName || undefined);
      analyticsTracker.trackEvent('auth_verified_success', 'auth', cleanPhone, {
        name: cleanName
      });

      // Direct write to Supabase database so all devices and admin portal see this customer instantly
      if (isSupabaseConfigured && supabase) {
        Promise.resolve(
          supabase.from('customer_sessions').upsert({
            session_id: analyticsTracker.getSessionId(),
            visitor_id: analyticsTracker.getVisitorId(),
            customer_phone: cleanPhone,
            customer_name: cleanName || 'Wakefit Customer',
            last_active_at: new Date().toISOString()
          }, { onConflict: 'session_id' })
        ).catch(() => {});
      }

      setTimeout(() => {
        setStep('phone');
        setAuthModalOpen(false);
      }, 1400);
    }, 700);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={() => {
        if (isAuthenticated) {
          setAuthModalOpen(false);
        }
      }}
    >
      <div
        className="w-full max-w-md bg-white border border-[#ebebeb] rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Stripe */}
        <div
          className={`h-1.5 w-full ${isBed
              ? 'bg-gradient-to-r from-[#502880] to-[#7c3aed]'
              : 'bg-gradient-to-r from-[#ea580c] to-[#f97316]'
            }`}
        />

        {/* Close Button - ONLY present when already authenticated */}
        {isAuthenticated && (
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-[#8f8f8f] hover:text-[#171717] hover:bg-[#f2f2f2] transition-colors cursor-pointer"
            aria-label="Close authentication modal"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="p-6 sm:p-7">
          {/* STEP 1: PHONE NUMBER INPUT */}
          {step === 'phone' && (
            <form onSubmit={handleSendOtp} className="space-y-5">
              {/* Header */}
              <div className="space-y-1.5 text-left">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-mono text-amber-900 mb-1 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  <span>Compulsory Verification to Use Studio</span>
                </div>
                <h3 id="auth-modal-title" className="text-xl font-bold text-[#171717] tracking-tight">
                  Mobile Number Required
                </h3>
                <p className="text-xs text-[#8f8f8f] leading-relaxed">
                  Taking your mobile number is mandatory to use the Wakefit AI Studio. Please enter and verify your number to unlock the visualizer.
                </p>
              </div>

              {/* Mobile Number Input */}
              <div className="space-y-1.5 text-left">
                <label htmlFor="customer-mobile" className="block text-xs font-semibold text-[#171717]">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center rounded-lg border border-[#ebebeb] bg-[#fafafa] focus-within:bg-white focus-within:border-[#171717] focus-within:ring-2 focus-within:ring-[#171717]/10 transition-all overflow-hidden">
                  <div className="px-3 py-2.5 bg-[#f5f5f5] border-r border-[#ebebeb] flex items-center gap-1.5 text-xs font-medium text-[#4d4d4d] select-none">
                    <span>🇮🇳</span>
                    <span className="font-mono font-semibold">+91</span>
                  </div>
                  <input
                    ref={phoneInputRef}
                    id="customer-mobile"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={phoneNumber}
                    onChange={handlePhoneChange}
                    placeholder="98765 43210"
                    maxLength={10}
                    className="w-full px-3 py-2.5 text-sm font-mono text-[#171717] bg-transparent outline-none tracking-wider placeholder:text-[#a1a1a1]"
                    required
                  />
                </div>
                <span className="text-[10px] text-[#8f8f8f] block">
                  10-digit Indian mobile number for order & design identification
                </span>
              </div>

              {/* Optional Name Input */}
              <div className="space-y-1.5 text-left">
                <label htmlFor="customer-name" className="block text-xs font-semibold text-[#171717]">
                  Full Name <span className="text-[10px] text-[#8f8f8f] font-normal">(Optional)</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#8f8f8f] absolute left-3 top-3 pointer-events-none" />
                  <input
                    id="customer-name"
                    type="text"
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full pl-9 pr-3 py-2 text-sm text-[#171717] bg-[#fafafa] focus:bg-white border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#171717] focus:ring-2 focus:ring-[#171717]/10 transition-all"
                  />
                </div>
              </div>

              {/* Error Alert */}
              {errorMessage && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 animate-in fade-in">
                  {errorMessage}
                </div>
              )}

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isSubmitting || phoneNumber.length < 10}
                className="w-full py-2.5 px-4 rounded-lg bg-[#171717] hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xs touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Sending Code...</span>
                  </>
                ) : (
                  <>
                    <span>Continue with Mobile</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>

              <p className="text-[10px] text-center text-[#8f8f8f] leading-normal">
                By verifying your mobile, you authorize Wakefit to store your design preferences and track spatial simulation requests.
              </p>
            </form>
          )}

          {/* STEP 2: OTP VERIFICATION */}
          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              {/* Header */}
              <div className="space-y-1.5 text-left">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#fafafa] border border-[#ebebeb] text-[11px] font-mono text-[#4d4d4d] mb-1">
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                  <span>One-Time Password</span>
                </div>
                <h3 className="text-xl font-bold text-[#171717] tracking-tight">
                  Enter Verification Code
                </h3>
                <p className="text-xs text-[#8f8f8f]">
                  We sent a 4-digit code to{' '}
                  <span className="font-mono font-semibold text-[#171717]">
                    +91 {phoneNumber.slice(0, 5)} {phoneNumber.slice(5)}
                  </span>
                  .{' '}
                  <button
                    type="button"
                    onClick={() => setStep('phone')}
                    className="text-[#0070f3] hover:underline font-semibold ml-1 cursor-pointer"
                  >
                    Edit
                  </button>
                </p>
              </div>

              {/* 4-Digit OTP Boxes */}
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-3">
                  {[0, 1, 2, 3].map((idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpInputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={otp[idx]}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      onPaste={idx === 0 ? handleOtpPaste : undefined}
                      className="w-12 h-14 text-center text-xl font-mono font-bold bg-[#fafafa] focus:bg-white border border-[#ebebeb] focus:border-[#171717] focus:ring-2 focus:ring-[#171717]/15 rounded-xl outline-none transition-all"
                    />
                  ))}
                </div>

                {/* Instant Demo Fill Helper */}
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleQuickFillDemoOtp}
                    className="text-[11px] font-mono text-[#4d4d4d] hover:text-[#171717] bg-[#f5f5f5] hover:bg-[#ebebeb] px-2.5 py-1 rounded-md border border-[#ebebeb] transition-all cursor-pointer flex items-center gap-1.5"
                    title="Fill test OTP 1234 instantly"
                  >
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    <span>Auto-Fill Demo Code (1234)</span>
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {errorMessage && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 animate-in fade-in">
                  {errorMessage}
                </div>
              )}

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isSubmitting || otp.join('').length < 4}
                className="w-full py-2.5 px-4 rounded-lg bg-[#171717] hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xs touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Verify & Unlock Studio</span>
                  </>
                )}
              </button>

              {/* Resend Link */}
              <div className="text-center text-xs text-[#8f8f8f]">
                {canResend ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCountdown(30);
                      setCanResend(false);
                      setOtp(['', '', '', '']);
                      analyticsTracker.trackEvent('auth_otp_resend', 'auth', phoneNumber);
                    }}
                    className="text-[#0070f3] hover:underline font-semibold cursor-pointer"
                  >
                    Resend Code
                  </button>
                ) : (
                  <span>Resend code in {countdown}s</span>
                )}
              </div>
            </form>
          )}

          {/* STEP 3: SUCCESS STATE */}
          {step === 'success' && (
            <div className="py-6 space-y-4 text-center animate-in zoom-in-95 duration-200">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle className="w-8 h-8 stroke-[2.5]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-bold text-[#171717]">Verified Successfully!</h3>
                <p className="text-xs text-[#8f8f8f]">
                  Welcome{customerName ? `, ${customerName}` : ''}! Your mobile{' '}
                  <span className="font-mono font-semibold text-[#171717]">
                    +91 {phoneNumber}
                  </span>{' '}
                  is linked. Unlocking Wakefit Studio...
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
