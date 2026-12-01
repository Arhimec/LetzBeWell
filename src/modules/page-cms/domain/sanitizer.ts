import sanitizeHtml from 'sanitize-html';
import { ValidationError } from '@/lib/errors';

const ALLOWED_TAGS = [
  'p',
  'h2',
  'h3',
  'h4',
  'strong',
  'b',
  'em',
  'i',
  'u',
  'ul',
  'ol',
  'li',
  'blockquote',
  'br',
  'a',
];

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: {
    a: ['href', 'target', 'rel'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesAppliedToAttributes: ['href'],
  allowProtocolRelative: false,
  disallowedTagsMode: 'discard',
  transformTags: {
    a: (tagName, attribs) => {
      const href = (attribs.href ?? '').trim();
      const nextAttribs: sanitizeHtml.Attributes = {};
      if (href) {
        nextAttribs.href = href;
      }
      if (href.startsWith('http://') || href.startsWith('https://')) {
        nextAttribs.target = '_blank';
        nextAttribs.rel = 'noopener noreferrer';
      }
      return {
        tagName,
        attribs: nextAttribs,
      };
    },
  },
};

/**
 * Strips scripts, iframes, inline event handlers, and unsafe URI schemes using
 * a strict parser-based allowlist. Reusable across CMS rich text and Unit 004 articles.
 */
export function sanitizeRichHtml(rawHtml: string): string {
  return sanitizeHtml(rawHtml, SANITIZE_OPTIONS).trim();
}

/**
 * Checks whether a URL is safe for structured CTA/card/resource links.
 * Allows internal relative paths (/...), https://, http://, and mailto:.
 */
export function isSafeUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  // Block protocol-relative URLs (//evil.com) and control characters
  if (trimmed.startsWith('//') || /[\x00-\x1f\x7f]/.test(trimmed)) {
    return false;
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function assertSafeUrl(rawUrl: string, fieldName = 'URL'): string {
  const trimmed = rawUrl.trim();
  if (!isSafeUrl(trimmed)) {
    throw new ValidationError(
      `Invalid ${fieldName}: only relative paths (/...), https://, http://, or mailto: links are allowed.`
    );
  }
  return trimmed;
}
