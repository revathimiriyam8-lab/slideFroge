import React from 'react';

interface BrandLogoProps {
  dark?: boolean;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ dark = false, compact = false }) => {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="5"
          width="17"
          height="13"
          rx="3"
          fill={dark ? '#a78bfa' : '#6d28d9'}
        />
        <rect
          x="9"
          y="10"
          width="17"
          height="13"
          rx="3"
          fill={dark ? '#faf9f7' : '#1c1921'}
          fillOpacity={dark ? '0.92' : '0.92'}
        />
        <rect
          x="12.5"
          y="14"
          width="7"
          height="2"
          rx="1"
          fill={dark ? '#6d28d9' : '#c4b5fd'}
        />
        <rect
          x="12.5"
          y="17.8"
          width="10"
          height="1.6"
          rx="0.8"
          fill={dark ? '#6d28d9' : '#faf9f7'}
          fillOpacity="0.65"
        />
      </svg>
      {!compact && (
        <span
          className={`font-display text-[19px] font-bold tracking-[-0.025em] whitespace-nowrap shrink-0 ${
            dark ? 'text-[#faf9f7]' : 'text-[#1c1921]'
          }`}
        >
          SlideForge
        </span>
      )}
    </span>
  );
};
