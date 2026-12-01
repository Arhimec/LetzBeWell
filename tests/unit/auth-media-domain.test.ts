import { describe, expect, it } from 'vitest';
import {
  MAX_DOCUMENT_BYTES,
  MAX_IMAGE_BYTES,
  MemoryRateLimiter,
  generateSessionToken,
  hashSessionToken,
  inspectMediaBuffer,
  isValidUuid,
  normalizeEmail,
  sanitizeFilename,
} from '@/modules/auth-media';
import { PayloadTooLargeError, ValidationError } from '@/lib/errors';

const PNG_HEADER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const JPEG_HEADER = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const WEBP_HEADER = Buffer.from('RIFF\x24\x00\x00\x00WEBPVP8 ', 'latin1');
const PDF_HEADER = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n', 'utf8');
const DOCX_HEADER = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]);
const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

describe('Auth & Media Domain Value Objects', () => {
  it('normalizes valid emails (trimmed & lowercased) and rejects malformed ones', () => {
    expect(normalizeEmail('  Editor@LetzBeWell.LU  ')).toBe('editor@letzbewell.lu');
    expect(() => normalizeEmail('not-an-email')).toThrow(ValidationError);
    expect(() => normalizeEmail('')).toThrow(ValidationError);
  });

  it('validates UUID format accurately', () => {
    expect(isValidUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isValidUuid('../etc/passwd')).toBe(false);
    expect(isValidUuid('not-a-uuid')).toBe(false);
  });

  it('sanitizes filenames against path traversal, control chars, quotes, and excessive length', () => {
    expect(sanitizeFilename('../../etc/passwd', 'pdf')).toBe('passwd');
    expect(sanitizeFilename('C:\\fakepath\\My "Guide";<script>.pdf', 'pdf')).toBe(
      'My Guide script.pdf'.replace(' ', ' ').replace(' script', 'script')
    );
    expect(sanitizeFilename('...', 'png')).toBe('file.png');

    const longName = `${'a'.repeat(140)}.pdf`;
    const sanitized = sanitizeFilename(longName, 'pdf');
    expect(sanitized.length).toBeLessThanOrEqual(120);
    expect(sanitized.endsWith('.pdf')).toBe(true);
  });

  it('generates 256-bit random session tokens and deterministic SHA-256 hashes', () => {
    const first = generateSessionToken();
    const second = generateSessionToken();

    expect(first.rawToken).toHaveLength(64);
    expect(first.rawToken).not.toBe(second.rawToken);
    expect(hashSessionToken(first.rawToken)).toBe(first.tokenHash);
    expect(first.tokenHash).toHaveLength(64);
  });
});

describe('Magic-Byte Media Inspection', () => {
  it('accepts valid JPEG, PNG, WebP, PDF, and DOCX buffers', () => {
    expect(inspectMediaBuffer(JPEG_HEADER, 'image/jpeg', 'photo.jpg')).toEqual({
      kind: 'image',
      mimeType: 'image/jpeg',
      extension: 'jpg',
    });
    expect(inspectMediaBuffer(PNG_HEADER, 'image/png', 'banner.png')).toEqual({
      kind: 'image',
      mimeType: 'image/png',
      extension: 'png',
    });
    expect(inspectMediaBuffer(WEBP_HEADER, 'image/webp', 'hero.webp')).toEqual({
      kind: 'image',
      mimeType: 'image/webp',
      extension: 'webp',
    });
    expect(inspectMediaBuffer(PDF_HEADER, 'application/pdf', 'guide.pdf')).toEqual({
      kind: 'document',
      mimeType: 'application/pdf',
      extension: 'pdf',
    });
    expect(inspectMediaBuffer(DOCX_HEADER, DOCX_MIME, 'toolkit.docx')).toEqual({
      kind: 'document',
      mimeType: DOCX_MIME,
      extension: 'docx',
    });
  });

  it('rejects empty files, SVGs, HTML/JS, spoofed executables, and MIME mismatches', () => {
    expect(() => inspectMediaBuffer(Buffer.alloc(0), 'image/png', 'empty.png')).toThrow(
      ValidationError
    );
    expect(() =>
      inspectMediaBuffer(Buffer.from('<svg onload="alert(1)"></svg>'), 'image/svg+xml', 'icon.svg')
    ).toThrow(ValidationError);
    expect(() =>
      inspectMediaBuffer(Buffer.from('<html><script>alert(1)</script></html>'), 'text/html', 'x.html')
    ).toThrow(ValidationError);
    // Spoofed Windows PE executable renamed to .png
    expect(() =>
      inspectMediaBuffer(Buffer.from('MZ\x90\x00\x03\x00\x00\x00'), 'image/png', 'malware.png')
    ).toThrow(ValidationError);
    // Arbitrary ZIP without DOCX mime/extension
    expect(() =>
      inspectMediaBuffer(DOCX_HEADER, 'application/zip', 'archive.zip')
    ).toThrow(ValidationError);
    // Real PNG bytes with declared PDF MIME
    expect(() => inspectMediaBuffer(PNG_HEADER, 'application/pdf', 'fake.pdf')).toThrow(
      ValidationError
    );
  });

  it('enforces 10 MB image cap and 20 MB document cap with PayloadTooLargeError (413)', () => {
    const oversizedImage = Buffer.alloc(MAX_IMAGE_BYTES + 1);
    PNG_HEADER.copy(oversizedImage);
    expect(() => inspectMediaBuffer(oversizedImage, 'image/png', 'huge.png')).toThrow(
      PayloadTooLargeError
    );

    const oversizedPdf = Buffer.alloc(MAX_DOCUMENT_BYTES + 1);
    PDF_HEADER.copy(oversizedPdf);
    expect(() => inspectMediaBuffer(oversizedPdf, 'application/pdf', 'huge.pdf')).toThrow(
      PayloadTooLargeError
    );
  });
});

describe('MemoryRateLimiter', () => {
  it('blocks requests past the threshold and resets after window expiry', () => {
    const limiter = new MemoryRateLimiter({
      login: { maxRequests: 3, windowMs: 10_000 },
      rsvp: { maxRequests: 5, windowMs: 10_000 },
      inquiry: { maxRequests: 5, windowMs: 10_000 },
      contact: { maxRequests: 5, windowMs: 10_000 },
      upload: { maxRequests: 5, windowMs: 10_000 },
    });

    const t0 = 1_000_000;
    expect(limiter.consume('login', '10.0.0.1', t0).allowed).toBe(true);
    expect(limiter.consume('login', '10.0.0.1', t0 + 100).allowed).toBe(true);
    expect(limiter.consume('login', '10.0.0.1', t0 + 200).allowed).toBe(true);

    const blocked = limiter.consume('login', '10.0.0.1', t0 + 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    // Separate IP or scope remains allowed
    expect(limiter.consume('login', '10.0.0.2', t0 + 300).allowed).toBe(true);
    expect(limiter.consume('rsvp', '10.0.0.1', t0 + 300).allowed).toBe(true);

    // Window expires cleanly
    expect(limiter.consume('login', '10.0.0.1', t0 + 10_001).allowed).toBe(true);
  });
});
