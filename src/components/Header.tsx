'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { Settings, Armchair, Bed, Database, HelpCircle, Smartphone, LogOut, Bot } from 'lucide-react';

export const Header: React.FC = () => {
  const {
    mode,
    setMode,
    setSettingsOpen,
    setHelpOpen,
    isWasuOpen,
    setWasuOpen,
    customerPhone,
    customerName,
    employeeCode,
    employeeName,
    isAuthenticated,
    setAuthModalOpen,
    logoutCustomer,
    setActiveStep,
    setViewResultDirectly
  } = useVisualizerStore();
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isBed = mode === 'bed';

  const scrollToStudio = (targetMode?: 'sofa' | 'bed') => {
    if (targetMode) {
      setMode(targetMode);
    }
    setActiveStep(1);
    setViewResultDirectly(false);
    if (typeof window !== 'undefined') {
      if (window.location.pathname === '/') {
        const el = document.getElementById('studio') || document.getElementById('panel-step-1');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      window.location.href = '/#studio';
    }
  };

  const handleLogoClick = (e: React.MouseEvent) => {
    // Divert user directly to Step 1 Room Selector
    setActiveStep(1);
    setViewResultDirectly(false);

    if (typeof window !== 'undefined') {
      if (window.location.pathname === '/') {
        e.preventDefault();
        const studioEl = document.getElementById('studio') || document.getElementById('panel-step-1');
        if (studioEl) {
          studioEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        window.scrollTo({ top: 400, behavior: 'smooth' });
      } else {
        window.location.href = '/#studio';
      }
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full bg-[#fafafa]/95 backdrop-blur-md border-b border-[#ebebeb] pt-safe transition-colors duration-200 ${
        isBed ? 'border-t-2 border-t-[#502880]' : 'border-t-2 border-t-[#ea580c]'
      }`}
    >
      {/* Skip to Content for Keyboard Accessibility (WCAG 2.1) */}
      <a
        href="#studio"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#171717] focus:text-white focus:text-xs focus:font-semibold focus:rounded-md focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#0070f3]"
      >
        Skip to Visualizer Studio
      </a>

      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 md:px-8 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <Link
            href="/#studio"
            onClick={handleLogoClick}
            className="flex items-center gap-1.5 sm:gap-2.5 text-left group cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] rounded-lg p-0.5 sm:p-1"
            title="Wakefit Studio - Go to Room Selector"
            aria-label="Wakefit Studio - Go to Room Selector"
          >
            <div
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shadow-xs group-hover:scale-105 transition-all shrink-0 ${
                isBed ? 'bg-[#502880] text-purple-100' : 'bg-[#ea580c] text-amber-100'
              }`}
            >
              {isBed ? (
                <Bed className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-200" aria-hidden="true" />
              ) : (
                <Armchair className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-200" aria-hidden="true" />
              )}
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1 sm:gap-1.5">
                <span className="font-bold text-xs sm:text-base text-[#171717] tracking-tight whitespace-nowrap">
                  Wakefit Studio
                </span>
                <span
                  className={`font-mono-eyebrow text-[8px] sm:text-[9px] px-1 sm:px-1.5 py-0.2 sm:py-0.5 rounded-[4px] border font-semibold uppercase transition-colors hidden xs:inline-flex ${
                    isBed
                      ? 'text-[#502880] bg-[#f5f2fb] border-[#ede7f6]'
                      : 'text-[#ea580c] bg-[#fff7ed] border-[#fed7aa]'
                  }`}
                >
                  {isBed ? 'Bedroom' : 'Living'}
                </span>
              </div>
              <span className="text-[10px] text-[#8f8f8f] hidden md:inline -mt-0.5">
                AI Room Visualizer
              </span>
            </div>
          </Link>
        </div>

        {/* Center Mode Switcher - Desktop & Tablet */}
        <nav
          aria-label="Studio Mode Selector"
          role="tablist"
          className="hidden md:flex items-center p-1 bg-[#f2f2f2] rounded-full border border-[#ebebeb]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isBed}
            onClick={() => scrollToStudio('sofa')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ea580c] ${
              !isBed
                ? 'bg-white text-[#171717] shadow-xs ring-1 ring-[#ea580c]/30 font-semibold'
                : 'text-[#8f8f8f] hover:text-[#171717]'
            }`}
          >
            <Armchair className={`w-3.5 h-3.5 ${!isBed ? 'text-[#ea580c]' : 'text-[#8f8f8f]'}`} aria-hidden="true" />
            <span>Sofa Visualizer</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isBed}
            onClick={() => scrollToStudio('bed')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#502880] ${
              isBed
                ? 'bg-white text-[#171717] shadow-xs ring-1 ring-[#502880]/30 font-semibold'
                : 'text-[#8f8f8f] hover:text-[#171717]'
            }`}
          >
            <Bed className={`w-3.5 h-3.5 ${isBed ? 'text-[#502880]' : 'text-[#8f8f8f]'}`} aria-hidden="true" />
            <span>Bed Visualizer</span>
          </button>
        </nav>

        {/* Mobile Quick Mode Switcher (Visible only on < md) */}
        <div
          role="tablist"
          aria-label="Studio Mode Mobile"
          className="flex md:hidden items-center p-0.5 bg-[#f2f2f2] rounded-full border border-[#ebebeb] shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isBed}
            onClick={() => scrollToStudio('sofa')}
            className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold transition-all touch-manipulation min-h-[30px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ea580c] ${
              !isBed
                ? 'bg-white text-[#ea580c] shadow-xs ring-1 ring-[#ea580c]/30'
                : 'text-[#8f8f8f] hover:text-[#171717]'
            }`}
            title="Switch to Sofa Studio"
            aria-label="Switch to Sofa Studio"
          >
            <Armchair className="w-3 h-3" aria-hidden="true" />
            <span>Sofa</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isBed}
            onClick={() => scrollToStudio('bed')}
            className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold transition-all touch-manipulation min-h-[30px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#502880] ${
              isBed
                ? 'bg-white text-[#502880] shadow-xs ring-1 ring-[#502880]/30'
                : 'text-[#8f8f8f] hover:text-[#171717]'
            }`}
            title="Switch to Bed Studio"
            aria-label="Switch to Bed Studio"
          >
            <Bed className="w-3 h-3" aria-hidden="true" />
            <span>Bed</span>
          </button>
        </div>

        {/* Status pill & Quick Controls */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Customer Mobile Auth Badge / Sign-In Button */}
          {isAuthenticated && customerPhone ? (
            <div className="flex items-center gap-1 bg-emerald-50 border border-emerald-200/80 rounded-full px-2 sm:px-2.5 py-0.5 sm:py-1 text-emerald-900 shadow-2xs">
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="flex items-center gap-1 text-[11px] sm:text-xs font-mono font-medium hover:text-emerald-950 cursor-pointer min-h-[30px] sm:min-h-[32px]"
                title={`Customer Linked: ${customerName || 'Customer'} (+91 ${customerPhone})${employeeCode ? ` | Staff: #${employeeCode} ${employeeName || ''}` : ''}. Click to edit.`}
                aria-label={`Logged in as ${customerName || 'Customer'}`}
              >
                <Smartphone className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600" />
                <span className="hidden sm:inline font-semibold">+91 {customerPhone}</span>
                <span className="sm:hidden font-semibold">..{customerPhone.slice(-4)}</span>
                {employeeCode && (
                  <span className="hidden md:inline-flex items-center gap-1 px-1.5 py-0.2 bg-purple-100 text-[#502880] text-[10px] font-bold rounded-full font-mono">
                    <span>#{employeeCode}</span>
                    {employeeName && (
                      <span className="font-sans font-medium text-[10px] text-purple-900 truncate max-w-[80px]">
                        {employeeName.split(' ')[0]}
                      </span>
                    )}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={logoutCustomer}
                className="p-1 text-emerald-700 hover:text-red-600 hover:bg-emerald-100/60 rounded-full transition-colors cursor-pointer"
                title="Switch customer or sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[#171717] hover:bg-black text-white text-[11px] sm:text-xs font-semibold transition-all shadow-xs touch-manipulation cursor-pointer active:scale-95 min-h-[30px] sm:min-h-[34px]"
              title="Enter your mobile number to personalize your room visualization"
              aria-label="Sign In with Mobile"
            >
              <Smartphone className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400" />
              <span>Sign In</span>
            </button>
          )}

          {/* Catalog Admin Link (Accessible on both Mobile & Desktop) */}
          <Link
            href="/admin"
            className="p-1 sm:px-2.5 sm:py-1.5 text-xs text-[#4d4d4d] hover:text-[#171717] bg-white border border-[#ebebeb] hover:border-[#171717] rounded-lg sm:rounded-[6px] transition-all shadow-2xs touch-manipulation min-h-[30px] sm:min-h-[36px] flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] active:scale-95"
            title="Manage Sofa and Bed Catalog in Supabase"
            aria-label="Open Catalog Admin Dashboard"
          >
            <Database className="w-3.5 h-3.5 text-[#171717]" aria-hidden="true" />
            <span className="font-medium hidden md:inline">Catalog Admin</span>
            <span className="font-medium hidden sm:inline md:hidden">Admin</span>
          </Link>

          {/* Wasu Assistant Trigger */}
          <button
            type="button"
            onClick={() => setWasuOpen(!isWasuOpen)}
            className={`p-1 sm:px-2.5 sm:py-1.5 touch-manipulation border rounded-lg sm:rounded-[6px] transition-all cursor-pointer min-h-[30px] sm:min-h-[36px] flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] active:scale-95 ${
              isWasuOpen
                ? 'bg-[#171717] text-white border-[#171717]'
                : 'bg-white hover:bg-neutral-50 border-[#ebebeb] hover:border-[#171717] text-[#171717]'
            }`}
            aria-label="Wasu Interactive Assistant"
            title="Ask Wasu - Interactive Studio Assistant"
          >
            <Bot className={`w-3.5 h-3.5 ${isWasuOpen ? 'text-amber-400' : isBed ? 'text-indigo-600' : 'text-[#ea580c]'} shrink-0`} aria-hidden="true" />
            <span className="font-semibold text-xs hidden xs:inline">Wasu</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse hidden sm:inline" />
          </button>

          {/* Help & Support Trigger */}
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="p-1 sm:px-2.5 sm:py-1.5 touch-manipulation border border-[#ebebeb] bg-white hover:border-[#171717] rounded-lg sm:rounded-[6px] transition-all cursor-pointer min-h-[30px] sm:min-h-[36px] flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] active:scale-95"
            aria-label="Help & Support"
            title="Need help or have an issue? Contact support"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#0070f3] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline text-xs font-medium text-[#171717]">Help</span>
          </button>

          {/* Settings Modal Trigger */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="p-1 sm:px-2.5 sm:py-1.5 touch-manipulation border border-[#ebebeb] bg-white hover:border-[#171717] rounded-lg sm:rounded-[6px] transition-all cursor-pointer min-h-[30px] sm:min-h-[36px] flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] active:scale-95"
            aria-label="Settings and API Configuration"
            title="Visualizer Settings & API Keys"
          >
            <Settings className="w-3.5 h-3.5 text-[#4d4d4d] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline text-xs">Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
};
