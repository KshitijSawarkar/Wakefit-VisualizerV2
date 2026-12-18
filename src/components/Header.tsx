'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { WakefitLogo } from './WakefitLogo';
import {
  Settings,
  Armchair,
  Bed,
  Database,
  HelpCircle,
  Smartphone,
  LogOut,
  ExternalLink,
  MapPin,
  Sparkles,
  Truck
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    mode,
    setMode,
    setSettingsOpen,
    setHelpOpen,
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
    <header className="sticky top-0 z-40 w-full shadow-sm">
      {/* Skip to Content for Keyboard Accessibility (WCAG 2.1) */}
      <a
        href="#studio"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#171717] focus:text-white focus:text-xs focus:font-semibold focus:rounded-md focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#F39293]"
      >
        Skip to Visualizer Studio
      </a>

      {/* Top Wakefit Announcement Strip (Deep Dusk #332163) */}
      <div className="w-full bg-[#332163] text-white/90 text-[10px] sm:text-[11px] py-1.5 px-3 sm:px-6 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto scrollbar-none whitespace-nowrap">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#FFF1E5]">
              <Sparkles className="w-3 h-3 text-[#F39293] shrink-0" />
              <span>Wakefit Home Visualizer — Interactive Room Try-On</span>
            </span>
            <span className="text-white/25 hidden sm:inline">|</span>
            <span className="hidden sm:inline-flex items-center gap-1 text-purple-100/90">
              <Truck className="w-3 h-3 text-emerald-300 shrink-0" />
              <span>Free Delivery &amp; Installation</span>
            </span>
            <span className="text-white/25 hidden md:inline">|</span>
            <span className="hidden md:inline text-purple-100/90">
              No-Cost EMI &amp; 3-Year Warranty
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="https://www.wakefit.co/furniture-stores"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 text-[#f6cfc6] hover:text-white transition-colors"
            >
              <MapPin className="w-3 h-3 text-[#F39293]" />
              <span>Stores Near Me</span>
            </a>
            <a
              href="https://www.wakefit.co/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-white hover:text-[#F39293] transition-colors whitespace-nowrap"
            >
              <span>wakefit.co</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Wakefit Dusk Purple Storefront Navbar (#433487 matching wakefit.co) */}
      <div className="w-full bg-[#433487] text-white border-b border-[#332163]">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Official Wakefit SVG Logo + Studio Label */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/#studio"
              onClick={handleLogoClick}
              className="flex items-center gap-2 sm:gap-3 group cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F39293] rounded-lg px-1 py-0.5"
              title="Wakefit Home Visualizer - Go to Room Selector"
              aria-label="Wakefit Home Visualizer"
            >
              <WakefitLogo
                variant="dawn-on-dark"
                className="h-7 sm:h-9 w-auto transition-transform duration-150 group-hover:scale-[1.03]"
              />
              <div className="hidden xs:flex flex-col border-l border-white/20 pl-2 sm:pl-3">
                <span className="text-[11px] sm:text-xs font-semibold text-white leading-tight tracking-tight whitespace-nowrap">
                  Room Visualizer
                </span>
                <span className="text-[9px] sm:text-[10px] text-[#f6cfc6] leading-tight hidden sm:inline">
                  {isBed ? 'Bedroom Studio' : 'Living Studio'}
                </span>
              </div>
            </Link>
          </div>

          {/* Center Wakefit Storefront Navigation */}
          <nav
            aria-label="Wakefit Studio Navigation"
            className="hidden md:flex items-center gap-1 lg:gap-2"
          >
            <div
              role="tablist"
              aria-label="Studio Mode Selector"
              className="flex items-center p-1 bg-[#332163]/90 rounded-full border border-white/15"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isBed}
                onClick={() => scrollToStudio('sofa')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F39293] ${
                  !isBed
                    ? 'bg-white text-[#433487] shadow-sm font-bold'
                    : 'text-[#f6cfc6] hover:text-white'
                }`}
              >
                <Armchair className={`w-3.5 h-3.5 ${!isBed ? 'text-[#D24B39]' : 'text-[#F39293]'}`} aria-hidden="true" />
                <span>Sofas &amp; Living</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isBed}
                onClick={() => scrollToStudio('bed')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F39293] ${
                  isBed
                    ? 'bg-white text-[#433487] shadow-sm font-bold'
                    : 'text-[#f6cfc6] hover:text-white'
                }`}
              >
                <Bed className={`w-3.5 h-3.5 ${isBed ? 'text-[#433487]' : 'text-[#F39293]'}`} aria-hidden="true" />
                <span>Beds &amp; Bedroom</span>
              </button>
            </div>

            <div className="hidden xl:flex items-center gap-1 pl-2 ml-1 border-l border-white/15">
              <a
                href="https://www.wakefit.co/sofa-set"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 rounded-full text-xs text-white/85 hover:text-white hover:bg-white/10 transition-colors"
              >
                All Sofas
              </a>
              <a
                href="https://www.wakefit.co/wooden-beds"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 rounded-full text-xs text-white/85 hover:text-white hover:bg-white/10 transition-colors"
              >
                All Beds
              </a>
              <a
                href="https://www.wakefit.co/mattress"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 rounded-full text-xs text-white/85 hover:text-white hover:bg-white/10 transition-colors"
              >
                Mattresses
              </a>
            </div>
          </nav>

          {/* Mobile Quick Mode Switcher */}
          <div
            role="tablist"
            aria-label="Studio Mode Mobile"
            className="flex md:hidden items-center p-0.5 bg-[#332163] rounded-full border border-white/15 shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isBed}
              onClick={() => scrollToStudio('sofa')}
              className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold transition-all touch-manipulation min-h-[28px] ${
                !isBed
                  ? 'bg-white text-[#433487] shadow-xs'
                  : 'text-[#f6cfc6] hover:text-white'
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
              className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold transition-all touch-manipulation min-h-[28px] ${
                isBed
                  ? 'bg-white text-[#433487] shadow-xs'
                  : 'text-[#f6cfc6] hover:text-white'
              }`}
              title="Switch to Bed Studio"
              aria-label="Switch to Bed Studio"
            >
              <Bed className="w-3 h-3" aria-hidden="true" />
              <span>Bed</span>
            </button>
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {mounted && isAuthenticated && customerPhone ? (
              <div className="flex items-center gap-1 bg-white/10 border border-white/20 rounded-[6px] px-2 py-1 text-white">
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="flex items-center gap-1 text-[11px] sm:text-xs font-mono font-medium hover:text-[#F39293] cursor-pointer min-h-[26px]"
                  title={`Customer Linked: ${customerName || 'Customer'} (+91 ${customerPhone})${employeeCode ? ` | Staff: #${employeeCode} ${employeeName || ''}` : ''}. Click to edit.`}
                  aria-label={`Logged in as ${customerName || 'Customer'}`}
                >
                  <Smartphone className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-300" />
                  <span className="hidden sm:inline font-semibold">+91 {customerPhone}</span>
                  <span className="sm:hidden font-semibold">..{customerPhone.slice(-4)}</span>
                  {employeeCode && (
                    <span className="hidden lg:inline-flex items-center px-1.5 py-0.2 bg-[#F39293]/20 text-[#FFF1E5] border border-[#F39293]/30 text-[10px] font-bold rounded-[4px] font-mono">
                      #{employeeCode}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={logoutCustomer}
                  className="p-0.5 text-white/75 hover:text-[#F39293] rounded transition-colors cursor-pointer"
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
                className="px-2.5 sm:px-3 py-1.5 rounded-[6px] bg-[#F39293] hover:bg-[#e58180] text-[#101137] text-[11px] sm:text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-xs min-h-[30px] sm:min-h-[34px]"
                title="Verify your mobile number to personalize your room visualization"
                aria-label="Sign In with Mobile"
              >
                <Smartphone className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#332163]" />
                <span>Sign In</span>
              </button>
            )}

            <Link
              href="/admin"
              className="p-1.5 sm:px-2.5 sm:py-1.5 text-xs text-white/90 hover:text-white bg-white/10 hover:bg-white/20 border border-white/15 rounded-[6px] transition-all touch-manipulation min-h-[30px] sm:min-h-[34px] flex items-center gap-1.5"
              title="Manage Sofa and Bed Catalog"
              aria-label="Open Catalog Admin Dashboard"
            >
              <Database className="w-3.5 h-3.5 text-[#f6cfc6]" aria-hidden="true" />
              <span className="font-medium hidden lg:inline">Admin</span>
            </Link>

            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="p-1.5 sm:px-2.5 sm:py-1.5 touch-manipulation border border-white/15 bg-white/10 hover:bg-white/20 text-white rounded-[6px] transition-all cursor-pointer min-h-[30px] sm:min-h-[34px] flex items-center gap-1"
              aria-label="Help & Support"
              title="Need help or have an issue? Contact support"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#f6cfc6] shrink-0" aria-hidden="true" />
              <span className="hidden md:inline text-xs font-medium">Help</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="p-1.5 sm:px-2.5 sm:py-1.5 touch-manipulation border border-white/15 bg-white/10 hover:bg-white/20 text-white rounded-[6px] transition-all cursor-pointer min-h-[30px] sm:min-h-[34px] flex items-center gap-1"
              aria-label="Visualizer Studio Settings"
              title="Visualizer Studio Settings"
            >
              <Settings className="w-3.5 h-3.5 text-[#f6cfc6] shrink-0" aria-hidden="true" />
              <span className="hidden md:inline text-xs font-medium">Settings</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
