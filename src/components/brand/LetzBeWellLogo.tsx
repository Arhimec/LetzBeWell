import React from 'react';

export function HeartSunLeafEmblem({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <g stroke="#EBAF06" strokeWidth="4.2" strokeLinecap="round">
        <line x1="74" y1="10" x2="74" y2="19" />
        <line x1="60" y1="15" x2="64" y2="22" />
        <line x1="88" y1="15" x2="84" y2="22" />
        <line x1="98" y1="24" x2="91" y2="29" />
        <line x1="101" y1="38" x2="93" y2="39" />
      </g>
      <path d="M59 35 A 15.5 15.5 0 0 1 89 41 L 59 44 Z" fill="#EBAF06" />
      <path d="M32 34 C 31 23 39 16 47 16 C 48 26 40 33 32 34 Z" fill="#37BC94" />
      <path d="M25 35 C 21 26 24 18 30 17 C 34 25 31 33 25 35 Z" fill="#EBAF06" />
      <path d="M21 48 C 14 43 13 35 18 31 C 24 35 25 43 21 48 Z" fill="#37BC94" />
      <path d="M33 43 C 42 35 58 37 66 47 C 55 47 42 45 33 43 Z" fill="#37BC94" />
      <path d="M27 46 C 31 44 35 45 37 49 C 33 51 29 50 27 46 Z" fill="#E98282" />
      <circle cx="49" cy="62" r="8.5" fill="#37BC94" />
      <circle cx="71" cy="72" r="7" fill="#E98282" />
      <path
        d="M32 38 C 16 54 24 85 57 107 C 58 95 57 86 56 81 C 61 83 66 83 71 80 C 66 77 60 76 55 75 C 47 73 39 76 34 83 C 26 67 27 51 35 41 Z"
        fill="#37BC94"
      />
      <path
        d="M63 54 C 76 47 93 52 96 67 C 99 82 87 96 61 107 C 61 98 60 92 59 87 C 66 87 72 84 77 79 C 82 74 84 68 85 63 C 88 64 89 68 87 74 C 89 65 86 58 78 56 C 72 54 67 55 63 54 Z"
        fill="#E98282"
      />
    </svg>
  );
}

export function BrandHeaderLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5 sm:gap-3 text-left group shrink-0">
      <span
        className={`${
          compact ? 'w-9 h-9' : 'w-10 h-10 md:w-12 md:h-12'
        } rounded-2xl bg-surfaceLight border border-neutralTone/20 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform shrink-0 p-1`}
      >
        <HeartSunLeafEmblem />
      </span>
      <span className="min-w-0">
        <span className="font-headline font-bold text-lg sm:text-xl md:text-[22px] tracking-tight block leading-none">
          <span className="text-[#37BC94]">Letz</span>
          <span className="text-[#EBAF06]">Be</span>
          <span className="text-[#241F1A]">Well</span>
        </span>
        <span className="text-[9px] sm:text-[10px] font-semibold text-muted tracking-[0.08em] uppercase block mt-1">
          Education &amp; Well-Being • Luxembourg
        </span>
      </span>
    </span>
  );
}

export function BrandHeroLockup({ className = 'w-48 sm:w-56 h-auto max-w-full' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 320 225"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="LetzBeWell Education & Well-Being Luxembourg Official Logo"
    >
      <g transform="translate(100, 6)">
        <g stroke="#EBAF06" strokeWidth="4.2" strokeLinecap="round">
          <line x1="74" y1="10" x2="74" y2="19" />
          <line x1="60" y1="15" x2="64" y2="22" />
          <line x1="88" y1="15" x2="84" y2="22" />
          <line x1="98" y1="24" x2="91" y2="29" />
          <line x1="101" y1="38" x2="93" y2="39" />
        </g>
        <path d="M59 35 A 15.5 15.5 0 0 1 89 41 L 59 44 Z" fill="#EBAF06" />
        <path d="M32 34 C 31 23 39 16 47 16 C 48 26 40 33 32 34 Z" fill="#37BC94" />
        <path d="M25 35 C 21 26 24 18 30 17 C 34 25 31 33 25 35 Z" fill="#EBAF06" />
        <path d="M21 48 C 14 43 13 35 18 31 C 24 35 25 43 21 48 Z" fill="#37BC94" />
        <path d="M33 43 C 42 35 58 37 66 47 C 55 47 42 45 33 43 Z" fill="#37BC94" />
        <path d="M27 46 C 31 44 35 45 37 49 C 33 51 29 50 27 46 Z" fill="#E98282" />
        <circle cx="49" cy="62" r="8.5" fill="#37BC94" />
        <circle cx="71" cy="72" r="7" fill="#E98282" />
        <path
          d="M32 38 C 16 54 24 85 57 107 C 58 95 57 86 56 81 C 61 83 66 83 71 80 C 66 77 60 76 55 75 C 47 73 39 76 34 83 C 26 67 27 51 35 41 Z"
          fill="#37BC94"
        />
        <path
          d="M63 54 C 76 47 93 52 96 67 C 99 82 87 96 61 107 C 61 98 60 92 59 87 C 66 87 72 84 77 79 C 82 74 84 68 85 63 C 88 64 89 68 87 74 C 89 65 86 58 78 56 C 72 54 67 55 63 54 Z"
          fill="#E98282"
        />
      </g>
      <text
        x="160"
        y="164"
        textAnchor="middle"
        fontFamily="var(--font-display)"
        fontWeight="700"
        fontSize="40"
        letterSpacing="-0.8"
      >
        <tspan fill="#37BC94">Letz</tspan>
        <tspan fill="#EBAF06">Be</tspan>
        <tspan fill="#241F1A">Well</tspan>
      </text>
      <text
        x="160"
        y="190"
        textAnchor="middle"
        fontFamily="var(--font-sans)"
        fontWeight="600"
        fontSize="10.2"
        letterSpacing="1.7"
        fill="#6E6960"
      >
        EDUCATION &amp; WELL-BEING • LUXEMBOURG
      </text>
    </svg>
  );
}
