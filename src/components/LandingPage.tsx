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
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="bg-white border border-[#e4dee9] rounded-xl p-4 shadow-sm">
                <div className="rounded-lg overflow-hidden border border-[#e4dee9] bg-[#f4f1f8] flex items-center justify-center">
                  <div className="w-full overflow-hidden">
                    <div className="w-full flex justify-center">
                      <div className="relative w-full aspect-[16/9] overflow-hidden">
                        <ScaledSlideFrame
                          slide={showcaseSlide}
                          dimensions={activeTemplate.dimensions}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#1c1921]">{activeTemplate.title}</div>
                    <div className="text-xs text-[#6f667d] tabular-nums">
                      {activeTemplate.category} · {activeTemplate.slides.length} slides
                    </div>
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-[#f4f1f8] rounded-lg">
                    {[0, 2, 4, 6].map((idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setHeroTemplateIndex(idx)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          heroTemplateIndex === idx
                            ? 'bg-white text-[#1c1921] shadow-sm'
                            : 'text-[#6f667d] hover:text-[#1c1921]'
                        }`}
                      >
                        {BUILT_IN_TEMPLATES[idx].category}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column studio summary row below hero */}
          <div className="mt-16 pt-8 border-t border-[#e4dee9] grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="font-display text-2xl font-bold text-[#1c1921] tabular-nums">3-Pane</div>
              <div className="mt-1 text-sm text-[#6f667d]">Thumbnails, live canvas, and inspector</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-[#1c1921] tabular-nums">8 Categories</div>
              <div className="mt-1 text-sm text-[#6f667d]">Editable decks from business to research</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-[#1c1921] tabular-nums">6 Chart Types</div>
              <div className="mt-1 text-sm text-[#6f667d]">Bar, line, area, pie, and donut data</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-[#1c1921] tabular-nums">4 Exports</div>
              <div className="mt-1 text-sm text-[#6f667d]">JSON, PNG, server PDF, and print sheets</div>
            </div>
          </div>
        </section>

        {/* Capabilities Bento Section */}
        <section id="studio" className="bg-white border-y border-[#e4dee9] py-20">
          <div className="max-w-[1280px] mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-[-0.025em] text-[#1c1921]">
                Built for deliberate editing, not slide wrestling.
              </h2>
              <p className="mt-3 text-[16px] text-[#4a4354] leading-relaxed">
                Slide data is stored cleanly as structured JSON separate from rendering, keeping undo/redo, alignment, theme swaps, and exports dependable.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-[#faf9f7] border border-[#e4dee9] rounded-xl p-8 flex flex-col justify-between gap-8">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#ede9fe] text-[#6d28d9] flex items-center justify-center mb-5">
                    <SlidersHorizontal className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#1c1921]">
                    01. Direct-manipulation canvas
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[#4a4354] max-w-xl">
                    Drag, resize with eight handles, rotate, double-click to edit text inline, multi-select with Shift, align and distribute objects, snap to center guides, and step through 50 levels of undo and redo.
                  </p>
                </div>
                <div className="rounded-lg overflow-hidden border border-[#e4dee9] aspect-[16/7] bg-[#f4f1f8]">
                  <img
                    src={STUDIO_IMAGES.heroDesk}
                    alt="Minimalist layout drafting desk with warm alabaster sheets and violet geometry"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="bg-[#1c1921] text-[#faf9f7] rounded-xl p-8 flex flex-col justify-between gap-6">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#352b47] text-[#c4b5fd] flex items-center justify-center mb-5">
                    <Layers className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-2xl font-bold">
                    02. Complete element library
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[#cfc6db]">
                    Combine typography, geometric shapes, arrows, locally bundled vector icons, uploaded photography, editable data charts, styled tables, and one-click reusable layout blocks.
                  </p>
                </div>
                <div className="border-t border-[#383242] pt-5 space-y-2.5 text-sm text-[#e4dee9]">
                  <div>Layer reordering &amp; opacity controls</div>
                  <div>Solid, linear &amp; radial gradient backgrounds</div>
                  <div>Custom themes saved to your account</div>
                </div>
              </div>

              <div className="bg-[#f4f1f8] border border-[#e4dee9] rounded-xl p-8">
                <div className="w-10 h-10 rounded-lg bg-white text-[#6d28d9] border border-[#e4dee9] flex items-center justify-center mb-5">
                  <Play className="w-5 h-5" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#1c1921]">
                  03. Full-screen presenter mode
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#4a4354]">
                  Run distraction-free slideshows with keyboard navigation, progress bar, slide overview jump grid, and toggleable presenter notes.
                </p>
              </div>

              <div className="lg:col-span-2 bg-[#faf9f7] border border-[#e4dee9] rounded-xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div className="max-w-lg">
                  <div className="w-10 h-10 rounded-lg bg-[#ede9fe] text-[#6d28d9] flex items-center justify-center mb-5">
                    <Download className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#1c1921]">
                    04. Portable exports &amp; local backups
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#4a4354]">
                    Export editable JSON projects, high-DPI PNG slides, server-generated multi-page PDF decks, or print-friendly layouts. Restore an entire workspace backup anytime.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="px-5 py-2.5 text-sm font-semibold text-[#1c1921] bg-white hover:bg-[#f4f1f8] border border-[#e4dee9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open studio
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Templates Preview Strip */}
        <section id="templates" className="max-w-[1280px] mx-auto px-6 py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-[-0.025em] text-[#1c1921]">
                Start from eight curated deck structures
              </h2>
              <p className="mt-2 text-[16px] text-[#4a4354]">
                Every template opens as fully editable shapes, text, charts, and tables.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#6d28d9] hover:text-[#5b21b6] whitespace-nowrap cursor-pointer"
            >
              <LayoutTemplate className="w-4 h-4" />
              Use templates in studio
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {BUILT_IN_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="group bg-white border border-[#e4dee9] rounded-xl overflow-hidden hover:border-[#b5a6c7] transition-colors flex flex-col"
              >
                <div className="aspect-[16/9] bg-[#f4f1f8] overflow-hidden border-b border-[#e4dee9] relative">
                  <ScaledSlideFrame
                    slide={tpl.slides[0]}
                    dimensions={tpl.dimensions}
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-[#6d28d9] font-medium">
                      {tpl.category} · {tpl.slides.length} slides
                    </div>
                    <h3 className="mt-1 font-display text-[17px] font-semibold text-[#1c1921]">
                      {tpl.title}
                    </h3>
                  </div>
                  <p className="mt-2 text-xs text-[#6f667d] leading-relaxed">{tpl.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Workflow Band */}
        <section id="workflow" className="bg-[#f4f1f8] border-t border-[#e4dee9] py-20">
          <div className="max-w-[1280px] mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-5">
                <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-[-0.025em] text-[#1c1921]">
                  From blank canvas to finished PDF in three steps.
                </h2>
                <div className="mt-8 space-y-6">
                  <div className="border-t border-[#d1c7dd] pt-4">
                    <div className="font-display text-lg font-semibold text-[#1c1921]">
                      01. Pick dimensions &amp; theme
                    </div>
                    <p className="mt-1 text-sm text-[#4a4354]">
                      Choose 16:9 widescreen, 4:3 standard, or custom dimensions paired with built-in or saved custom themes.
                    </p>
                  </div>
                  <div className="border-t border-[#d1c7dd] pt-4">
                    <div className="font-display text-lg font-semibold text-[#1c1921]">
                      02. Compose &amp; organize slides
                    </div>
                    <p className="mt-1 text-sm text-[#4a4354]">
                      Reorder thumbnails, insert uploaded imagery from your asset library, tweak chart series, and record presenter notes.
                    </p>
                  </div>
                  <div className="border-t border-[#d1c7dd] pt-4">
                    <div className="font-display text-lg font-semibold text-[#1c1921]">
                      03. Present or export anywhere
                    </div>
                    <p className="mt-1 text-sm text-[#4a4354]">
                      Launch slideshow mode immediately or export editable JSON, crisp PNG slides, and PDF presentations.
                    </p>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-7">
                <div className="rounded-xl overflow-hidden border border-[#e4dee9] bg-white aspect-[16/10]">
                  <img
                    src={STUDIO_IMAGES.portfolioArch}
                    alt="Warm architectural plaster gallery representing editorial presentation craft"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#1c1921] text-[#d8d2e0] py-10 border-t border-[#383242]">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo dark />
          <div className="text-xs text-[#9c93aa] flex items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Log in
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Create account
            </button>
            <span aria-hidden="true">·</span>
            <span>SlideForge Studio</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
