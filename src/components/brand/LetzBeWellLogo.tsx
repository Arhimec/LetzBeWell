import React from 'react';

export const OFFICIAL_LOGO_SRC = '/images/letzbewell-logo.jpg';

export function LetzBeWellEmblem({
  className = 'w-full h-full',
  alt = '',
}: {
  className?: string;
  alt?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={OFFICIAL_LOGO_SRC}
      alt={alt}
      aria-hidden={alt === '' ? true : undefined}
      className={`${className} rounded-full object-contain bg-white`}
    />
  );
}

/**
 * Backward-compatible export pointing to LetzBeWell's official circular logo artwork.
 */
export function HeartSunLeafEmblem({ className = 'w-full h-full' }: { className?: string }) {
  return <LetzBeWellEmblem className={className} />;
}

export function BrandHeaderLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5 sm:gap-3 text-left group shrink-0">
      <span
        className={`${
          compact ? 'w-10 h-10' : 'w-11 h-11 md:w-12 md:h-12'
        } rounded-full bg-white border border-neutralTone/25 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform shrink-0 overflow-hidden p-0.5`}
      >
        <LetzBeWellEmblem className="w-full h-full" />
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

export function BrandHeroLockup({
  className = 'w-48 sm:w-56 max-w-full',
}: {
  className?: string;
}) {
  return (
    <div
      className={`${className} flex flex-col items-center justify-center text-center select-none`}
      role="img"
      aria-label="LetzBeWell Education & Well-Being Luxembourg Official Logo"
    >
      <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full bg-white border border-neutralTone/20 shadow-sm overflow-hidden p-1 flex items-center justify-center">
        <LetzBeWellEmblem
          className="w-full h-full"
          alt="LetzBeWell official emblem"
        />
      </div>
      <div className="mt-3.5 font-headline font-bold text-3xl sm:text-4xl tracking-tight leading-none">
        <span className="text-[#37BC94]">Letz</span>
        <span className="text-[#EBAF06]">Be</span>
        <span className="text-[#241F1A]">Well</span>
      </div>
      <div className="mt-1.5 text-[10px] sm:text-[11px] font-semibold text-muted tracking-[0.14em] uppercase">
        EDUCATION &amp; WELL-BEING • LUXEMBOURG
      </div>
    </div>
  );
}
