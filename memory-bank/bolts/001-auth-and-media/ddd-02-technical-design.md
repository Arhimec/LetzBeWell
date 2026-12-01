---
unit: 001-auth-and-media
bolt: 001-auth-and-media
stage: design
status: complete
updated: 2026-12-01T19:55:00Z
---

# Technical Design - Auth & Media (`001-auth-and-media`)

## Architecture Pattern

**Domain-Modular Clean / Hexagonal Architecture inside a Next.js App Router Monolith**

All business logic, validation, magic-byte inspection, and domain interfaces live under `src/modules/auth-media/` independent of Next.js HTTP primitives. Next.js Route Handlers (`src/app/api/**`) act as thin presentation adapters invoking application services, while Drizzle ORM (SQLite WAL) and the local VPS filesystem volume implement the infrastructure repositories.

**Rationale**:
- Enables fast, isolated Vitest unit & integration tests against temporary SQLite databases and temp upload directories without spinning up HTTP servers or Docker.
- Keeps all downstream units (`002-page-cms`, `003-events-and-programs`, `004-resources-and-showcase`) cleanly decoupled via exported guards (`requireEditor`, `verifyCsrfOrigin`, `enforceRateLimit`) and `MediaStorageService`.

---

## Layer Structure

```text
┌──────────────────────────────────────────────────────────────────────┐
│ Presentation (Next.js App Router API Handlers)                       │
│  - src/app/api/auth/{login,logout,session}/route.ts                  │
│  - src/app/api/media/route.ts & src/app/api/media/[id]/route.ts      │
│  - src/modules/auth-media/presentation/http-guards.ts                │
├──────────────────────────────────────────────────────────────────────┤
│ Application (Use Cases & DTO Validation)                             │
│  - src/modules/auth-media/application/auth-service.ts                │
│  - src/modules/auth-media/application/media-service.ts               │
│  - src/modules/auth-media/application/schemas.ts (Zod)               │
├──────────────────────────────────────────────────────────────────────┤
│ Domain (Entities, Value Objects, Pure Policies & Contracts)          │
│  - src/modules/auth-media/domain/entities.ts                         │
│  - src/modules/auth-media/domain/value-objects.ts                    │
│  - src/modules/auth-media/domain/magic-bytes.ts                      │
│  - src/modules/auth-media/domain/repositories.ts                     │
├──────────────────────────────────────────────────────────────────────┤
│ Infrastructure (SQLite/Drizzle, Bcrypt, Disk Volume, Rate Limiter)   │
│  - src/db/schema/auth-media.ts & src/db/client.ts                    │
│  - src/modules/auth-media/infrastructure/drizzle-auth-repo.ts        │
│  - src/modules/auth-media/infrastructure/drizzle-media-repo.ts       │
│  - src/modules/auth-media/infrastructure/local-blob-store.ts         │
│  - src/modules/auth-media/infrastructure/memory-rate-limiter.ts      │
│  - src/modules/auth-media/infrastructure/bcrypt-hasher.ts            │
│  - scripts/bootstrap-editor.ts (CLI idempotent Editor provisioning)  │
└──────────────────────────────────────────────────────────────────────┘
```

---

## API Design

| Endpoint | Method | Auth | Rate Limit | Request | Response |
|----------|--------|------|------------|---------|----------|
| `/api/auth/login` | `POST` | Public (CSRF checked) | `10 req / 15 min` per IP | `{ email: string, password: string }` | `200 { editor: { id, email, displayName } }` + `Set-Cookie: lbw_session=...` (`HttpOnly; SameSite=Lax; Path=/; Max-Age=604800; Secure` in prod) / `401` / `429` |
| `/api/auth/logout` | `POST` | Optional session (CSRF checked) | None | Empty body | `204 No Content` + `Set-Cookie: lbw_session=; Max-Age=0` |
| `/api/auth/session` | `GET` | Optional session | None | Cookie `lbw_session` | `200 { authenticated: true, editor: { id, email, displayName } }` or `200 { authenticated: false, editor: null }` |
| `/api/media` | `GET` | `requireEditor` | None | Query `?kind=image\|document` (optional) | `200 { items: MediaAssetDTO[] }` / `401` |
| `/api/media` | `POST` | `requireEditor` + CSRF | `30 req / 15 min` per IP | `multipart/form-data`: `file` (File), `altText` (optional string ≤ 255) | `201 { asset: { id, kind, originalFilename, mimeType, sizeBytes, altText, url, createdAt } }` / `400` / `401` / `413` |
| `/api/media/[id]` | `GET` | Public | None | Path `id` (UUID), optional `?download=1` | `200` binary stream with `Content-Type`, `X-Content-Type-Options: nosniff`, `Cache-Control: public, max-age=31536000, immutable`, and `Content-Disposition: attachment; filename="..."` for documents (or `?download=1`) / `404` |
| `/api/media/[id]` | `DELETE` | `requireEditor` + CSRF | None | Path `id` (UUID) | `204 No Content` / `401` / `404` |

### Reusable Cross-Unit Exports (`src/modules/auth-media/index.ts`)
- `requireEditor(request: Request): Promise<EditorProfile>` — validates `lbw_session` cookie, throws `UnauthorizedError` (`401`) if missing/expired/invalid.
- `verifyCsrfOrigin(request: Request): void` — validates `Origin` (or fallback `Referer`) matches expected app host/origin on state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`), throws `ForbiddenError` (`403`).
- `enforceRateLimit(request: Request, scope: 'login' | 'rsvp' | 'inquiry' | 'contact' | 'upload'): void` — extracts client IP (respecting `TRUST_PROXY=true` + `X-Forwarded-For`), throws `RateLimitError` (`429` with `retryAfterSeconds`).
- `createMediaService()` — exposes `getAssetById(id)`, `assertAssetKind(id, expectedKind)`, and `deleteIfUnreferenced(id)` for downstream units (`002`, `004`).

---

## Data Persistence

SQLite database configured with:
- `PRAGMA journal_mode = WAL;`
- `PRAGMA foreign_keys = ON;`
- `PRAGMA busy_timeout = 5000;`

| Table | Columns | Indexes & Relationships |
|-------|---------|-------------------------|
| `editor_users` | `id TEXT PK`, `email TEXT NOT NULL`, `password_hash TEXT NOT NULL`, `display_name TEXT NOT NULL`, `created_at TEXT NOT NULL` | `UNIQUE INDEX idx_editor_users_email ON editor_users(email)` (normalized lowercase) |
| `editor_sessions` | `id TEXT PK`, `editor_id TEXT NOT NULL REFERENCES editor_users(id) ON DELETE CASCADE`, `token_hash TEXT NOT NULL`, `expires_at TEXT NOT NULL`, `created_at TEXT NOT NULL` | `UNIQUE INDEX idx_editor_sessions_token_hash ON editor_sessions(token_hash)`, `INDEX idx_editor_sessions_expires_at ON editor_sessions(expires_at)` |
| `media_assets` | `id TEXT PK`, `kind TEXT NOT NULL CHECK(kind IN ('image','document'))`, `original_filename TEXT NOT NULL`, `stored_filename TEXT NOT NULL`, `mime_type TEXT NOT NULL`, `size_bytes INTEGER NOT NULL`, `alt_text TEXT NOT NULL DEFAULT ''`, `uploaded_by TEXT REFERENCES editor_users(id) ON DELETE SET NULL`, `created_at TEXT NOT NULL` | `UNIQUE INDEX idx_media_assets_stored_filename ON media_assets(stored_filename)`, `INDEX idx_media_assets_kind ON media_assets(kind)` |

### Disk Storage Layout (`UPLOAD_DIR`)
- Env variable `UPLOAD_DIR` (defaults to `./data/uploads` locally; mounted volume `/app/data/uploads` on VPS).
- Flat UUID-prefixed filenames (`<uuid>.<ext>`, e.g., `550e8400-e29b-41d4-a716-446655440000.pdf`), preventing directory traversal and collisions.
- Database file stored at `DATA_DIR/letzbewell.db` (defaults to `./data/letzbewell.db`).

---

## Security Design

| Concern | Approach |
|---------|----------|
| **Password Hashing** | `bcryptjs` with cost factor `12` (`PASSWORD_HASH_ROUNDS = 12`); login performs dummy bcrypt verify when email is unknown to equalize timing and prevent user enumeration. |
| **Session Cookies** | `crypto.randomBytes(32).toString('hex')` raw token stored only in cookie (`lbw_session`); DB stores `SHA-256(rawToken)` hex. Cookie flags: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=604800` (7 days), `Secure` when `NODE_ENV === 'production'` (or `COOKIE_SECURE=true`). |
| **CSRF Protection** | Same-origin `Origin` / `Referer` verification on all state-changing HTTP methods (`POST`, `PUT`, `PATCH`, `DELETE`), comparing against `APP_URL` or request `Host` header. |
| **Upload Validation (Magic Bytes)** | Inspect leading bytes of uploaded buffer before touching disk: JPEG (`FF D8 FF`), PNG (`89 50 4E 47 0D 0A 1A 0A`), WebP (`RIFF....WEBP`), PDF (`25 50 44 46 2D`), DOCX (`50 4B 03 04` + declared DOCX MIME & `.docx` ext). Explicitly rejects `.svg`, `.html`, `.js`, `.exe`, and mismatched MIME/signatures. |
| **Upload Size Limits** | Images: max `10 * 1024 * 1024` bytes (10 MB); Documents: max `20 * 1024 * 1024` bytes (20 MB). Rejected with HTTP `413` before writing to disk. |
| **Safe Media Serving** | `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox` for served documents, `Content-Disposition: attachment; filename="<sanitized>"` for `document` assets, `inline` for raster `image` assets. |
| **Rate Limiting** | Sliding/fixed-window IP limiter with automatic stale-entry pruning: `login` (`10 / 15m`), `rsvp` (`15 / 15m`), `inquiry` (`10 / 15m`), `contact` (`10 / 15m`), `upload` (`30 / 15m`). Returns `429` + `Retry-After`. |
| **Zero Hardcoded Secrets** | Initial editor provisioned via `npm run bootstrap:editor` reading `INITIAL_EDITOR_EMAIL`, `INITIAL_EDITOR_PASSWORD`, `INITIAL_EDITOR_NAME` from `.env` (or CLI args). |

---

## NFR Implementation

| Requirement | Design Approach |
|-------------|-----------------|
| **Performance (< 250ms p95)** | Indexed SQLite WAL lookups (`token_hash`, `media_assets.id`) complete in < 2ms; media serving streams bytes directly from disk with immutable cache headers (`max-age=31536000`) so repeat loads hit browser/Caddy cache. |
| **Reliability & Atomicity** | Upload writes blob to `UPLOAD_DIR` first, inserts DB row, and unlinks the blob in a `catch` block if DB persistence fails (no orphaned disk blobs). Delete removes DB row first, then unlinks disk blob (tolerating `ENOENT` cleanly). |
| **VPS Operability** | All paths (`DATA_DIR`, `UPLOAD_DIR`), `APP_URL`, `TRUST_PROXY`, and `COOKIE_SECURE` are 12-factor env vars. Automatic directory creation (`fs.mkdir(..., { recursive: true })`) on startup. |
| **Observability** | Structured `pino` logs for login success/failure (without passwords), logout, rate-limit triggers, rejected spoofed uploads, and media CRUD. |

---

## Error Handling

Shared `AppError` hierarchy in `src/lib/errors.ts` mapped centrally by `handleApiError(error)` to `{ error: { code, message, details? } }`:

| Error Class | HTTP Status | Error Code | Trigger |
|-------------|-------------|------------|---------|
| `ValidationError` | `400` | `VALIDATION_ERROR` | Invalid Zod schema, unsupported MIME/magic bytes, bad UUID |
| `UnauthorizedError` | `401` | `UNAUTHORIZED` | Invalid credentials, missing/expired/tampered session cookie |
| `ForbiddenError` | `403` | `CSRF_FORBIDDEN` | Cross-origin mutation rejected by CSRF origin guard |
| `NotFoundError` | `404` | `NOT_FOUND` | Media asset ID not found |
| `PayloadTooLargeError` | `413` | `PAYLOAD_TOO_LARGE` | Image > 10 MB or document > 20 MB |
| `RateLimitError` | `429` | `RATE_LIMITED` | IP exceeds scope threshold (includes `Retry-After` header) |
| Unexpected Error | `500` | `INTERNAL_ERROR` | Unhandled server exception (logged with stack; generic message returned) |

---

## External Dependencies

| Service / Library | Purpose | Integration |
|-------------------|---------|-------------|
| `better-sqlite3` + `drizzle-orm` | Embedded relational DB & type-safe SQL queries | Local file at `DATA_DIR/letzbewell.db` |
| `bcryptjs` | Pure-JS password hashing (zero native C++ build fragility on Node 25 / Linux VPS) | Library call (`cost=12`) |
| `zod` | Runtime request & payload schema validation | Library call |
| `pino` | Structured JSON logging | Library call |
| VPS Persistent Disk Volume | Durable storage for SQLite DB & `UPLOAD_DIR` | Node `fs/promises` + `fs.createReadStream` |
