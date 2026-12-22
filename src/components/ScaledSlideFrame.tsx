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
      const { width, height } = el.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      const sx = width / dimensions.width;
      const sy = height / dimensions.height;
      setScale(Math.min(sx, sy));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [dimensions.width, dimensions.height]);

  return (
    <div
      ref={boxRef}
      className={`w-full h-full flex items-center justify-center overflow-hidden ${className}`}
    >
      <SlideRenderer slide={slide} dimensions={dimensions} scale={scale} />
    </div>
  );
};
