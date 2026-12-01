---
unit: 001-auth-and-media
intent: 001-letzbewell-web-platform
unit_type: backend
default_bolt_type: ddd-construction-bolt
phase: inception
status: complete
created: 2026-12-01T19:32:00.000Z
updated: 2026-12-01T19:32:00.000Z
---

# Unit Brief: Auth & Media (`001-auth-and-media`)

## Purpose

Provide foundational Editor authentication, session/security guards, rate limiting, and persistent VPS media storage (images & downloadable documents) consumed by all domain units.

## Scope

### In Scope
- Single-role `Editor` authentication (login, logout, session lookup, password hashing with Argon2id/bcrypt)
- Initial editor account CLI/seed provisioning for VPS bootstrap (zero hardcoded client credentials)
- Reusable authentication middleware (`401` on unauthorized mutations) and IP rate-limiting middleware
- Validated multipart upload, persistent local-volume storage, safe serving/download (`Content-Disposition`), and deletion of raster images (`≤ 10 MB`) and documents (`≤ 20 MB`)

### Out of Scope
- Multi-tier RBAC / separate Admin role (explicitly excluded by requirements)
- Visitor/guest accounts or OAuth social logins
- Domain-specific CMS pages, events, programs, or resource metadata

---

## Assigned Requirements

| FR | Requirement | Priority |
|----|-------------|----------|
| FR-1 | Editor Authentication & Session Management | Must |
| FR-10 (backend) | Server-side Media Upload Validation & Persistent VPS Storage | Must |

---

## Domain Concepts

### Key Entities
| Entity | Description | Attributes |
|--------|-------------|------------|
| `EditorUser` | Authenticated nonprofit editor account | `id`, `email`, `password_hash`, `display_name`, `created_at` |
| `EditorSession` | Active authenticated HTTP session | `id`, `editor_id`, `token_hash`, `expires_at`, `created_at` |
| `MediaAsset` | Stored image or document on VPS disk | `id`, `kind` (`image\|document`), `original_filename`, `stored_path`, `mime_type`, `size_bytes`, `alt_text`, `uploaded_by`, `created_at` |

### Key Operations
| Operation | Description | Inputs | Outputs |
|-----------|-------------|--------|---------|
| `loginEditor` | Verify credentials and issue `HttpOnly` session cookie | `email`, `password` | Session cookie + Editor profile |
| `logoutEditor` | Invalidate session record and clear cookie | Session cookie | `204 No Content` |
| `requireEditor` | Guard middleware rejecting unauthenticated write calls | HTTP request | Attached `editor` context or `401` |
| `uploadMedia` | Validate MIME/extension/size, persist file to VPS volume, store metadata | Multipart file, `alt_text` | `MediaAsset` metadata + public URL |
| `serveMedia` | Stream image inline or document with `Content-Disposition: attachment` | `media_id` | File stream with safe headers |
| `deleteMedia` | Remove file from disk volume and database record | `media_id` | `204 No Content` |

---

## Story Summary

| Metric | Count |
|--------|-------|
| Total Stories | 3 |
| Must Have | 3 |
| Should Have | 0 |
| Could Have | 0 |

### Stories

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| `001-editor-login-and-session` | Editor login, logout, session persistence & bootstrap | Must | Planned |
| `002-auth-guard-and-rate-limiting` | Protected endpoint auth guard & public form rate limiting | Must | Planned |
| `003-media-upload-and-storage` | Validated image & document upload, VPS storage & serving | Must | Planned |

---

## Dependencies

### Depends On
| Unit | Reason |
|------|--------|
| None | Foundational unit |

### Depended By
| Unit | Reason |
|------|--------|
| `002-page-cms` | Requires Editor auth guard and image uploads for page sections |
| `003-events-and-programs` | Requires Editor auth guard and rate limiting on RSVP/inquiry/contact |
| `004-resources-and-showcase` | Requires Editor auth guard and media upload/download for files, pictures, and project photos |
| `005-letzbewell-web-platform-ui` | Consumes login/logout/session and media upload endpoints |

### External Dependencies
| System | Purpose | Risk |
|--------|---------|------|
| VPS Persistent Disk Volume | Store uploaded images and downloadable files safely outside app source directory | Medium |

---

## Technical Context

### Suggested Technology
Standardized in `memory-bank/standards/tech-stack.md` before Construction (VPS-friendly full-stack TypeScript runtime + relational DB + local mounted upload volume).

### Integration Points
| Integration | Type | Protocol |
|-------------|------|----------|
| Auth & Media API | REST API | HTTP / JSON & Multipart |
| Relational Database | DB | SQL / ORM |
| VPS Upload Volume | Filesystem | Mounted Volume |

### Data Storage
| Data | Type | Volume | Retention |
|------|------|--------|-----------|
| Editor accounts & sessions | SQL | Low (< 100 rows) | Sessions expire after 7 days |
| Media metadata & files | SQL + Disk Volume | Medium (GBs of PDFs/photos) | Until deleted by Editor |

---

## Constraints

- Single `Editor` role only; zero hardcoded credentials in client code.
- Restrict uploaded images to safe raster formats (`image/jpeg`, `image/png`, `image/webp` ≤ 10 MB); documents (`application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document` ≤ 20 MB).
- Generate randomized UUID filenames on disk to prevent path traversal or overwrites.

---

## Success Criteria

### Functional
- [ ] Editors log in, remain authenticated across reloads, and log out cleanly
- [ ] Unauthenticated write requests to protected endpoints always return `401`
- [ ] Valid images and PDFs upload, serve/download, and delete reliably on VPS disk

### Non-Functional
- [ ] Password hashes use Argon2id or bcrypt (cost ≥ 12)
- [ ] Rate limiting blocks brute-force login and public form spam
- [ ] Rejects spoofed MIME types and oversized files cleanly (`400` / `413`)

### Quality
- [ ] Unit and integration tests cover auth flows, guards, and upload validation
- [ ] All acceptance criteria met

---

## Bolt Suggestions

| Bolt | Type | Stories | Objective |
|------|------|---------|-----------|
| `001-auth-and-media` | DDD | `001-editor-login-and-session`, `002-auth-guard-and-rate-limiting`, `003-media-upload-and-storage` | Complete Editor auth, security guards, and VPS media storage |
