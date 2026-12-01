import type { BeneficiaryGroup } from '@/modules/events-programs';

export const INQUIRY_BASKET_KEY = 'lbw_program_inquiry_basket_v1';

export interface BeneficiaryGroupMeta {
  id: BeneficiaryGroup;
  tabLabel: string;
  title: string;
  subtitle: string;
  description: string;
  badgeClass: string;
  cardTintClass: string;
}

export const BENEFICIARY_GROUP_META: Record<BeneficiaryGroup, BeneficiaryGroupMeta> = {
  kids: {
    id: 'kids',
    tabLabel: 'Kids',
    title: 'Kids & Youth (Ages 4–14)',
    subtitle: 'Building emotional vocabulary, confidence, and kindness through play.',
    description:
      'Age-appropriate ateliers transforming anxiety, friendship boundaries, and focus into hands-on stories and games across Luxembourg schools and Maison Relais.',
    badgeClass: 'bg-primary text-primary-dark',
    cardTintClass: 'bg-primary-light/70 border-primary/35',
  },
  adults: {
    id: 'adults',
    tabLabel: 'Parents & Caregivers',
    title: 'Adults Taking Care of Kids',
    subtitle: 'Nurturing parents, foster families, teachers, and socio-educational staff.',
    description:
      'Non-judgmental circles and accredited training equipping parents and educators with practical stress-regulation and non-violent communication tools.',
    badgeClass: 'bg-secondary text-secondary-dark',
    cardTintClass: 'bg-secondary-light/70 border-secondary/35',
  },
  workplaces: {
    id: 'workplaces',
    tabLabel: 'Workplaces',
    title: 'Human-Centered Workplaces',
    subtitle: 'Sustainable performance through psychological safety and family-aware culture.',
    description:
      'Engaging workshops helping Luxembourg employers prevent burnout and strengthen cohesion — while funding free sessions for underserved children.',
    badgeClass: 'bg-tertiary text-tertiary-dark',
    cardTintClass: 'bg-tertiary-light/70 border-tertiary/35',
  },
  community: {
    id: 'community',
    tabLabel: 'Community',
    title: 'Wider Luxembourg Community',
    subtitle: 'Open festivals, commune partnerships, and intergenerational connection.',
    description:
      'Free weekend ateliers, municipal collaborations, and neighborhood ambassador networks bringing families, seniors, and youth together.',
    badgeClass: 'bg-ink text-canvas',
    cardTintClass: 'bg-surfaceLight border-neutralTone/30',
  },
};

export const BENEFICIARY_GROUP_ORDER: BeneficiaryGroup[] = [
  'kids',
  'adults',
  'workplaces',
  'community',
];

export function isBeneficiaryGroup(value: string | undefined | null): value is BeneficiaryGroup {
  return value === 'kids' || value === 'adults' || value === 'workplaces' || value === 'community';
}

export function toggleProgramInBasket(current: string[], programId: string): string[] {
  if (current.includes(programId)) {
    return current.filter((id) => id !== programId);
  }
  return [...current, programId];
}

export function addProgramToBasket(current: string[], programId: string): string[] {
  if (current.includes(programId)) {
    return current;
  }
  return [...current, programId];
}

export function removeProgramFromBasket(current: string[], programId: string): string[] {
  return current.filter((id) => id !== programId);
}

export function loadBasketIds(storage?: Pick<Storage, 'getItem'>): string[] {
  const store = storage ?? (typeof window !== 'undefined' ? window.sessionStorage : undefined);
  if (!store) return [];
  try {
    const raw = store.getItem(INQUIRY_BASKET_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

export function saveBasketIds(ids: string[], storage?: Pick<Storage, 'setItem'>): void {
  const store = storage ?? (typeof window !== 'undefined' ? window.sessionStorage : undefined);
  if (!store) return;
  try {
    store.setItem(INQUIRY_BASKET_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}
