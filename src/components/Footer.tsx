'use client';

import React from 'react';
import Link from 'next/link';
import {
  Database,
  ExternalLink,
  Linkedin,
  HelpCircle,
  MapPin,
  ShieldCheck,
  Truck,
  Sparkles
} from 'lucide-react';
import { useVisualizerStore } from '@/store/useVisualizerStore';
import { WakefitLogo } from './WakefitLogo';

export const Footer: React.FC = () => {
  const { setHelpOpen, setMode, setActiveStep } = useVisualizerStore();

  const jumpToCategory = (targetMode: 'sofa' | 'bed') => {
    setMode(targetMode);
    setActiveStep(2);
    if (typeof window !== 'undefined') {
      const studio = document.getElementById('studio');
      if (studio) {
        studio.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <footer className="w-full bg-[#fafafa] border-t border-[#ebebeb] mt-10 pt-8 pb-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Wakefit Storefront Directory Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pb-6 border-b border-[#ebebeb] text-xs">
          {/* Official Brand Column */}
          <div className="col-span-2 md:col-span-1 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="px-2.5 py-1 rounded-lg bg-[#433487] inline-flex items-center shadow-2xs">
                <WakefitLogo variant="dawn-on-dark" className="h-6 w-auto" />
              </div>
              <span className="font-semibold text-[#171717] text-xs">Home Visualizer</span>
            </div>
            <p className="text-[11px] text-[#4d4d4d] leading-relaxed max-w-xs">
              Interactive spatial try-on experience built for Wakefit customers and store consultants to preview exact sofas &amp; beds at home.
            </p>
            <div className="flex items-center gap-3 text-[11px] text-[#4d4d4d] pt-1">
              <span className="inline-flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-[#433487]" />
                Free Assembly
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                3-Yr Warranty
              </span>
            </div>
          </div>

          {/* Shop & Visualize */}
          <div className="space-y-2">
            <h4 className="font-mono-eyebrow text-[10px] font-semibold text-[#171717] tracking-wider">
              Visualize &amp; Shop
            </h4>
            <ul className="space-y-1.5 text-[11px] text-[#4d4d4d]">
              <li>
                <button
                  type="button"
                  onClick={() => jumpToCategory('sofa')}
                  className="hover:text-[#433487] hover:underline cursor-pointer"
                >
                  Sofas &amp; L-Sectionals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpToCategory('bed')}
                  className="hover:text-[#433487] hover:underline cursor-pointer"
                >
                  Beds &amp; Storage
                </button>
              </li>
              <li>
                <a
                  href="https://www.wakefit.co/mattress"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#433487] inline-flex items-center gap-1"
                >
                  <span>Mattresses on wakefit.co</span>
                  <ExternalLink className="w-2.5 h-2.5 text-[#8f8f8f]" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.wakefit.co/living-room"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#433487] inline-flex items-center gap-1"
                >
                  <span>Living Room Decor</span>
                  <ExternalLink className="w-2.5 h-2.5 text-[#8f8f8f]" />
                </a>
              </li>
            </ul>
          </div>

          {/* Wakefit Experience */}
          <div className="space-y-2">
            <h4 className="font-mono-eyebrow text-[10px] font-semibold text-[#171717] tracking-wider">
              Wakefit Promise
            </h4>
            <ul className="space-y-1.5 text-[11px] text-[#4d4d4d]">
              <li>
                <a
                  href="https://www.wakefit.co/furniture-stores"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#433487] inline-flex items-center gap-1"
                >
                  <MapPin className="w-3 h-3 text-[#D24B39]" />
                  <span>Find Experience Stores</span>
                </a>
              </li>
              <li>
                <a
                  href="https://www.wakefit.co/warranty"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#433487] inline-flex items-center gap-1"
                >
                  <span>Warranty &amp; Trial Terms</span>
                  <ExternalLink className="w-2.5 h-2.5 text-[#8f8f8f]" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.wakefit.co/contact-us"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#433487] inline-flex items-center gap-1"
                >
                  <span>Customer Care</span>
                  <ExternalLink className="w-2.5 h-2.5 text-[#8f8f8f]" />
                </a>
              </li>
            </ul>
          </div>

          {/* Studio Tools */}
          <div className="space-y-2">
            <h4 className="font-mono-eyebrow text-[10px] font-semibold text-[#171717] tracking-wider">
              Studio Operations
            </h4>
            <ul className="space-y-1.5 text-[11px] text-[#4d4d4d]">
              <li>
                <button
                  type="button"
                  onClick={() => setHelpOpen(true)}
                  className="hover:text-[#433487] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-[#0070f3]" />
                  <span>Help &amp; Support</span>
                </button>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="hover:text-[#433487] inline-flex items-center gap-1.5"
                >
                  <Database className="w-3.5 h-3.5 text-[#171717]" />
                  <span>Catalog Admin</span>
                </Link>
              </li>
              <li>
                <a
                  href="https://www.wakefit.co/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#332163] font-semibold inline-flex items-center gap-1 text-[#433487]"
                >
                  <Sparkles className="w-3 h-3 text-[#D24B39]" />
                  <span>Visit wakefit.co</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Attribution Strip */}
        <div className="flex flex-col sm:grid sm:grid-cols-[1fr_auto_1fr] items-center gap-3 text-xs text-[#8f8f8f]">
          <div className="flex items-center justify-center sm:justify-start gap-2 text-[11px]">
            <span className="font-medium text-[#4d4d4d]">Wakefit Spatial Studio</span>
            <span className="font-mono text-[9px] text-[#8f8f8f] bg-[#f2f2f2] px-1.5 py-0.5 rounded border border-[#ebebeb]">
              v2.0
            </span>
          </div>

          <div className="flex items-center justify-center">
            <a
              href="https://www.linkedin.com/in/kshitijas"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 px-3.5 py-1.5 bg-white border border-[#ebebeb] hover:border-[#171717] rounded-full shadow-2xs hover:shadow-xs text-xs text-[#4d4d4d] hover:text-[#171717] transition-all cursor-pointer"
              title="Connect with Kshitij Sawarkar on LinkedIn"
            >
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#0077b5]/10 text-[#0077b5] group-hover:bg-[#0077b5] group-hover:text-white transition-colors shrink-0">
                <Linkedin className="w-3 h-3 fill-current" />
              </span>
              <span className="font-normal">
                Designed and Developed by{' '}
                <strong className="text-[#171717] font-semibold underline underline-offset-2 decoration-[#ebebeb] group-hover:decoration-[#171717] transition-colors">
                  Kshitij Sawarkar
                </strong>
              </span>
              <ExternalLink className="w-3 h-3 text-[#8f8f8f] group-hover:text-[#171717] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
            </a>
          </div>

          <div className="flex items-center justify-center sm:justify-end gap-2 text-[11px]">
            <span>© {new Date().getFullYear()} Wakefit Innovations</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
