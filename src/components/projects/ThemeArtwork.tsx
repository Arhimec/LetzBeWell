import React from 'react';
import type { ProjectTheme } from '@/modules/resources-showcase';

export function ThemeArtwork({
  theme = 'amber',
  className = 'w-full h-full object-cover',
}: {
  theme?: ProjectTheme;
  className?: string;
}) {
  if (theme === 'mint') {
    return (
      <svg
        viewBox="0 0 600 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <rect width="600" height="360" fill="#E8F8F3" />
        <circle cx="480" cy="90" r="85" fill="#37BC94" fillOpacity="0.28" />
        <circle cx="120" cy="280" r="110" fill="#EBAF06" fillOpacity="0.2" />
        <path d="M180 270C180 185 245 125 320 125C320 210 255 270 180 270Z" fill="#37BC94" />
        <path
          d="M310 270C310 205 360 155 425 155C425 220 375 270 310 270Z"
          fill="#114233"
          fillOpacity="0.8"
        />
        <circle cx="235" cy="105" r="22" fill="#EBAF06" />
      </svg>
    );
  }

  if (theme === 'coral') {
    return (
      <svg
        viewBox="0 0 600 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <rect width="600" height="360" fill="#FDF0F0" />
        <circle cx="150" cy="110" r="95" fill="#E98282" fillOpacity="0.3" />
        <circle cx="460" cy="250" r="110" fill="#EBAF06" fillOpacity="0.25" />
        <rect x="170" y="120" width="120" height="120" rx="60" fill="#E98282" />
        <rect x="260" y="100" width="140" height="140" rx="70" fill="#541E1E" fillOpacity="0.82" />
        <circle cx="330" cy="170" r="28" fill="#FDF6E2" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 600 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="600" height="360" fill="#FDF6E2" />
      <circle cx="300" cy="160" r="92" fill="#EBAF06" fillOpacity="0.35" />
      <circle cx="300" cy="160" r="54" fill="#EBAF06" />
      <path
        d="M0 280C140 230 260 250 380 280C470 302 540 270 600 255V360H0V280Z"
        fill="#37BC94"
        fillOpacity="0.35"
      />
      <circle cx="165" cy="110" r="26" fill="#E98282" fillOpacity="0.6" />
    </svg>
  );
}
