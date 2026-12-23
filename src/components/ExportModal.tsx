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

