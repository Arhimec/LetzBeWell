import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HomeSpotlights } from '@/components/home/HomeSpotlights';
import {
  BENEFICIARY_GROUP_ORDER,
  INQUIRY_BASKET_KEY,
  addProgramToBasket,
  isBeneficiaryGroup,
  loadBasketIds,
  removeProgramFromBasket,
  saveBasketIds,
  toggleProgramInBasket,
} from '@/components/programs/inquiry-basket';
import { ThemeArtwork } from '@/components/projects/ThemeArtwork';
import {
  formatEventDateParts,
  formatFileSize,
  formatIsoDateShort,
  fromDateTimeLocalValue,
  getEmailStatusBadge,
  toDateTimeLocalValue,
} from '@/lib/formatters';
import type { EventDTO } from '@/modules/events-programs';
import type { ProjectSummaryDTO } from '@/modules/resources-showcase';

describe('Bolt 007 Engagement UI Helpers & Presentational Components', () => {
  it('formats event dates, file sizes, datetime-local conversions, and email badges cleanly', () => {
    const parts = formatEventDateParts('2026-12-12T10:00:00Z', '2026-12-12T12:00:00Z');
    expect(parts.month).toBe('DEC');
    expect(parts.day).toBe('12');
    expect(parts.year).toBe('2026');
    expect(parts.timeRange).toBe('10:00 – 12:00');

    expect(formatIsoDateShort('2026-11-14T10:00:00Z')).toContain('2026');
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(2.5 * 1024 * 1024)).toBe('2.5 MB');
    expect(formatFileSize(0)).toBe('');

    const local = toDateTimeLocalValue('2026-12-12T10:30:00Z');
    expect(local).toBe('2026-12-12T10:30');
    expect(fromDateTimeLocalValue(local)).toBe('2026-12-12T10:30:00.000Z');

    expect(getEmailStatusBadge('sent').label).toBe('Email Sent');
    expect(getEmailStatusBadge('logged').label).toBe('Logged (Dev)');
    expect(getEmailStatusBadge('failed').label).toBe('Email Failed');
    expect(getEmailStatusBadge('pending').label).toBe('Pending');
  });

  it('manages the multi-program inquiry basket and sessionStorage persistence safely', () => {
    expect(BENEFICIARY_GROUP_ORDER).toEqual(['kids', 'adults', 'workplaces', 'community']);
    expect(isBeneficiaryGroup('workplaces')).toBe(true);
    expect(isBeneficiaryGroup('unknown')).toBe(false);

    let basket: string[] = [];
    basket = addProgramToBasket(basket, 'prog-1');
    basket = addProgramToBasket(basket, 'prog-1'); // idempotent
    expect(basket).toEqual(['prog-1']);

    basket = toggleProgramInBasket(basket, 'prog-2');
    expect(basket).toEqual(['prog-1', 'prog-2']);

    basket = toggleProgramInBasket(basket, 'prog-1');
    expect(basket).toEqual(['prog-2']);

    basket = removeProgramFromBasket(basket, 'prog-2');
    expect(basket).toEqual([]);

    const memoryStore = new Map<string, string>();
    const fakeStorage = {
      getItem: (key: string) => memoryStore.get(key) ?? null,
      setItem: (key: string, val: string) => {
        memoryStore.set(key, val);
      },
    };

    saveBasketIds(['prog-a', 'prog-b'], fakeStorage);
    expect(loadBasketIds(fakeStorage)).toEqual(['prog-a', 'prog-b']);

    // Corrupted JSON recovers gracefully to empty basket
    memoryStore.set(INQUIRY_BASKET_KEY, '{bad-json');
    expect(loadBasketIds(fakeStorage)).toEqual([]);
  });

  it('renders offline-safe ThemeArtwork SVG covers for amber, mint, and coral themes', () => {
    const amber = renderToStaticMarkup(React.createElement(ThemeArtwork, { theme: 'amber' }));
    const mint = renderToStaticMarkup(React.createElement(ThemeArtwork, { theme: 'mint' }));
    const coral = renderToStaticMarkup(React.createElement(ThemeArtwork, { theme: 'coral' }));

    expect(amber).toContain('#FDF6E2');
    expect(mint).toContain('#E8F8F3');
    expect(coral).toContain('#FDF0F0');
  });

  it('renders HomeSpotlights with featured active initiatives, next event, and safe text escaping', () => {
    const featuredProjects: ProjectSummaryDTO[] = [
      {
        id: 'proj-1',
        title: "O'Connor's Kids & Mindfulness Lab",
        status: 'present',
        beneficiary: 'Kids',
        location: 'Luxembourg City',
        dateLabel: '2026 – Present',
        summary: 'Weekly ateliers for <primary> schools.',
        impact: '620+ kids',
        presetTheme: 'mint',
        coverMediaId: null,
        coverUrl: null,
        photoCount: 0,
        createdAt: '2026-12-01T10:00:00Z',
        updatedAt: '2026-12-01T10:00:00Z',
      },
    ];

    const nextEvent: EventDTO = {
      id: 'evt-1',
      title: 'Mindful Mornings in Luxembourg',
      category: 'Adults',
      startsAt: '2026-12-12T10:00:00Z',
      endsAt: '2026-12-12T12:00:00Z',
      location: 'Abbaye de Neumünster',
      language: 'EN / FR',
      priceLabel: 'Free',
      description: 'Interactive workshop.',
      maxCapacity: 20,
      seatsReserved: 6,
      seatsRemaining: 14,
      isFull: false,
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    };

    const html = renderToStaticMarkup(
      React.createElement(HomeSpotlights, { featuredProjects, nextEvent })
    );

    expect(html).toContain('Featured Active Initiatives');
    expect(html).toContain('O&#x27;Connor&#x27;s Kids &amp; Mindfulness Lab');
    expect(html).toContain('&lt;primary&gt;');
    expect(html).toContain('#E8F8F3'); // SVG fallback artwork
    expect(html).toContain('Next Community Event');
    expect(html).toContain('14 of 20 spots left');
    expect(html).toContain('/events');
  });
});
