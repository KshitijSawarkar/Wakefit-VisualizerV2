'use client';

import React, { useEffect } from 'react';
import { Header } from '@/components/Header';
import { HeroSection } from '@/components/HeroSection';
import { VisualizerStudio } from '@/components/VisualizerStudio';
import { SettingsModal } from '@/components/SettingsModal';
import { CustomerAuthModal } from '@/components/CustomerAuthModal';
import { HelpModal, FloatingHelpButton } from '@/components/HelpModal';
import { WasuAssistant } from '@/components/WasuAssistant';
import { Footer } from '@/components/Footer';
import { useVisualizerStore } from '@/store/useVisualizerStore';

export default function Home() {
  const { initializeFromStorage } = useVisualizerStore();

  useEffect(() => {
    initializeFromStorage();
  }, [initializeFromStorage]);

  const scrollToStudio = () => {
    const el = document.getElementById('studio');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <main className="min-h-screen flex flex-col justify-between bg-[#fafafa]">
      <Header />

      <div className="flex-1">
        <HeroSection onStartClick={scrollToStudio} />
        <VisualizerStudio />
      </div>

      <Footer />
      <CustomerAuthModal />
      <SettingsModal />
      <HelpModal />
      <FloatingHelpButton />
      <WasuAssistant />
    </main>
  );
}
