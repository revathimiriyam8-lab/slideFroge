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
        }}
      >
        {slide.background.type === 'image' && slide.background.imageUrl && (
          <img
            src={slide.background.imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            style={{ opacity: slide.background.imageOpacity ?? 1 }}
          />
        )}
        {slide.elements.map((el) => (
          <div
            key={el.id}
            style={{
              position: 'absolute',
              left: el.x,
              top: el.y,
              width: el.width,
              height: el.height,
              opacity: el.opacity ?? 1,
              transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
              transformOrigin: 'center center',
            }}
          >
            <ElementVisual element={el} />
          </div>
        ))}
      </div>
    </div>
  );
};
