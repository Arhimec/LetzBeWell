---
id: 003-media-upload-and-storage
unit: 001-auth-and-media
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:34:00.000Z
assigned_bolt: 001-auth-and-media
implemented: true
---

# Story: 003-media-upload-and-storage

## User Story

**As an** Editor  
**I want** to upload images and downloadable files (such as PDFs) stored persistently on our VPS  
**So that** I can embed photos in pages, resources, and projects and offer real downloadable toolkits to visitors  

## Acceptance Criteria

- [ ] **Given** an authenticated Editor uploads a valid raster image (`JPEG`, `PNG`, `WebP` ≤ `10 MB`), **When** submitted to the media upload endpoint, **Then** the file is verified by MIME type and magic bytes, saved under a UUID filename on the persistent VPS upload volume, recorded in `MediaAsset`, and returned with its public serving URL
- [ ] **Given** an authenticated Editor uploads a valid document (`PDF`, `DOCX` ≤ `20 MB`), **When** submitted, **Then** it is validated, persisted on disk, recorded in `MediaAsset`, and downloadable with `Content-Disposition: attachment` preserving a sanitized original filename
- [ ] **Given** an unsupported file type (e.g., `.exe`, `.html`, `.js`, unsanitized `.svg`) or an oversized file, **When** uploaded, **Then** the server rejects it with HTTP `400` or `413` and writes nothing to disk
- [ ] **Given** an authenticated Editor deletes a `MediaAsset`, **When** calling the delete endpoint, **Then** both the database record and disk file are removed
- [ ] **Given** an unauthenticated user attempts to upload or delete media, **When** calling the endpoint, **Then** the server responds with HTTP `401`

## Technical Notes

- Store files outside the application code directory using an env-configurable path (`UPLOAD_DIR`).
- Serve uploaded files with `X-Content-Type-Options: nosniff` and appropriate `Cache-Control` headers.

## Dependencies

### Requires
- `001-editor-login-and-session`
- `002-auth-guard-and-rate-limiting`

### Enables
- Image sections in `002-page-cms`
- Resource files/pictures and project photo galleries in `004-resources-and-showcase`

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| File renamed from `.exe` to `.png` | Magic-byte check rejects spoofed file with `400` |
| Path traversal characters in original filename (`../../etc/passwd`) | Ignored for disk path (UUID used); sanitized for download filename header |
| Request for non-existent media ID | Returns HTTP `404` |

## Out of Scope

- Cloud object storage (S3/GCS) — local VPS persistent volume is primary target
