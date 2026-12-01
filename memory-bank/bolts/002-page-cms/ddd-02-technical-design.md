---
unit: 002-page-cms
bolt: 002-page-cms
stage: design
status: complete
updated: 2026-12-01T20:13:20Z
---

# Technical Design - Page & Section CMS (`002-page-cms`)

## Architecture Pattern

**Domain-Modular Clean Architecture (`src/modules/page-cms/`) integrated with `001-auth-and-media`**

Follows the exact same hexagonal separation established in `001-auth-and-media`: pure domain rules, slugification, block schemas, and strict HTML sanitization live under `src/modules/page-cms/domain/` and `application/`; Drizzle/SQLite repositories live under `infrastructure/`; and thin Next.js App Router API routes (`src/app/api/pages/**`, `src/app/api/sections/**`) adapt HTTP requests using `requireEditor` and `verifyCsrfOrigin` from **ADR-001**.

---

## Layer Structure

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ Presentation (Next.js App Router API Handlers)                          │
│  - src/app/api/pages/route.ts               (GET list, POST create)     │
│  - src/app/api/pages/nav/route.ts           (GET public nav items)      │
│  - src/app/api/pages/[slugOrId]/route.ts    (GET by slug, PATCH, DELETE)│
│  - src/app/api/pages/[slugOrId]/sections/route.ts        (POST add)     │
│  - src/app/api/pages/[slugOrId]/sections/reorder/route.ts (PUT reorder) │
│  - src/app/api/sections/[id]/route.ts       (PATCH edit, DELETE remove) │
├─────────────────────────────────────────────────────────────────────────┤
│ Application (Services & Typed Zod Block Schemas)                        │
│  - src/modules/page-cms/application/page-service.ts                     │
│  - src/modules/page-cms/application/section-service.ts                  │
│  - src/modules/page-cms/application/block-schemas.ts                    │
│  - src/modules/page-cms/application/seed-pages.ts (prototype migration) │
├─────────────────────────────────────────────────────────────────────────┤
│ Domain (Entities, Slug Policy, Reusable HTML/URL Sanitizer, Interfaces) │
│  - src/modules/page-cms/domain/entities.ts                              │
│  - src/modules/page-cms/domain/slug.ts                                  │
│  - src/modules/page-cms/domain/sanitizer.ts  (sanitize-html allowlist)  │
│  - src/modules/page-cms/domain/repositories.ts                          │
├─────────────────────────────────────────────────────────────────────────┤
│ Infrastructure (SQLite/Drizzle Tables & Transactional Repositories)     │
│  - src/db/schema/page-cms.ts (exported via src/db/schema/index.ts)      │
│  - src/modules/page-cms/infrastructure/drizzle-page-repo.ts             │
│  - src/modules/page-cms/infrastructure/drizzle-section-repo.ts          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## API Design

| Endpoint | Method | Auth | Request | Response |
|----------|--------|------|---------|----------|
| `/api/pages/nav` | `GET` | Public | None | `200 { items: NavPageDTO[] }` (ordered by `navOrder ASC`, `createdAt ASC`) |
| `/api/pages` | `GET` | Public | None | `200 { items: PageSummaryDTO[] }` (all pages with section counts) |
| `/api/pages` | `POST` | `requireEditor` + CSRF | `{ title, slug?, description?, showInNav?, navOrder? }` | `201 { page: PageWithSectionsDTO }` / `400` / `401` / `409` |
| `/api/pages/[slugOrId]` | `GET` | Public | Path `slug` (or UUID `id`) | `200 { page: PageWithSectionsDTO }` (ordered sections) / `404` |
| `/api/pages/[slugOrId]` | `PATCH` | `requireEditor` + CSRF | `{ title?, slug?, description?, showInNav?, navOrder? }` | `200 { page: PageWithSectionsDTO }` / `400` / `401` / `404` / `409` |
| `/api/pages/[slugOrId]` | `DELETE` | `requireEditor` + CSRF | Path `id` or `slug` | `204 No Content` / `400` (if `isSystemPage`) / `401` / `404` |
| `/api/pages/[slugOrId]/sections` | `POST` | `requireEditor` + CSRF | `{ blockType, content, insertAfterSectionId? }` | `201 { section: PageSectionDTO, sections: PageSectionDTO[] }` / `400` / `401` / `404` |
| `/api/pages/[slugOrId]/sections/reorder` | `PUT` | `requireEditor` + CSRF | `{ orderedSectionIds: string[] }` | `200 { sections: PageSectionDTO[] }` / `400` / `401` / `404` |
| `/api/sections/[id]` | `PATCH` | `requireEditor` + CSRF | `{ blockType?, content }` | `200 { section: PageSectionDTO }` / `400` / `401` / `404` |
| `/api/sections/[id]` | `DELETE` | `requireEditor` + CSRF | Path `id` (UUID) | `200 { sections: PageSectionDTO[] }` (remaining compacted sections) / `401` / `404` |

### Reusable Cross-Unit Exports (`src/modules/page-cms/index.ts`)
- `sanitizeRichHtml(rawHtml: string): string` — exported for Unit `004` (`001-resource-articles-and-links`) so educational articles and CMS rich-text sections share one audited XSS sanitizer.
- `assertSafeUrl(rawUrl: string): string` — exported for Unit `004` external links & CTA validation.
- `createPageCmsService()` & `createSectionCmsService()` — server-side service factories directly usable in Next.js Server Components (`005-letzbewell-web-platform-ui`).

---

## Data Persistence

Extend `src/db/client.ts` `INIT_SQL` and `src/db/schema/page-cms.ts` with two relational tables:

| Table | Columns | Indexes & Relationships |
|-------|---------|-------------------------|
| `pages` | `id TEXT PK`, `slug TEXT NOT NULL`, `title TEXT NOT NULL`, `description TEXT NOT NULL DEFAULT ''`, `is_system_page INTEGER NOT NULL DEFAULT 0`, `show_in_nav INTEGER NOT NULL DEFAULT 1`, `nav_order INTEGER NOT NULL DEFAULT 0`, `created_at TEXT NOT NULL`, `updated_at TEXT NOT NULL` | `UNIQUE INDEX idx_pages_slug ON pages(slug)`, `INDEX idx_pages_nav ON pages(show_in_nav, nav_order)` |
| `page_sections` | `id TEXT PK`, `page_id TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE`, `block_type TEXT NOT NULL`, `sort_order INTEGER NOT NULL`, `content_json TEXT NOT NULL`, `created_at TEXT NOT NULL`, `updated_at TEXT NOT NULL` | `INDEX idx_page_sections_page_order ON page_sections(page_id, sort_order)` |

### Transactional Ordering Strategy
- **Add section**: Inside `sqlite.transaction(...)`, fetch existing section IDs for `page_id`; insert new section at the end or immediately after `insertAfterSectionId`, then write contiguous `sort_order` `0..N` cleanly.
- **Delete section**: Inside `sqlite.transaction(...)`, delete the section and compact remaining siblings to `0..N-1`.
- **Reorder sections**: Inside `sqlite.transaction(...)`, verify `orderedSectionIds` has the exact same set of IDs (no duplicates, no missing IDs, no foreign IDs) as the page's current sections, then update every row's `sort_order` (`0..N-1`) and `updated_at` atomically.

---

## Security Design

| Concern | Approach |
|---------|----------|
| **Authentication & CSRF** | Every `POST`, `PATCH`, `PUT`, `DELETE` endpoint runs `verifyCsrfOrigin(request)` and `await requireEditor(request)` per **ADR-001**. |
| **Stored XSS Prevention** | `sanitize-html` configured with an explicit strict tag allowlist (`p`, `h2`, `h3`, `h4`, `strong`, `b`, `em`, `i`, `u`, `ul`, `ol`, `li`, `blockquote`, `br`, `a`), `allowedAttributes: { a: ['href', 'target', 'rel'] }`, `allowedSchemes: ['http', 'https', 'mailto']`, `allowProtocolRelative: false`, and `transformTags` forcing `rel="noopener noreferrer"` on external links. Strips `<script>`, `<iframe>`, `<svg>`, `<style>`, `on*`, `javascript:`, `data:`. |
| **Safe Link Validation** | All structured CTA/card link fields validated via Zod refinement `safeUrlSchema` allowing only `/relative`, `https://`, `http://`, or `mailto:`. |
| **Media Reference Safety** | `image_gallery` items accept either an uploaded `mediaId` (UUID verified as `kind: 'image'` or gracefully rendered as `/api/media/<id>`) or a validated `/assets/...` or `https://` URL — never `javascript:` or `data:text/html`. |
| **Slug Reservation** | Prevents custom pages from hijacking reserved paths: `api`, `media`, `login`, `logout`, `admin`, `_next`, `events`, `programs`, `resources`, `projects`, `contact`. |

---

## NFR Implementation

| Requirement | Design Approach |
|-------------|-----------------|
| **Performance (< 250ms p95)** | Single indexed lookup on `pages(slug)` + single indexed range scan on `page_sections(page_id, sort_order)` completes in < 2 ms on SQLite WAL. |
| **Non-Technical Usability** | Auto-slugification from plain page titles (`"Mindful Families!" → "mindful-families"`), clean typed block schemas with sensible defaults, and immediate live publish (no draft states). |
| **Data Integrity** | All multi-row order updates and cascade deletes run inside SQLite transactions with `PRAGMA foreign_keys = ON`. |
| **Idempotent Prototype Seed** | `seedInitialPages()` migrates the prototype's `home`, `about`, and `team` content (including fixed Hanna Lindqvist initials `HL`) if those slugs do not already exist, never overwriting live Editor changes. |

---

## Error Handling

| Error Type | HTTP Status | Code | Trigger |
|------------|-------------|------|---------|
| `ValidationError` | `400` | `VALIDATION_ERROR` | Invalid blockType, malformed block content, unsafe URL scheme, reserved slug, deleting system `home` page, invalid reorder ID set |
| `UnauthorizedError` | `401` | `UNAUTHORIZED` | Unauthenticated mutation |
| `ForbiddenError` | `403` | `CSRF_FORBIDDEN` | Cross-origin mutation |
| `NotFoundError` | `404` | `NOT_FOUND` | Unknown page slug/ID or section ID |
| `ConflictError` | `409` | `SLUG_CONFLICT` | Duplicate page slug on create or rename |

---

## External Dependencies

| Service / Library | Purpose | Integration |
|-------------------|---------|-------------|
| `sanitize-html` (+ `@types/sanitize-html`) | Battle-tested HTML allowlist parser (never regex) preventing stored XSS | Library call in `src/modules/page-cms/domain/sanitizer.ts` |
| `001-auth-and-media` | `requireEditor`, `verifyCsrfOrigin`, and `MediaAsset` URLs | Internal TypeScript module import |
