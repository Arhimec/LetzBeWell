import { describe, expect, it } from 'vitest';
import { ValidationError } from '@/lib/errors';
import {
  assertSafeUrl,
  isSafeUrl,
  normalizeAndValidateSlug,
  sanitizeRichHtml,
  slugifyTitle,
  validateAndSanitizeBlockContent,
} from '@/modules/page-cms';

describe('Page CMS Slug & URL Policies', () => {
  it('slugifies plain-language titles with accents and punctuation cleanly', () => {
    expect(slugifyTitle('Parents & Kids — Émotions!')).toBe('parents-kids-emotions');
    expect(slugifyTitle('   Mindful   Mornings 2026   ')).toBe('mindful-mornings-2026');
  });

  it('rejects reserved application routes and protects system home slug', () => {
    expect(() => normalizeAndValidateSlug('api')).toThrow(ValidationError);
    expect(() => normalizeAndValidateSlug('events')).toThrow(ValidationError);
    expect(() => normalizeAndValidateSlug('programs')).toThrow(ValidationError);
    expect(() => normalizeAndValidateSlug('chat')).toThrow(ValidationError);
    expect(() => normalizeAndValidateSlug('home')).toThrow(ValidationError);
    expect(normalizeAndValidateSlug('home', { allowSystemHome: true })).toBe('home');
    expect(normalizeAndValidateSlug('Our Story!')).toBe('our-story');
  });

  it('allows relative, https, http, and mailto URLs while rejecting unsafe schemes', () => {
    expect(isSafeUrl('/events')).toBe(true);
    expect(isSafeUrl('#pillars')).toBe(true);
    expect(isSafeUrl('https://letzbewell.lu/guide')).toBe(true);
    expect(isSafeUrl('mailto:hello@letzbewell.lu')).toBe(true);

    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeUrl('//evil.example/phish')).toBe(false);
    expect(() => assertSafeUrl('javascript:void(0)', 'CTA link')).toThrow(ValidationError);
  });
});

describe('HTML Allowlist Sanitization & Typed Block Validation', () => {
  it('strips scripts, iframes, inline event handlers, and javascript: links while preserving safe formatting', () => {
    const dirty = `
      <h2>Welcome</h2>
      <p>Hello <strong>Luxembourg</strong> &amp; <em>families</em>!</p>
      <script>alert('xss')</script>
      <img src="x" onerror="alert(1)" />
      <iframe src="https://evil.example"></iframe>
      <p><a href="javascript:alert(1)">Bad link</a></p>
      <p><a href="https://www.kjt.lu">Safe external</a></p>
      <p><a href="/programs">Safe internal</a></p>
    `;

    const clean = sanitizeRichHtml(dirty);
    expect(clean).toContain('<h2>Welcome</h2>');
    expect(clean).toContain('<strong>Luxembourg</strong>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toContain('javascript:');
    expect(clean).toContain('href="https://www.kjt.lu"');
    expect(clean).toContain('rel="noopener noreferrer"');
    expect(clean).toContain('href="/programs"');
  });

  it('validates all 6 block types and rejects unsafe CTA URLs or empty sanitized HTML', () => {
    const hero = validateAndSanitizeBlockContent('hero', {
      headline: 'Welcome to LetzBeWell',
      subheadline: 'Everyday wellbeing for Luxembourg.',
      ctaButtons: [{ label: 'Events', href: '/events', variant: 'primary' }],
    });
    expect('headline' in hero && hero.headline).toBe('Welcome to LetzBeWell');

    const cta = validateAndSanitizeBlockContent('cta_banner', {
      heading: 'Join a Circle',
      body: 'Monthly caregiver support evenings.',
      primaryCta: { label: 'Register', href: '/events' },
      tone: 'mint',
    });
    expect('primaryCta' in cta && cta.primaryCta.href).toBe('/events');

    const gallery = validateAndSanitizeBlockContent('image_gallery', {
      heading: 'Atelier Photos',
      images: [{ url: '/api/media/550e8400-e29b-41d4-a716-446655440000', alt: 'Atelier' }],
    });
    expect('images' in gallery && gallery.images).toHaveLength(1);

    // Reject script-only rich_text that sanitizes to empty string
    expect(() =>
      validateAndSanitizeBlockContent('rich_text', {
        heading: 'Bad',
        bodyHtml: '<script>alert(1)</script>',
        tone: 'neutral',
      })
    ).toThrow(ValidationError);

    // Reject javascript: link in feature_cards
    expect(() =>
      validateAndSanitizeBlockContent('feature_cards', {
        heading: 'Cards',
        cards: [
          {
            title: 'Card 1',
            description: 'Desc',
            linkHref: 'javascript:alert(1)',
          },
        ],
      })
    ).toThrow();
  });

  it('validates optional editable image fields, normalizes cleared values, and rejects unsafe image URLs', () => {
    const mediaId = '550e8400-e29b-41d4-a716-446655440000';
    const mediaUrl = `/api/media/${mediaId}`;

    const heroWithPhoto = validateAndSanitizeBlockContent('hero', {
      headline: 'Welcome',
      subheadline: 'Subtitle',
      showBrandEmblem: true,
      imageUrl: mediaUrl,
      imageMediaId: mediaId,
      imageAlt: 'Workshop hero',
      ctaButtons: [],
      stats: [],
    });
    expect('imageUrl' in heroWithPhoto && heroWithPhoto.imageUrl).toBe(mediaUrl);

    const clearedRichText = validateAndSanitizeBlockContent('rich_text', {
      heading: 'Story',
      bodyHtml: '<p>Hello</p>',
      tone: 'neutral',
      imageUrl: '',
      imageMediaId: '',
      imageAlt: '',
      imageCaption: '',
    });
    expect('imageUrl' in clearedRichText && clearedRichText.imageUrl).toBeUndefined();
    expect('imageMediaId' in clearedRichText && clearedRichText.imageMediaId).toBeUndefined();

    const teamWithPhoto = validateAndSanitizeBlockContent('team_grid', {
      heading: 'Team',
      members: [
        {
          name: 'Claire Meyers',
          initials: 'CM',
          role: 'Founder',
          bio: 'Leads LetzBeWell.',
          accent: 'amber',
          photoUrl: mediaUrl,
          photoMediaId: mediaId,
        },
      ],
    });
    expect('members' in teamWithPhoto && teamWithPhoto.members[0]?.photoUrl).toBe(mediaUrl);

    // Reject unsafe javascript: image URLs across blocks
    expect(() =>
      validateAndSanitizeBlockContent('hero', {
        headline: 'Bad Hero',
        imageUrl: 'javascript:alert(1)',
      })
    ).toThrow();

    expect(() =>
      validateAndSanitizeBlockContent('team_grid', {
        heading: 'Team',
        members: [
          {
            name: 'Claire',
            initials: 'CM',
            role: 'Founder',
            bio: 'Bio',
            accent: 'amber',
            photoUrl: 'javascript:alert(1)',
          },
        ],
      })
    ).toThrow();
  });
});
