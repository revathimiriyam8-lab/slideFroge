import React, { useState } from 'react';
import { Download, FileJson, FileText, Image as ImageIcon, Loader2, Printer, X } from 'lucide-react';
import { api } from '../lib/api.ts';
import { renderSlideToPngBlob, triggerBlobDownload } from '../lib/pngExporter.ts';
import type { Presentation } from '../types/slideforge.ts';
import { SlideRenderer } from './SlideRenderer.tsx';

interface ExportModalProps {
  presentation: Presentation;
  activeSlideIndex: number;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  presentation,
  activeSlideIndex,
  onClose,
}) => {
  const [busy, setBusy] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const safeSlug =
    presentation.title
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'slideforge-deck';

  const handleExportJson = () => {
    setError(null);
    const payload = {
      title: presentation.title,
      description: presentation.description,
      category: presentation.category,
      themeId: presentation.themeId,
      themeSnapshot: presentation.themeSnapshot,
      dimensions: presentation.dimensions,
      slides: presentation.slides,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    triggerBlobDownload(blob, `${safeSlug}.slideforge.json`);
    setStatusMessage('Editable JSON project downloaded.');
  };

  const handleExportCurrentPng = async () => {
    setError(null);
    setStatusMessage(null);
    setBusy('png-one');
    try {
      const slide = presentation.slides[activeSlideIndex] || presentation.slides[0];
      const blob = await renderSlideToPngBlob(slide, presentation.dimensions, 2);
      triggerBlobDownload(blob, `${safeSlug}-slide-${activeSlideIndex + 1}.png`);
      setStatusMessage(`Exported Slide ${activeSlideIndex + 1} as a 2× PNG image.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export PNG.');
    } finally {
      setBusy(null);
    }
  };

  const handleExportAllPng = async () => {
    setError(null);
    setStatusMessage(null);
    setBusy('png-all');
    try {
      for (let i = 0; i < presentation.slides.length; i++) {
        const blob = await renderSlideToPngBlob(presentation.slides[i], presentation.dimensions, 2);
        triggerBlobDownload(blob, `${safeSlug}-slide-${String(i + 1).padStart(2, '0')}.png`);
        await new Promise((r) => setTimeout(r, 180));
      }
      setStatusMessage(`Exported all ${presentation.slides.length} slides as PNG images.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export slide images.');
    } finally {
      setBusy(null);
    }
  };

  const handleExportPdf = async () => {
    setError(null);
    setStatusMessage(null);
    setBusy('pdf');
    try {
      await api.presentations.exportPdf(presentation.id, presentation.title);
      setStatusMessage('Multi-page PDF presentation generated and downloaded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF generation failed.');
    } finally {
      setBusy(null);
    }
  };

  const handlePrint = () => {
    setError(null);
    window.print();
  };

  return (
    <>
      <div
        className="sf-no-print fixed inset-0 z-50 flex items-center justify-center bg-[#1c1921]/50 backdrop-blur-[2px] p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-modal-title"
        onClick={onClose}
      >
        <div
          className="relative w-full max-w-2xl bg-white border border-[#e4dee9] rounded-xl p-6 sm:p-8 shadow-xl max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="absolute top-5 right-5 p-2 rounded-lg text-[#6f667d] hover:text-[#1c1921] hover:bg-[#f4f1f8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <h2 id="export-modal-title" className="font-display text-2xl font-bold text-[#1c1921]">
            Export &amp; print deck
          </h2>
          <p className="mt-1 text-sm text-[#6f667d] tabular-nums">
            {presentation.title} · {presentation.slides.length} slides · {presentation.dimensions.width} × {presentation.dimensions.height} px
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={handleExportJson}
              className="p-4 border border-[#e4dee9] hover:border-[#6d28d9] hover:bg-[#faf9f7] rounded-xl text-left transition-colors cursor-pointer"
            >
              <div className="w-9 h-9 rounded-lg bg-[#ede9fe] text-[#6d28d9] flex items-center justify-center mb-3">
                <FileJson className="w-4 h-4" />
              </div>
              <div className="text-sm font-semibold text-[#1c1921]">Editable JSON Project</div>
              <p className="mt-1 text-xs text-[#6f667d] leading-relaxed">
                Full slide structure, objects, notes, and theme snapshot ready to re-import anytime.
              </p>
            </button>

            <button
              type="button"
              disabled={busy !== null}
              onClick={handleExportPdf}
              className="p-4 border border-[#e4dee9] hover:border-[#6d28d9] hover:bg-[#faf9f7] rounded-xl text-left transition-colors cursor-pointer disabled:opacity-60"
            >
              <div className="w-9 h-9 rounded-lg bg-[#ede9fe] text-[#6d28d9] flex items-center justify-center mb-3">
                {busy === 'pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              </div>
              <div className="text-sm font-semibold text-[#1c1921]">PDF Presentation</div>
              <p className="mt-1 text-xs text-[#6f667d] leading-relaxed">
                Server-generated multi-page PDF matching exact slide dimensions and aspect ratio.
              </p>
            </button>

            <button
              type="button"
              disabled={busy !== null}
              onClick={handleExportCurrentPng}
              className="p-4 border border-[#e4dee9] hover:border-[#6d28d9] hover:bg-[#faf9f7] rounded-xl text-left transition-colors cursor-pointer disabled:opacity-60"
            >
              <div className="w-9 h-9 rounded-lg bg-[#f4f1f8] text-[#1c1921] flex items-center justify-center mb-3">
                {busy === 'png-one' ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
              </div>
              <div className="text-sm font-semibold text-[#1c1921]">Current Slide as PNG</div>
              <p className="mt-1 text-xs text-[#6f667d] leading-relaxed">
                Exports Slide {activeSlideIndex + 1} at 2× resolution using client-side Canvas rendering.
              </p>
            </button>

            <button
              type="button"
              disabled={busy !== null}
              onClick={handleExportAllPng}
              className="p-4 border border-[#e4dee9] hover:border-[#6d28d9] hover:bg-[#faf9f7] rounded-xl text-left transition-colors cursor-pointer disabled:opacity-60"
            >
              <div className="w-9 h-9 rounded-lg bg-[#f4f1f8] text-[#1c1921] flex items-center justify-center mb-3">
                {busy === 'png-all' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              </div>
              <div className="text-sm font-semibold text-[#1c1921]">All Slides as PNGs</div>
              <p className="mt-1 text-xs text-[#6f667d] leading-relaxed">
                Downloads each slide individually at high resolution for social posts or handouts.
              </p>
            </button>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="mt-4 w-full py-2.5 px-4 border border-[#e4dee9] hover:bg-[#f4f1f8] rounded-lg text-sm font-semibold text-[#1c1921] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Open print-friendly slide layout
          </button>

          {statusMessage && (
            <div className="mt-4 px-3.5 py-2.5 text-xs font-medium text-[#4c1d95] bg-[#ede9fe] rounded-lg">
              {statusMessage}
            </div>
          )}
          {error && (
            <div className="mt-4 px-3.5 py-2.5 text-xs font-medium text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded-lg">
              {error}
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-[#e4dee9] text-xs text-[#6f667d] leading-relaxed">
            <strong className="font-semibold text-[#4a4354]">Export fidelity note:</strong> JSON preserves 100% of editable slide data. PDF uses standard Helvetica/Times/Courier metrics and stepped gradient bands, and vector icon glyphs render as simplified circular monogram badges in PDF and PNG exports. Use the browser Print layout (Save as PDF) for exact webfont and Lucide icon fidelity.
          </div>
        </div>
      </div>

      {/* Dedicated print-only slide sheet */}
      <div className="hidden sf-print-only">
        {presentation.slides.map((slide, idx) => (
          <div key={slide.id} className="sf-print-slide-page p-2">
            <SlideRenderer
              slide={slide}
              dimensions={presentation.dimensions}
              scale={Math.min(0.76, 940 / presentation.dimensions.width)}
            />
            {slide.notes && (
              <div className="mt-2 pt-2 border-t border-[#e4dee9] text-xs text-[#4a4354]">
                <strong>Slide {idx + 1} Notes:</strong> {slide.notes}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
};
