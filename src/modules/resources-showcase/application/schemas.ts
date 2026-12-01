import { z } from 'zod';
import { ValidationError } from '@/lib/errors';
import { PROJECT_STATUSES, PROJECT_THEMES, RESOURCE_TYPES } from '../domain/entities';

export const resourceTypeQuerySchema = z.enum(RESOURCE_TYPES);
export const projectStatusQuerySchema = z.enum(PROJECT_STATUSES);
export const projectThemeSchema = z.enum(PROJECT_THEMES);

export function validateExternalHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new ValidationError('External URL is required for link resources');
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ValidationError('External URL must be a valid http(s) URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ValidationError('External URL must use http:// or https://');
  }
  return parsed.toString();
}

export const createResourceSchema = z.object({
  type: resourceTypeQuerySchema,
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(200),
  summary: z.string().trim().min(2, 'Summary must be at least 2 characters').max(1000),
  tag: z.string().trim().min(1, 'Tag is required').max(80),
  badge: z.string().trim().max(80).default(''),
  author: z.string().trim().max(120).default(''),
  publishedAt: z
    .string()
    .trim()
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: 'publishedAt must be a valid ISO timestamp',
    })
    .optional(),
  articleHtml: z.string().max(100_000).optional().nullable(),
  externalUrl: z.string().trim().max(2048).optional().nullable(),
  mediaAssetId: z.string().uuid('mediaAssetId must be a valid UUID').optional().nullable(),
  altText: z.string().trim().max(300).default(''),
});

export const updateResourceSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(200).optional(),
  summary: z.string().trim().min(2, 'Summary must be at least 2 characters').max(1000).optional(),
  tag: z.string().trim().min(1, 'Tag is required').max(80).optional(),
  badge: z.string().trim().max(80).optional(),
  author: z.string().trim().max(120).optional(),
  publishedAt: z
    .string()
    .trim()
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: 'publishedAt must be a valid ISO timestamp',
    })
    .optional(),
  articleHtml: z.string().max(100_000).optional().nullable(),
  externalUrl: z.string().trim().max(2048).optional().nullable(),
  mediaAssetId: z.string().uuid('mediaAssetId must be a valid UUID').optional().nullable(),
  altText: z.string().trim().max(300).optional(),
});

export const createProjectSchema = z.object({
  title: z.string().trim().min(2, 'Project title must be at least 2 characters').max(200),
  status: projectStatusQuerySchema,
  beneficiary: z.string().trim().min(2, 'Beneficiary is required').max(120),
  location: z.string().trim().min(2, 'Location is required').max(160),
  dateLabel: z.string().trim().max(80).default(''),
  summary: z.string().trim().min(2, 'Summary is required').max(2000),
  impact: z.string().trim().max(500).default(''),
  presetTheme: projectThemeSchema.default('amber'),
  coverMediaId: z.string().uuid('coverMediaId must be a valid UUID').optional().nullable(),
});

export const updateProjectSchema = z.object({
  title: z.string().trim().min(2, 'Project title must be at least 2 characters').max(200).optional(),
  status: projectStatusQuerySchema.optional(),
  beneficiary: z.string().trim().min(2, 'Beneficiary is required').max(120).optional(),
  location: z.string().trim().min(2, 'Location is required').max(160).optional(),
  dateLabel: z.string().trim().max(80).optional(),
  summary: z.string().trim().min(2, 'Summary is required').max(2000).optional(),
  impact: z.string().trim().max(500).optional(),
  presetTheme: projectThemeSchema.optional(),
  coverMediaId: z.string().uuid('coverMediaId must be a valid UUID').optional().nullable(),
});

export const attachProjectPhotoSchema = z.object({
  mediaAssetId: z.string().uuid('mediaAssetId must be a valid UUID'),
  caption: z.string().trim().max(300).default(''),
  setAsCover: z.boolean().default(false),
});
