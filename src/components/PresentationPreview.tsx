import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Grid, Maximize2, Minimize2, StickyNote, X } from 'lucide-react';
import type { Presentation } from '../types/slideforge.ts';
import { ScaledSlideFrame } from './ScaledSlideFrame.tsx';
import { SlideRenderer } from './SlideRenderer.tsx';

interface PresentationPreviewProps {
  presentation: Presentation;
  initialSlideIndex?: number;
  onExit: () => void;
}

export const PresentationPreview: React.FC<PresentationPreviewProps> = ({
  presentation,
  initialSlideIndex = 0,
  onExit,
}) => {
  const [index, setIndex] = useState(
    Math.min(initialSlideIndex, Math.max(0, presentation.slides.length - 1))
  );
  const [showNotes, setShowNotes] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scale, setScale] = useState(0.75);

  const slides = presentation.slides;
  const activeSlide = slides[index] || slides[0];

  useEffect(() => {
    const computeScale = () => {
      const availW = window.innerWidth - (showNotes ? 380 : 64);
      const availH = window.innerHeight - 132;
      const sx = availW / presentation.dimensions.width;
      const sy = availH / presentation.dimensions.height;
      setScale(Math.max(0.25, Math.min(sx, sy)));
    };
    computeScale();
    window.addEventListener('resize', computeScale);
    return () => window.removeEventListener('resize', computeScale);
  }, [presentation.dimensions, showNotes]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showGrid) setShowGrid(false);
        else onExit();
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setIndex((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Home') {
        setIndex(0);
      } else if (e.key === 'End') {
        setIndex(slides.length - 1);
      } else if (e.key.toLowerCase() === 'n') {
        setShowNotes((v) => !v);
      } else if (e.key.toLowerCase() === 'g') {
        setShowGrid((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slides.length, showGrid, onExit]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen API may be restricted inside sandboxed iframes
      setIsFullscreen((v) => !v);
    }
  };

  useEffect(() => {
    return () => {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  const progress = slides.length > 0 ? ((index + 1) / slides.length) * 100 : 100;

  return (
    <div className="fixed inset-0 z-50 bg-[#141118] text-[#faf9f7] flex flex-col">
      {/* Slim progress bar */}
      <div className="h-1 bg-[#2b2535] w-full shrink-0">
        <div
          className="h-full bg-[#a78bfa] transition-transform origin-left duration-200"
          style={{ transform: `scaleX(${progress / 100})` }}
        />
      </div>

      {/* Main Stage */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="flex-1 flex items-center justify-center p-6 overflow-hidden relative">
          {showGrid ? (
            <div className="w-full h-full max-w-6xl overflow-y-auto py-4">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-display text-lg font-semibold">All Slides</h3>
                <button
                  type="button"
                  onClick={() => setShowGrid(false)}
                  className="px-3 py-1.5 text-xs font-medium bg-[#2b2535] hover:bg-[#3a3147] rounded-lg cursor-pointer"
                >
                  Return to slide
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setIndex(idx);
                      setShowGrid(false);
                    }}
                    className={`rounded-lg overflow-hidden border-2 text-left transition-colors cursor-pointer ${
                      idx === index ? 'border-[#a78bfa]' : 'border-[#322b3d] hover:border-[#6f667d]'
                    }`}
                  >
                    <div className="aspect-[16/9] overflow-hidden bg-[#1c1921]">
                      <ScaledSlideFrame
                        slide={s}
                        dimensions={presentation.dimensions}
                      />
                    </div>
                    <div className="px-2.5 py-2 bg-[#1c1921] text-xs flex items-center justify-between">
                      <span className="truncate text-[#e4dee9]">{s.title}</span>
                      <span className="text-[#9c93aa] tabular-nums ml-2">{idx + 1}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="shadow-2xl rounded-sm overflow-hidden">
              <SlideRenderer
                slide={activeSlide}
                dimensions={presentation.dimensions}
                scale={scale}
              />
            </div>
          )}
        </div>

        {/* Presenter Notes Drawer */}
        {showNotes && !showGrid && (
          <aside className="w-[340px] shrink-0 bg-[#1c1921] border-l border-[#322b3d] p-5 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#a78bfa]">
                Presenter Notes
              </h3>
              <span className="text-xs text-[#9c93aa] tabular-nums">
                Slide {index + 1} of {slides.length}
              </span>
            </div>
            <div className="text-sm font-medium text-[#faf9f7] mb-3">{activeSlide.title}</div>
            <div className="flex-1 overflow-y-auto text-sm leading-relaxed text-[#d8d2e0] whitespace-pre-wrap">
              {activeSlide.notes?.trim()
                ? activeSlide.notes
                : 'No presenter notes recorded for this slide.'}
            </div>
            {index < slides.length - 1 && (
              <div className="mt-4 pt-4 border-t border-[#322b3d]">
                <div className="text-xs text-[#9c93aa] mb-1">Up next</div>
                <div className="text-xs font-medium text-[#e4dee9] truncate">
                  {index + 2}. {slides[index + 1].title}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Presenter Control Bar */}
      <div className="h-14 shrink-0 bg-[#1c1921] border-t border-[#322b3d] px-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-semibold truncate">{presentation.title}</span>
          <span className="text-xs text-[#9c93aa] tabular-nums shrink-0">
            {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            aria-label="Previous slide"
            className="p-2 rounded-lg bg-[#2b2535] hover:bg-[#3b3349] disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={index >= slides.length - 1}
            onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
            aria-label="Next slide"
            className="p-2 rounded-lg bg-[#2b2535] hover:bg-[#3b3349] disabled:opacity-35 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            title="Slide grid (G)"
            className={`px-3 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
              showGrid ? 'bg-[#6d28d9] text-white' : 'bg-[#2b2535] hover:bg-[#3b3349] text-[#e4dee9]'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Slides</span>
          </button>
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            title="Presenter notes (N)"
            className={`px-3 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
              showNotes ? 'bg-[#6d28d9] text-white' : 'bg-[#2b2535] hover:bg-[#3b3349] text-[#e4dee9]'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Notes</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title="Toggle fullscreen"
            className="p-2 rounded-lg bg-[#2b2535] hover:bg-[#3b3349] text-[#e4dee9] cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="ml-1 px-3 py-1.5 text-xs font-semibold bg-[#faf9f7] text-[#1c1921] hover:bg-[#eae4f4] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Exit
          </button>
        </div>
      </div>
    </div>
  );
};
