import type { AccentTone } from '@/modules/page-cms';

export interface ToneStyleSet {
  badgeBg: string;
  badgeText: string;
  cardBg: string;
  border: string;
  accentText: string;
  avatarBg: string;
  avatarText: string;
}

const TONE_MAP: Record<AccentTone, ToneStyleSet> = {
  amber: {
    badgeBg: 'bg-primary-light',
    badgeText: 'text-primary-dark',
    cardBg: 'bg-primary-light/70',
    border: 'border-primary/35',
    accentText: 'text-primary-dark',
    avatarBg: 'bg-primary-light border-primary/40',
    avatarText: 'text-primary-dark',
  },
  mint: {
    badgeBg: 'bg-secondary-light',
    badgeText: 'text-secondary-dark',
    cardBg: 'bg-secondary-light/70',
    border: 'border-secondary/35',
    accentText: 'text-secondary-dark',
    avatarBg: 'bg-secondary-light border-secondary/40',
    avatarText: 'text-secondary-dark',
  },
  coral: {
    badgeBg: 'bg-tertiary-light',
    badgeText: 'text-tertiary-dark',
    cardBg: 'bg-tertiary-light/70',
    border: 'border-tertiary/35',
    accentText: 'text-tertiary-dark',
    avatarBg: 'bg-tertiary-light border-tertiary/40',
    avatarText: 'text-tertiary-dark',
  },
  neutral: {
    badgeBg: 'bg-surface',
    badgeText: 'text-ink',
    cardBg: 'bg-surfaceLight',
    border: 'border-neutralTone/25',
    accentText: 'text-ink',
    avatarBg: 'bg-surface border-neutralTone/30',
    avatarText: 'text-ink',
  },
};

export function getToneStyles(tone: AccentTone = 'neutral'): ToneStyleSet {
  return TONE_MAP[tone] ?? TONE_MAP.neutral;
}

export function isInternalHref(href: string): boolean {
  return href.startsWith('/') || href.startsWith('#');
}
