import React, { useState } from 'react';
import { ArrowRight, Download, Layers, LayoutTemplate, Play, SlidersHorizontal } from 'lucide-react';
import { BUILT_IN_TEMPLATES, STUDIO_IMAGES } from '../data/templates.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { ScaledSlideFrame } from './ScaledSlideFrame.tsx';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth }) => {
  const [heroTemplateIndex, setHeroTemplateIndex] = useState(0);
  const activeTemplate = BUILT_IN_TEMPLATES[heroTemplateIndex];
  const showcaseSlide = activeTemplate.slides[0];

  return (
    <div className="min-h-screen bg-[#faf9f7] text-[#1c1921] flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#faf9f7]/92 backdrop-blur-md border-b border-[#e4dee9]">
        <div className="max-w-[1280px] mx-auto px-6 h-[68px] flex items-center justify-between gap-8">
          <a href="#top" className="shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#6d28d9] rounded-md">
            <BrandLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4a4354]">
            <a href="#studio" className="hover:text-[#1c1921] transition-colors whitespace-nowrap shrink-0">
              Studio
            </a>
            <a href="#templates" className="hover:text-[#1c1921] transition-colors whitespace-nowrap shrink-0">
              Templates
            </a>
            <a href="#workflow" className="hover:text-[#1c1921] transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hover:text-[#1c1921] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Log in
            </button>
          </nav>

          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#6d28d9] hover:bg-[#5b21b6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Get Started
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split Section */}
        <section className="max-w-[1280px] mx-auto px-6 pt-16 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#6d28d9] tracking-wide mb-5">
                Presentation design studio · Built for local-first decks
              </p>
              <h1
                className="font-display font-bold text-[#1c1921] tracking-[-0.03em] leading-[1.05]"
                style={{ fontSize: 'clamp(2.5rem, 4.4vw, 3.85rem)', textWrap: 'balance' }}
              >
                Compose decks with the precision of a print studio.
              </h1>
              <p className="mt-6 text-[17px] leading-[1.6] text-[#4a4354] max-w-[54ch]">
                SlideForge brings slide organization, vector editing, editable charts and tables, presenter notes, and multi-format export into one calm browser workspace.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#6d28d9] hover:bg-[#5b21b6] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Start designing free
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="px-5 py-3 text-sm font-semibold text-[#1c1921] bg-white hover:bg-[#f4f1f8] border border-[#e4dee9] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Log in
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-2 text-xs text-[#6f667d]">
                <span>8 built-in templates</span>
                <span aria-hidden="true">·</span>
                <span>JSON, PNG &amp; PDF exports</span>
                <span aria-hidden="true">·</span>
                <span>Private JSON storage</span>
