import React from 'react';
import { getSlideBackgroundCss } from '../lib/slideOperations.ts';
import type { Slide, SlideDimensions } from '../types/slideforge.ts';
import { ElementVisual } from './ElementVisual.tsx';

interface SlideRendererProps {
  slide: Slide;
  dimensions: SlideDimensions;
  scale: number;
  className?: string;
}

export const SlideRenderer: React.FC<SlideRendererProps> = ({
  slide,
  dimensions,
  scale,
  className = '',
}) => {
  const scaledW = dimensions.width * scale;
  const scaledH = dimensions.height * scale;

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      style={{ width: scaledW, height: scaledH }}
    >
      <div
        className="relative origin-top-left"
        style={{
          width: dimensions.width,
          height: dimensions.height,
          transform: `scale(${scale})`,
          ...getSlideBackgroundCss(slide.background),
