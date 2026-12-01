import crypto from 'node:crypto';
import { ValidationError } from '@/lib/errors';

export const SESSION_COOKIE_NAME = 'lbw_session';
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024; // 20 MB
export const MIN_PASSWORD_LENGTH = 8;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function normalizeEmail(raw: string): string {
  const normalized = raw.trim().toLowerCase();
  if (!normalized || normalized.length > 254 || !EMAIL_REGEX.test(normalized)) {
    throw new ValidationError('Invalid email address');
  }
  return normalized;
}

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function sanitizeFilename(raw: string, fallbackExt: string): string {
  const base = raw
    .replaceAll('\\', '/')
    .split('/')
    .pop() ?? '';

  // Strip control characters, quotes, semicolons, and path traversal dots
  const cleaned = base
    .replace(/[\x00-\x1f\x7f"';<>:|?*]/g, '')
    .replace(/\.{2,}/g, '.')
    .trim();

  if (!cleaned || cleaned === '.') {
    return `file.${fallbackExt}`;
  }

  if (cleaned.length <= 120) {
    return cleaned;
  }

  const dotIdx = cleaned.lastIndexOf('.');
  if (dotIdx > 0 && cleaned.length - dotIdx <= 10) {
    const ext = cleaned.slice(dotIdx);
    return `${cleaned.slice(0, 120 - ext.length)}${ext}`;
  }

  return cleaned.slice(0, 120);
}

export function generateSessionToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  return {
    rawToken,
    tokenHash: hashSessionToken(rawToken),
  };
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function toIsoNoMs(date: Date = new Date()): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}
