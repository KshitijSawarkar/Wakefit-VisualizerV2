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
  X,
  KeyRound,
  MapPin,
  BadgeCheck,
  AlertCircle
} from 'lucide-react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { analyticsTracker } from '@/services/analytics/analyticsTracker';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { employeeService, Employee } from '@/services/employee/employeeService';

export const CustomerAuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    setAuthModalOpen,
    isAuthenticated,
    customerPhone: activePhone,
    customerName: activeName,
    employeeCode: activeEmpCode,
    employeeName: activeEmpName,
    setCustomerAuth,
    mode
  } = useVisualizerStore();

  const [step, setStep] = useState<'phone' | 'employee' | 'success'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [matchedEmployee, setMatchedEmployee] = useState<Employee | null>(null);
  const [staffRoster, setStaffRoster] = useState<Employee[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const isBed = mode === 'bed';
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const empInputRef = useRef<HTMLInputElement>(null);

  // Load staff roster
  useEffect(() => {
    employeeService.getAllEmployees().then((emps) => {
      setStaffRoster(emps.filter((e) => e.is_active !== false));
    });
  }, []);

  // Focus input when opened or step changes
  useEffect(() => {
    if (isAuthModalOpen) {
      if (step === 'phone') {
        setTimeout(() => phoneInputRef.current?.focus(), 150);
      } else if (step === 'employee') {
        setTimeout(() => empInputRef.current?.focus(), 150);
      }
    }
  }, [isAuthModalOpen, step]);

  // Handle ESC key to dismiss (ONLY if already authenticated)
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

  // Pre-fill existing data if already authenticated or partially saved
  useEffect(() => {
    if (activePhone) {
      setPhoneNumber(activePhone);
    }
    if (activeName) {
      setCustomerName(activeName);
    }
    if (activeEmpCode) {
      setEmployeeCode(activeEmpCode);
    }
  }, [activePhone, activeName, activeEmpCode]);

  // Auto-detect employee match as code is typed
  useEffect(() => {
    const clean = employeeCode.trim().toLowerCase();
    if (!clean) {
      setMatchedEmployee(null);
      return;
    }
    const match = staffRoster.find(
      (e) => e.emp_code.toLowerCase() === clean && e.is_active !== false
    );
    setMatchedEmployee(match || null);
  }, [employeeCode, staffRoster]);

  if (!isAuthModalOpen) return null;

  // Format 10 digits as "98765 43210"
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (raw.length <= 10) {
      setPhoneNumber(raw);
      setErrorMessage('');
    }
  };

  const handleProceedToEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = phoneNumber.replace(/\D/g, '');
    if (clean.length !== 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number.');
      phoneInputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    setTimeout(() => {
      setIsSubmitting(false);
      setStep('employee');
      analyticsTracker.trackEvent('auth_phone_entered', 'auth', clean, {
        name: customerName.trim() || undefined
      });
    }, 200);
  };

  const handleVerifyEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = employeeCode.trim();
    if (!cleanCode) {
      setErrorMessage('Please enter your Employee Code.');
      empInputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    // Strict Employee Code validation
    const result = await employeeService.validateEmployeeCode(cleanCode);

    if (!result.valid || !result.employee) {
      setIsSubmitting(false);
      // APPLICATION MUST NOT WORK IF EMPLOYEE CODE IS WRONG
      setErrorMessage(
        result.error ||
          `Invalid Employee Code "${cleanCode}". Access Denied. Please enter a valid authorized Wakefit Staff Code.`
      );
      empInputRef.current?.focus();
      return;
    }

    const employee = result.employee;
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    const cleanName = customerName.trim();

    // Verification successful
    setMatchedEmployee(employee);
    setIsSubmitting(false);
    setStep('success');

    // 1. Store in Zustand + persistent localStorage + identify in AnalyticsTracker
    setCustomerAuth(cleanPhone, cleanName || undefined, {
      code: employee.emp_code,
      name: employee.name,
      location: employee.location
    });

    analyticsTracker.trackEvent('auth_employee_verified', 'auth', employee.emp_code, {
      employee_code: employee.emp_code,
      employee_name: employee.name,
      employee_location: employee.location,
      customer_phone: cleanPhone,
      customer_name: cleanName
    });

    // 2. Direct write to Supabase customer_events & customer_sessions
    if (isSupabaseConfigured && supabase) {
      // 2a. Insert into customer_events (guaranteed table in Supabase)
      Promise.resolve(
        supabase.from('customer_events').insert({
          session_id: analyticsTracker.getSessionId(),
          visitor_id: analyticsTracker.getVisitorId(),
          event_name: 'auth_employee_verified',
          segment_type: 'auth',
          segment_name: employee.emp_code,
          metadata: {
            employee_code: employee.emp_code,
            employee_name: employee.name,
            employee_location: employee.location,
            customer_phone: cleanPhone,
            customer_name: cleanName
          }
        })
      ).catch(() => {});

      // 2b. Upsert into customer_sessions with encoded staff tag in referrer/landing_page
      const staffTag = `[Staff:${employee.emp_code}:${employee.name}:${employee.location}]`;
      Promise.resolve(
        supabase.from('customer_sessions').upsert(
          {
            session_id: analyticsTracker.getSessionId(),
            visitor_id: analyticsTracker.getVisitorId(),
            customer_phone: cleanPhone,
            customer_name: cleanName || 'Wakefit Customer',
            employee_code: employee.emp_code,
            employee_name: employee.name,
            employee_location: employee.location,
            referrer: staffTag,
            landing_page: `https://wakefit-visualizer.pages.dev/?wf_emp=${employee.emp_code}&wf_emp_name=${encodeURIComponent(employee.name)}`,
            last_active_at: new Date().toISOString()
          },
          { onConflict: 'session_id' }
        )
      ).catch(() => {
        // Fallback without employee_code column if remote schema doesn't have it
        if (supabase) {
          Promise.resolve(
            supabase.from('customer_sessions').upsert(
              {
                session_id: analyticsTracker.getSessionId(),
                visitor_id: analyticsTracker.getVisitorId(),
                customer_phone: cleanPhone,
                customer_name: cleanName || 'Wakefit Customer',
                referrer: staffTag,
                landing_page: `https://wakefit-visualizer.pages.dev/?wf_emp=${employee.emp_code}&wf_emp_name=${encodeURIComponent(employee.name)}`,
                last_active_at: new Date().toISOString()
              },
              { onConflict: 'session_id' }
            )
          ).catch(() => {});
        }
      });
    }

    // 3. Post to /api/analytics endpoint for server-side persistence
    if (typeof fetch !== 'undefined') {
      try {
        fetch('/api/analytics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: analyticsTracker.getSessionId(),
            visitor_id: analyticsTracker.getVisitorId(),
            customer_phone: cleanPhone,
            customer_name: cleanName || 'Wakefit Customer',
            employee_code: employee.emp_code,
            employee_name: employee.name,
            employee_location: employee.location
          }),
          keepalive: true
        }).catch(() => {});
      } catch {}
    }

    // Auto-close success modal after short animation
    setTimeout(() => {
      setStep('phone');
      setAuthModalOpen(false);
    }, 1400);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto"
      onClick={() => {
        if (isAuthenticated) {
          setAuthModalOpen(false);
        }
      }}
    >
      <div
        className="w-full max-w-md bg-white border border-[#ebebeb] rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 relative my-auto max-h-[92dvh] overflow-y-auto touch-scroll"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Stripe */}
        <div
          className={`h-1.5 w-full ${
            isBed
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

        <div className="p-5 sm:p-7">
          {/* STEP 1: CUSTOMER PHONE & NAME INPUT */}
          {step === 'phone' && (
            <form onSubmit={handleProceedToEmployee} className="space-y-4">
              {/* Header */}
              <div className="space-y-1.5 text-left">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-mono text-amber-900 mb-1 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  <span>Compulsory Customer & Staff Verification</span>
                </div>
                <h3 id="auth-modal-title" className="text-xl font-bold text-[#171717] tracking-tight">
                  Customer Contact Details
                </h3>
                <p className="text-xs text-[#8f8f8f] leading-relaxed">
                  Taking the customer mobile number is mandatory to save spatial design preferences and track simulation orders.
                </p>
              </div>

              {/* Mobile Number Input */}
              <div className="space-y-1.5 text-left">
                <label htmlFor="customer-mobile" className="block text-xs font-semibold text-[#171717]">
                  Customer Mobile Number <span className="text-red-500">*</span>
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
                  10-digit customer mobile number for design tracking
                </span>
              </div>

              {/* Optional Name Input */}
              <div className="space-y-1.5 text-left">
                <label htmlFor="customer-name" className="block text-xs font-semibold text-[#171717]">
                  Customer Name <span className="text-[10px] text-[#8f8f8f] font-normal">(Optional)</span>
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
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 animate-in fade-in flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{errorMessage}</span>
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
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <span>Next: Staff Verification</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>

              <p className="text-[10px] text-center text-[#8f8f8f] leading-normal">
                After customer details, the attending Wakefit employee code is required to authorize the session.
              </p>
            </form>
          )}

          {/* STEP 2: EMPLOYEE CODE VERIFICATION (Replaced OTP) */}
          {step === 'employee' && (
            <form onSubmit={handleVerifyEmployee} className="space-y-4">
              {/* Header */}
              <div className="space-y-1.5 text-left">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#502880]/10 border border-[#502880]/20 text-[11px] font-mono text-[#502880] mb-1 font-semibold">
                  <KeyRound className="w-3.5 h-3.5 text-[#502880]" />
                  <span>Attending Staff Verification</span>
                </div>
                <h3 className="text-xl font-bold text-[#171717] tracking-tight">
                  Enter Employee Code
                </h3>
                <div className="flex items-center justify-between text-xs text-[#8f8f8f] bg-[#fafafa] border border-[#ebebeb] p-2 rounded-lg">
                  <div>
                    <span className="text-[#8f8f8f]">Customer: </span>
                    <span className="font-mono font-semibold text-[#171717]">
                      +91 {phoneNumber}
                    </span>
                    {customerName && <span className="text-[#4d4d4d]"> ({customerName})</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage('');
                      setStep('phone');
                    }}
                    className="text-[#502880] hover:underline font-semibold cursor-pointer text-[11px]"
                  >
                    Edit Phone
                  </button>
                </div>
              </div>

              {/* Employee Code Input */}
              <div className="space-y-1.5 text-left">
                <label htmlFor="employee-code" className="block text-xs font-semibold text-[#171717]">
                  Wakefit Employee Code <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#8f8f8f] absolute left-3 top-3 pointer-events-none" />
                  <input
                    ref={empInputRef}
                    id="employee-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={employeeCode}
                    onChange={(e) => {
                      setEmployeeCode(e.target.value);
                      setErrorMessage('');
                    }}
                    placeholder="e.g. 2540, 2747, 4791, 9999"
                    className="w-full pl-9 pr-3 py-2 text-sm font-mono font-bold tracking-wider text-[#171717] bg-[#fafafa] focus:bg-white border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#502880] focus:ring-2 focus:ring-[#502880]/15 transition-all"
                    required
                  />
                </div>

                {/* Live Match Badge */}
                {matchedEmployee ? (
                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium flex items-center justify-between animate-in fade-in">
                    <div className="flex items-center gap-1.5">
                      <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>
                        <strong className="font-bold">{matchedEmployee.name}</strong> •{' '}
                        <span className="text-emerald-700">{matchedEmployee.location}</span>
                      </span>
                    </div>
                    <span className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-emerald-200 text-[10px]">
                      #{matchedEmployee.emp_code}
                    </span>
                  </div>
                ) : (
                  <span className="text-[10px] text-[#8f8f8f] block">
                    Enter the code of the staff member attending this customer.
                  </span>
                )}
              </div>

              {/* Quick Staff Selection Chips (for quick store tablet entry) */}
              <div className="space-y-1 text-left pt-1">
                <span className="text-[10px] font-semibold text-[#737373] uppercase tracking-wider block">
                  Quick Staff Select (Marathahalli / Master):
                </span>
                <div className="flex items-center gap-1.5 flex-wrap max-h-24 overflow-y-auto pr-1">
                  {staffRoster.slice(0, 9).map((emp) => {
                    const isSelected = employeeCode.trim() === emp.emp_code;
                    return (
                      <button
                        key={emp.emp_code}
                        type="button"
                        onClick={() => {
                          setEmployeeCode(emp.emp_code);
                          setErrorMessage('');
                        }}
                        className={`text-[10px] font-mono px-2 py-1 rounded-md border transition-all cursor-pointer flex items-center gap-1 ${
                          isSelected
                            ? 'bg-[#502880] text-white border-[#502880] font-bold shadow-2xs'
                            : 'bg-[#fafafa] hover:bg-[#f2f2f2] text-[#4d4d4d] border-[#ebebeb]'
                        }`}
                      >
                        <span className="font-bold">#{emp.emp_code}</span>
                        <span className="text-[9px] truncate max-w-[80px]">
                          {emp.name.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Error Message */}
              {errorMessage && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 animate-in fade-in flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                  <div>
                    <strong className="block font-bold">Verification Failed</strong>
                    <span>{errorMessage}</span>
                  </div>
                </div>
              )}

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isSubmitting || !employeeCode.trim()}
                className="w-full py-2.5 px-4 rounded-lg bg-[#502880] hover:bg-[#381c5a] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xs touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#502880]"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Verifying Employee...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Verify Code & Unlock Studio</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-[11px] text-[#8f8f8f] pt-1">
                <span>Access strictly restricted to authorized staff.</span>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage('');
                    setStep('phone');
                  }}
                  className="text-[#4d4d4d] hover:text-[#171717] underline cursor-pointer"
                >
                  Back to Customer Details
                </button>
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
                <h3 className="text-xl font-bold text-[#171717]">Authorized & Verified!</h3>
                <p className="text-xs text-[#8f8f8f]">
                  Customer{' '}
                  <span className="font-mono font-semibold text-[#171717]">
                    +91 {phoneNumber}
                  </span>{' '}
                  attended by{' '}
                  <span className="font-semibold text-emerald-800">
                    {matchedEmployee?.name} (#{matchedEmployee?.emp_code})
                  </span>
                  . Unlocking Wakefit Studio...
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
