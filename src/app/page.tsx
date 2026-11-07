'use client';

import React from 'react';
import { Header } from '@/components/Header';
import { HeroSection } from '@/components/HeroSection';
import { VisualizerStudio } from '@/components/VisualizerStudio';
import { SettingsModal } from '@/components/SettingsModal';
import { HelpModal, FloatingHelpButton } from '@/components/HelpModal';
import { Footer } from '@/components/Footer';

export default function Home() {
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
      <SettingsModal />
      <HelpModal />
      <FloatingHelpButton />
    </main>
  );
}
