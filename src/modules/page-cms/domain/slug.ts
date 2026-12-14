import { ValidationError } from '@/lib/errors';

export const RESERVED_SLUGS = new Set([
  'api',
  'media',
  'login',
  'logout',
  'admin',
  '_next',
  'events',
  'programs',
  'resources',
  'projects',
  'contact',
  'chat',
]);

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Converts a plain-language page title into a clean kebab-case URL slug.
 */
export function slugifyTitle(title: string): string {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * Validates and normalizes a page slug, guarding against reserved system route prefixes.
 */
export function normalizeAndValidateSlug(
  rawSlug: string,
  options?: { allowSystemHome?: boolean }
): string {
  const normalized = slugifyTitle(rawSlug);
  if (!normalized || normalized.length > 80 || !SLUG_REGEX.test(normalized)) {
    throw new ValidationError(
      'Page slug must contain lowercase letters, numbers, and hyphens only (1-80 characters).'
    );
  }

  if (RESERVED_SLUGS.has(normalized)) {
    throw new ValidationError(
      `The web address "/${normalized}" is reserved by the application. Please choose a different slug.`
    );
  }

  if (normalized === 'home' && !options?.allowSystemHome) {
    throw new ValidationError('The "home" slug is reserved for the root landing page.');
  }

  return normalized;
}
