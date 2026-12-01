import { describe, expect, it } from 'vitest';
import {
  attachProjectPhotoSchema,
  createProjectSchema,
  createResourceSchema,
  toProjectPhotoDTO,
  toProjectSummaryDTO,
  toResourceDTO,
  validateExternalHttpUrl,
} from '@/modules/resources-showcase';

describe('Resources & Showcase Domain Logic', () => {
  it('validates http/https external URLs and rejects unsafe or malformed schemes', () => {
    expect(validateExternalHttpUrl('https://www.kjt.lu/en')).toBe('https://www.kjt.lu/en');
    expect(validateExternalHttpUrl('http://example.org/resource')).toBe(
      'http://example.org/resource'
    );

    expect(() => validateExternalHttpUrl('')).toThrow(/required/i);
    expect(() => validateExternalHttpUrl('not-a-url')).toThrow(/valid http/i);
    expect(() => validateExternalHttpUrl('javascript:alert(1)')).toThrow(/http:\/\/ or https:\/\//);
    expect(() => validateExternalHttpUrl('data:text/html,<script>alert(1)</script>')).toThrow(
      /http:\/\/ or https:\/\//
    );
    expect(() => validateExternalHttpUrl('file:///etc/passwd')).toThrow(/http:\/\/ or https:\/\//);
  });

  it('maps ResourceDTO with resolved media metadata and altText fallback', () => {
    const baseEntity = {
      id: '11111111-1111-4111-8111-111111111111',
      type: 'file' as const,
      title: 'Emotion Wheel',
      summary: 'Multilingual poster.',
      tag: 'Kids',
      badge: 'PDF',
      author: 'Team',
      publishedAt: '2026-11-01T10:00:00Z',
      articleHtml: null,
      externalUrl: null,
      mediaAssetId: '22222222-2222-4222-8222-222222222222',
      altText: '',
      createdAt: '2026-11-01T10:00:00Z',
      updatedAt: '2026-11-01T10:00:00Z',
    };

    const withMedia = toResourceDTO(baseEntity, {
      id: '22222222-2222-4222-8222-222222222222',
      originalFilename: 'emotion-wheel.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 24576,
      altText: 'Wheel poster alt',
    });

    expect(withMedia.mediaUrl).toBe('/api/media/22222222-2222-4222-8222-222222222222');
    expect(withMedia.downloadUrl).toBe('/api/media/22222222-2222-4222-8222-222222222222?download=1');
    expect(withMedia.fileSizeBytes).toBe(24576);
    expect(withMedia.originalFilename).toBe('emotion-wheel.pdf');
    expect(withMedia.altText).toBe('Wheel poster alt');

    const withoutMedia = toResourceDTO({ ...baseEntity, mediaAssetId: null }, null);
    expect(withoutMedia.mediaUrl).toBeNull();
    expect(withoutMedia.downloadUrl).toBeNull();
    expect(withoutMedia.fileSizeBytes).toBeNull();
  });

  it('maps ProjectSummaryDTO and ProjectPhotoDTO cleanly', () => {
    const summary = toProjectSummaryDTO(
      {
        id: '33333333-3333-4333-8333-333333333333',
        title: 'EmotiKids',
        status: 'present',
        beneficiary: 'Kids',
        location: 'Luxembourg City',
        dateLabel: '2025 - Present',
        summary: 'Weekly ateliers.',
        impact: '620+ kids',
        presetTheme: 'amber',
        coverMediaId: '44444444-4444-4444-8444-444444444444',
        createdAt: '2026-11-01T10:00:00Z',
        updatedAt: '2026-11-01T10:00:00Z',
      },
      3
    );
    expect(summary.coverUrl).toBe('/api/media/44444444-4444-4444-8444-444444444444');
    expect(summary.photoCount).toBe(3);

    const photo = toProjectPhotoDTO(
      {
        id: '55555555-5555-4555-8555-555555555555',
        projectId: summary.id,
        mediaAssetId: '44444444-4444-4444-8444-444444444444',
        caption: 'Circle time',
        sortOrder: 0,
        createdAt: '2026-11-01T10:00:00Z',
      },
      'Children seated in circle'
    );
    expect(photo.url).toBe('/api/media/44444444-4444-4444-8444-444444444444');
    expect(photo.altText).toBe('Children seated in circle');
  });

  it('validates Zod resource, project, and photo attachment schemas', () => {
    expect(
      createResourceSchema.safeParse({
        type: 'article',
        title: 'Mindful Breathing',
        summary: 'Short guide.',
        tag: 'Kids',
        articleHtml: '<p>Breathe in slowly.</p>',
      }).success
    ).toBe(true);

    expect(
      createResourceSchema.safeParse({
        type: 'video',
        title: 'Bad type',
        summary: 'Summary',
        tag: 'Kids',
      }).success
    ).toBe(false);

    expect(
      createProjectSchema.safeParse({
        title: 'Summer Camp',
        status: 'past',
        beneficiary: 'Kids',
        location: 'Mullerthal',
        summary: 'Five weeks in nature.',
        presetTheme: 'mint',
      }).success
    ).toBe(true);

    expect(
      attachProjectPhotoSchema.safeParse({
        mediaAssetId: 'not-a-uuid',
      }).success
    ).toBe(false);
  });
});
