import type { MediaKind } from './entities';
import { PayloadTooLargeError, ValidationError } from '@/lib/errors';
import { MAX_DOCUMENT_BYTES, MAX_IMAGE_BYTES } from './value-objects';

export interface InspectedMedia {
  kind: MediaKind;
  mimeType: string;
  extension: string;
}

const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function startsWithBytes(buffer: Buffer, signature: number[]): boolean {
  if (buffer.length < signature.length) return false;
  for (let i = 0; i < signature.length; i += 1) {
    if (buffer[i] !== signature[i]) return false;
  }
  return true;
}

function isWebp(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;
  return (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  );
}

/**
 * Verifies uploaded file binary magic bytes against the allowed raster image and document types.
 * Explicitly disallows SVG, HTML, JavaScript, executables, and spoofed file extensions.
 */
export function inspectMediaBuffer(
  buffer: Buffer,
  declaredMime: string,
  originalFilename: string
): InspectedMedia {
  if (buffer.length === 0) {
    throw new ValidationError('Uploaded file is empty');
  }

  const normalizedMime = declaredMime.trim().toLowerCase();
  const lowerName = originalFilename.trim().toLowerCase();

  let detected: InspectedMedia | null = null;

  // JPEG: FF D8 FF
  if (startsWithBytes(buffer, [0xff, 0xd8, 0xff])) {
    detected = { kind: 'image', mimeType: 'image/jpeg', extension: 'jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  else if (startsWithBytes(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    detected = { kind: 'image', mimeType: 'image/png', extension: 'png' };
  }
  // WebP: RIFF....WEBP
  else if (isWebp(buffer)) {
    detected = { kind: 'image', mimeType: 'image/webp', extension: 'webp' };
  }
  // PDF: %PDF-
  else if (startsWithBytes(buffer, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
    detected = { kind: 'document', mimeType: 'application/pdf', extension: 'pdf' };
  }
  // DOCX (ZIP container PK\x03\x04) — require DOCX MIME or .docx extension so arbitrary zips/jars are blocked
  else if (
    startsWithBytes(buffer, [0x50, 0x4b, 0x03, 0x04]) &&
    (normalizedMime === DOCX_MIME || lowerName.endsWith('.docx'))
  ) {
    detected = { kind: 'document', mimeType: DOCX_MIME, extension: 'docx' };
  }

  if (!detected) {
    throw new ValidationError(
      'Unsupported or invalid file format. Allowed formats: JPEG, PNG, WebP images and PDF or DOCX documents.'
    );
  }

  // Enforce declared MIME consistency when client provides a specific non-generic MIME type
  if (
    normalizedMime &&
    normalizedMime !== 'application/octet-stream' &&
    normalizedMime !== detected.mimeType &&
    !(detected.mimeType === 'image/jpeg' && normalizedMime === 'image/jpg')
  ) {
    throw new ValidationError(
      `File content (${detected.mimeType}) does not match declared file type (${normalizedMime}).`
    );
  }

  // Enforce per-kind size limits
  if (detected.kind === 'image' && buffer.length > MAX_IMAGE_BYTES) {
    throw new PayloadTooLargeError('Image exceeds maximum allowed size of 10 MB.');
  }

  if (detected.kind === 'document' && buffer.length > MAX_DOCUMENT_BYTES) {
    throw new PayloadTooLargeError('Document exceeds maximum allowed size of 20 MB.');
  }

  return detected;
}
