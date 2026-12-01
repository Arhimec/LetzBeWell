---
unit: 001-auth-and-media
bolt: 001-auth-and-media
stage: model
status: complete
updated: 2026-12-01T19:41:00Z
---

# Static Model - Auth & Media (`001-auth-and-media`)

## Bounded Context

**Identity, Request Protection & VPS Media Storage Context**: Owns single-role `Editor` authentication, server-side session lifecycle, reusable HTTP request security guards (authentication, CSRF origin validation, IP-based rate limiting), and persistent VPS file/image storage (`MediaAsset`) consumed by all downstream content units (`002-page-cms`, `003-events-and-programs`, `004-resources-and-showcase`).

---

## Domain Entities

| Entity | Properties | Business Rules |
|--------|------------|----------------|
| `EditorUser` | `id` (UUID), `email` (`EmailAddress`), `passwordHash` (`PasswordHash`), `displayName` (string, 1–100 chars), `createdAt` (ISO timestamp) | Single role (`Editor`) — no separate Admin role; email must be unique (case-insensitive, trimmed); password hash never exposed in responses or logs; bootstrap creation is idempotent on `email`. |
| `EditorSession` | `id` (UUID), `editorId` (UUID → `EditorUser`), `tokenHash` (`SessionTokenHash`), `expiresAt` (ISO timestamp), `createdAt` (ISO timestamp) | Raw session token is issued once to cookie and never stored in plaintext; session is valid iff `expiresAt > now`; logout immediately deletes the session record; deleting an `EditorUser` cascades to all sessions. |
| `MediaAsset` | `id` (UUID), `kind` (`MediaKind`: `image \| document`), `originalFilename` (`SafeFilename`), `storedFilename` (UUID + safe extension), `mimeType` (`AllowedMimeType`), `sizeBytes` (integer > 0), `altText` (string, 0–255 chars), `uploadedBy` (UUID → `EditorUser`), `createdAt` (ISO timestamp) | Must pass magic-byte signature verification matching `mimeType`; images restricted to raster formats (`JPEG`, `PNG`, `WebP`) ≤ `10 MB`; documents restricted to `PDF`, `DOCX` ≤ `20 MB`; disk filename is always UUID-derived (never user-controlled); deletion removes both disk blob and DB row. |

---

## Value Objects

| Value Object | Properties | Constraints |
|--------------|------------|-------------|
| `EmailAddress` | `value` (string) | Trimmed, lowercased, valid RFC-compliant email format, max 254 chars. |
| `PasswordHash` | `hash` (string) | Bcrypt (cost ≥ 12) or Argon2id digest; minimum raw password length 8 chars before hashing; constant-time comparison. |
| `SessionToken` | `rawToken` (256-bit hex), `tokenHash` (SHA-256 hex) | Generated via `crypto.randomBytes(32)`; `rawToken` goes only into `HttpOnly` cookie, `tokenHash` persisted in DB. |
| `MediaKind` | `value` (`'image' \| 'document'`) | Strictly derived from validated `mimeType`; downstream units verify `kind` matches usage (e.g., `document` for file downloads, `image` for galleries). |
| `SafeFilename` | `value` (string) | Strips path separators (`/`, `\`, `..`), control chars, and quotes; capped at 120 chars; safe for `Content-Disposition: attachment`. |
| `RateLimitKey` | `scope` (`'login' \| 'rsvp' \| 'inquiry' \| 'contact'`), `clientIp` (string) | Normalized client IP (respecting trusted reverse-proxy `X-Forwarded-For`); scoped per endpoint category with fixed window + `Retry-After` seconds. |

---

## Aggregates

| Aggregate Root | Members | Invariants |
|----------------|---------|------------|
| `EditorAccount` (`EditorUser`) | `EditorUser`, `EditorSession[]` | Every `EditorSession` references an existing `EditorUser`; expired sessions cannot authorize requests; at least one `EditorUser` can be bootstrapped via CLI without exposing plaintext credentials in code. |
| `MediaAsset` | `MediaAsset` + physical blob on VPS `UPLOAD_DIR` | A DB `MediaAsset` record is only committed after magic-byte/size validation succeeds and the blob is durably written to `UPLOAD_DIR`; failed DB inserts clean up the written blob (no orphaned partial files). |

---

## Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `EditorLoggedIn` | Successful credential verification | `{ editorId, email, sessionId, occurredAt }` |
| `EditorLoginFailed` | Invalid email or password | `{ emailAttempted, clientIp, occurredAt }` (never logs password) |
| `EditorLoggedOut` | Explicit session invalidation | `{ editorId, sessionId, occurredAt }` |
| `RateLimitExceeded` | Request count exceeds scope window | `{ scope, clientIp, retryAfterSeconds, occurredAt }` |
| `MediaAssetUploaded` | Validated blob stored & metadata persisted | `{ mediaId, kind, mimeType, sizeBytes, uploadedBy, occurredAt }` |
| `MediaAssetDeleted` | Media metadata and disk blob removed | `{ mediaId, deletedBy, occurredAt }` |

---

## Domain Services

| Service | Operations | Dependencies |
|---------|------------|--------------|
| `AuthService` | `login(email, password)`, `logout(rawToken)`, `getSessionEditor(rawToken)`, `bootstrapEditor(email, password, displayName)` | `EditorUserRepository`, `EditorSessionRepository`, `PasswordHasher` |
| `RequestGuardService` | `requireEditor(request)`, `verifyCsrfOrigin(request)`, `enforceRateLimit(scope, clientIp)` | `AuthService`, `RateLimiterStore` |
| `MediaStorageService` | `upload(buffer, originalFilename, declaredMime, altText, editorId)`, `getAssetStream(mediaId)`, `delete(mediaId)` | `MediaAssetRepository`, `MagicByteInspector`, `LocalDiskBlobStore` |

---

## Repository Interfaces

| Repository | Entity | Methods |
|------------|--------|---------|
| `EditorUserRepository` | `EditorUser` | `findByEmail(email)`, `findById(id)`, `create(user)`, `upsertByEmail(user)` |
| `EditorSessionRepository` | `EditorSession` | `create(session)`, `findValidByTokenHash(tokenHash, now)`, `deleteByTokenHash(tokenHash)`, `deleteExpired(now)` |
| `MediaAssetRepository` | `MediaAsset` | `create(asset)`, `findById(id)`, `listAll(kind?)`, `deleteById(id)` |
| `BlobStore` | Binary file on disk | `write(storedFilename, buffer)`, `createReadStream(storedFilename)`, `remove(storedFilename)`, `exists(storedFilename)` |

---

## Ubiquitous Language

| Term | Definition |
|------|------------|
| **Editor** | The single authenticated user role for LetzBeWell staff/collaborators who manage all site pages, sections, events, programs, resources, and projects directly (no separate Admin role). |
| **Session Cookie** | An `HttpOnly`, `SameSite=Lax` (`Secure` under HTTPS) browser cookie holding an opaque random token hashed server-side to identify an active `EditorSession`. |
| **Media Asset** | A validated raster image (`JPEG`/`PNG`/`WebP`) or document (`PDF`/`DOCX`) stored on the VPS persistent upload volume and referenced by ID from pages, resources, or projects. |
| **Magic-Byte Inspection** | Inspecting the leading binary header bytes of an uploaded file (e.g., `%PDF-`, PNG `\x89PNG`, JPEG `\xFF\xD8\xFF`, WebP `RIFF....WEBP`, DOCX `PK\x03\x04`) to prevent spoofed file extensions. |
| **Safe Download** | Serving a `document` asset with `Content-Disposition: attachment; filename="..."` and `X-Content-Type-Options: nosniff` so browsers download rather than execute uploaded files. |
| **Origin Guard (CSRF)** | Verifying that state-changing HTTP requests originate from the same host/origin as the web app before executing mutations. |
