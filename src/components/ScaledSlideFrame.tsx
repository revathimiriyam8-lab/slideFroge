import React, { useEffect, useRef, useState } from 'react';
import type { Slide, SlideDimensions } from '../types/slideforge.ts';
import { SlideRenderer } from './SlideRenderer.tsx';

interface ScaledSlideFrameProps {
  slide: Slide;
  dimensions: SlideDimensions;
  className?: string;
}

export const ScaledSlideFrame: React.FC<ScaledSlideFrameProps> = ({
  slide,
  dimensions,
  className = '',
}) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => {
