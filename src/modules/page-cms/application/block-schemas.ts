import { z } from 'zod';
import { ValidationError } from '@/lib/errors';
import {
  SECTION_BLOCK_TYPES,
  type BlockContent,
  type SectionBlockType,
} from '../domain/entities';
import { isSafeUrl, sanitizeRichHtml } from '../domain/sanitizer';
import { sectionTypographySchema } from '../domain/typography';

const accentSchema = z.enum(['amber', 'mint', 'coral', 'neutral']).default('neutral');

const safeUrlFieldSchema = z
  .string()
  .trim()
  .min(1, 'Link URL is required')
  .max(500)
  .refine(isSafeUrl, {
    message: 'Only relative paths (/...), https://, http://, or mailto: links are allowed',
  });

const optionalSafeUrlFieldSchema = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((val) => (val === '' ? undefined : val))
  .refine((val) => val === undefined || isSafeUrl(val), {
    message: 'Only relative paths (/...), https://, http://, or mailto: links are allowed',
  });

const optionalUuidFieldSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val === '' ? undefined : val))
  .refine((val) => val === undefined || z.string().uuid().safeParse(val).success, {
    message: 'Media ID must be a valid UUID',
  });

const optionalShortText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((val) => (val === '' ? undefined : val));

const ctaButtonSchema = z.object({
  label: z.string().trim().min(1).max(80),
  href: safeUrlFieldSchema,
  variant: z.enum(['primary', 'secondary', 'outlined']).default('primary'),
});

const heroStatSchema = z.object({
  value: z.string().trim().min(1).max(30),
  label: z.string().trim().min(1).max(60),
  accent: accentSchema,
});

export const heroBlockSchema = z.object({
  badge: z.string().trim().max(120).optional(),
  headline: z.string().trim().min(1, 'Headline is required').max(220),
  subheadline: z.string().trim().max(1000).default(''),
  showBrandEmblem: z.boolean().default(false),
  locationBadge: z.string().trim().max(100).optional(),
  imageUrl: optionalSafeUrlFieldSchema,
  imageMediaId: optionalUuidFieldSchema,
  imageAlt: optionalShortText(255),
  ctaButtons: z.array(ctaButtonSchema).max(4).default([]),
  stats: z.array(heroStatSchema).max(4).default([]),
  typography: sectionTypographySchema,
});

export const richTextBlockSchema = z.object({
  eyebrow: z.string().trim().max(80).optional(),
  heading: z.string().trim().min(1, 'Heading is required').max(180),
  bodyHtml: z
    .string()
    .min(1, 'Body content is required')
    .max(30000)
    .transform((html) => sanitizeRichHtml(html)),
  tone: accentSchema,
  imageUrl: optionalSafeUrlFieldSchema,
  imageMediaId: optionalUuidFieldSchema,
  imageAlt: optionalShortText(255),
  imageCaption: optionalShortText(240),
  typography: sectionTypographySchema,
});

const featureCardSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(600),
  badge: z.string().trim().max(60).optional(),
  accent: accentSchema,
  linkLabel: z.string().trim().max(60).optional(),
  linkHref: optionalSafeUrlFieldSchema,
  imageUrl: optionalSafeUrlFieldSchema,
  imageMediaId: optionalUuidFieldSchema,
  imageAlt: optionalShortText(255),
});

export const featureCardsBlockSchema = z.object({
  eyebrow: z.string().trim().max(80).optional(),
  heading: z.string().trim().min(1, 'Heading is required').max(180),
  subtitle: z.string().trim().max(400).optional(),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(3),
  cards: z.array(featureCardSchema).min(1, 'Add at least one card').max(12),
  typography: sectionTypographySchema,
});

const galleryImageSchema = z.object({
  mediaId: optionalUuidFieldSchema,
  url: safeUrlFieldSchema,
  alt: z.string().trim().min(1, 'Alt text is required for accessibility').max(255),
  caption: z.string().trim().max(240).optional(),
});

export const imageGalleryBlockSchema = z.object({
  heading: z.string().trim().max(180).optional(),
  caption: z.string().trim().max(400).optional(),
  images: z.array(galleryImageSchema).min(1, 'Add at least one image').max(24),
  typography: sectionTypographySchema,
});

export const ctaBannerBlockSchema = z.object({
  badge: z.string().trim().max(80).optional(),
  heading: z.string().trim().min(1, 'Heading is required').max(180),
  body: z.string().trim().min(1, 'Body text is required').max(800),
  primaryCta: z.object({
    label: z.string().trim().min(1).max(80),
    href: safeUrlFieldSchema,
  }),
  tone: accentSchema,
  imageUrl: optionalSafeUrlFieldSchema,
  imageMediaId: optionalUuidFieldSchema,
  imageAlt: optionalShortText(255),
  typography: sectionTypographySchema,
});

const teamMemberSchema = z.object({
  name: z.string().trim().min(1).max(120),
  initials: z.string().trim().min(1).max(4),
  role: z.string().trim().min(1).max(120),
  bio: z.string().trim().min(1).max(1000),
  languages: z.string().trim().max(60).optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(6).optional(),
  accent: accentSchema,
  featured: z.boolean().optional(),
  photoUrl: optionalSafeUrlFieldSchema,
  photoMediaId: optionalUuidFieldSchema,
});

export const teamGridBlockSchema = z.object({
  eyebrow: z.string().trim().max(80).optional(),
  heading: z.string().trim().min(1, 'Heading is required').max(180),
  intro: z.string().trim().max(500).optional(),
  members: z.array(teamMemberSchema).min(1, 'Add at least one team member').max(30),
  typography: sectionTypographySchema,
});

export const sectionBlockTypeSchema = z.enum(SECTION_BLOCK_TYPES);

export const createPageSchema = z.object({
  title: z.string().trim().min(1, 'Page title is required').max(120),
  slug: z.string().trim().max(80).optional(),
  description: z.string().trim().max(300).default(''),
  showInNav: z.boolean().default(true),
  navOrder: z.number().int().min(0).max(999).default(10),
});

export const updatePageSchema = z
  .object({
    title: z.string().trim().min(1, 'Page title is required').max(120).optional(),
    slug: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(300).optional(),
    showInNav: z.boolean().optional(),
    navOrder: z.number().int().min(0).max(999).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field must be provided to update a page',
  });

export const createSectionSchema = z.object({
  blockType: sectionBlockTypeSchema,
  content: z.unknown(),
  insertAfterSectionId: z.string().uuid().optional(),
});

export const updateSectionSchema = z.object({
  blockType: sectionBlockTypeSchema.optional(),
  content: z.unknown(),
});

export const reorderSectionsSchema = z.object({
  orderedSectionIds: z.array(z.string().uuid()),
});

export function validateAndSanitizeBlockContent(
  blockType: SectionBlockType,
  rawContent: unknown
): BlockContent {
  switch (blockType) {
    case 'hero':
      return heroBlockSchema.parse(rawContent);
    case 'rich_text': {
      const parsed = richTextBlockSchema.parse(rawContent);
      if (!parsed.bodyHtml) {
        throw new ValidationError('Rich text body cannot be empty after sanitization');
      }
      return parsed;
    }
    case 'feature_cards':
      return featureCardsBlockSchema.parse(rawContent);
    case 'image_gallery':
      return imageGalleryBlockSchema.parse(rawContent);
    case 'cta_banner':
      return ctaBannerBlockSchema.parse(rawContent);
    case 'team_grid':
      return teamGridBlockSchema.parse(rawContent);
    default: {
      const _exhaustive: never = blockType;
      throw new ValidationError(`Unsupported block type: ${String(_exhaustive)}`);
    }
  }
}
