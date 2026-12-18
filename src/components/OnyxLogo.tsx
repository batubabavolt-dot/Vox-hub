import React from 'react';

interface OnyxLogoProps {
  size?: number;
  className?: string;
}

export const OnyxLogo: React.FC<OnyxLogoProps> = ({ size = 40, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="onyxRim" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="50%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#FB923C" />
        </linearGradient>
        <linearGradient id="onyxFacetTop" x1="32" y1="10" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#090D18" />
        </linearGradient>
        <linearGradient id="onyxFacetLeft" x1="12" y1="22" x2="32" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#111827" />
          <stop offset="100%" stopColor="#030712" />
        </linearGradient>
        <linearGradient id="onyxFacetRight" x1="52" y1="22" x2="32" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>

      {/* Outer subtle prism hexagon ring */}
      <path
        d="M32 4L56.25 18V46L32 60L7.75 46V18L32 4Z"
        stroke="url(#onyxRim)"
        strokeWidth="2.2"
        strokeOpacity="0.85"
      />

      {/* Faceted obsidian gem */}
      <path d="M32 10L50 20.5L32 31L14 20.5L32 10Z" fill="url(#onyxFacetTop)" />
      <path d="M14 20.5L32 31V54L14 43.5V20.5Z" fill="url(#onyxFacetLeft)" />
      <path d="M50 20.5L32 31V54L50 43.5V20.5Z" fill="url(#onyxFacetRight)" />

      {/* Specular crystal edge highlights */}
      <path d="M32 10V31M14 20.5L32 31L50 20.5M32 31V54" stroke="url(#onyxRim)" strokeWidth="1.4" strokeOpacity="0.7" />

      {/* Inner core aperture */}
      <circle cx="32" cy="31" r="4.2" fill="#0B1120" stroke="#10B981" strokeWidth="1.5" />
      <circle cx="32" cy="31" r="1.6" fill="#34D399" />
    </svg>
  );
};
