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
