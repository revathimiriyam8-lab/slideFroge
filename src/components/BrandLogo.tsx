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
