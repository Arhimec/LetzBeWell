---
unit: 004-resources-and-showcase
bolt: 005-resources-and-showcase
stage: design
status: complete
updated: 2026-12-01T21:06:55Z
---

# Technical Design - Resources Hub & Projects Showcase (`005-resources-and-showcase`)

## Architecture Pattern

**Domain-Modular Clean Architecture (`src/modules/resources-showcase/`)**

Follows the exact hexagonal structure of Units `001`–`003`, reusing `requireEditor`, `verifyCsrfOrigin`, and `MediaService` from `001-auth-and-media` (**ADR-001**, **ADR-002**) and `sanitizeRichHtml` from `002-page-cms` (**ADR-003**).

---

## Layer Structure

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Presentation (Next.js App Router API Handlers)                               │
│  - src/app/api/resources/route.ts                     (GET list, POST create)│
│  - src/app/api/resources/[id]/route.ts                (GET, PATCH, DELETE)   │
│  - src/app/api/projects/route.ts                      (GET list, POST create)│
│  - src/app/api/projects/[id]/route.ts                 (GET, PATCH, DELETE)   │
│  - src/app/api/projects/[id]/photos/route.ts          (POST attach photo)    │
│  - src/app/api/projects/[id]/photos/[photoId]/route.ts (DELETE remove photo) │
├──────────────────────────────────────────────────────────────────────────────┤
│ Application (Services, Schemas & Prototype Seeding)                          │
│  - src/modules/resources-showcase/application/schemas.ts (Zod)               │
│  - src/modules/resources-showcase/application/resource-service.ts            │
│  - src/modules/resources-showcase/application/project-service.ts             │
│  - src/modules/resources-showcase/application/seed-showcase.ts               │
├──────────────────────────────────────────────────────────────────────────────┤
│ Domain (Entities & Repository Interfaces)                                    │
│  - src/modules/resources-showcase/domain/entities.ts                         │
│  - src/modules/resources-showcase/domain/repositories.ts                     │
├──────────────────────────────────────────────────────────────────────────────┤
│ Infrastructure (SQLite/Drizzle Tables & Repositories)                        │
│  - src/db/schema/resources-showcase.ts                                       │
│  - src/modules/resources-showcase/infrastructure/drizzle-resource-repo.ts    │
│  - src/modules/resources-showcase/infrastructure/drizzle-project-repo.ts     │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## API Design

| Endpoint | Method | Auth | Request | Response |
|----------|--------|------|---------|----------|
| `/api/resources` | `GET` | Public | Query `?type=article\|file\|link\|picture` (optional) | `200 { items: ResourceDTO[] }` (newest first; includes resolved `mediaUrl`, `downloadUrl`, `fileSizeBytes`, `originalFilename` when backed by `MediaAsset`) |
| `/api/resources` | `POST` | `requireEditor` + CSRF | `{ type, title, summary, tag, badge?, author?, articleHtml?, externalUrl?, mediaAssetId?, altText? }` | `201 { resource: ResourceDTO }` / `400` / `401` |
| `/api/resources/[id]` | `GET` | Public | Path `id` (UUID) | `200 { resource: ResourceDTO }` / `404` |
| `/api/resources/[id]` | `PATCH` | `requireEditor` + CSRF | Partial resource fields | `200 { resource: ResourceDTO }` / `400` / `401` / `404` |
| `/api/resources/[id]` | `DELETE` | `requireEditor` + CSRF | Path `id` (UUID) | `204 No Content` (+ safe orphan media cleanup) / `401` / `404` |
| `/api/projects` | `GET` | Public | Query `?status=present\|past\|future` (optional), `?featured=true` (returns top 2 `present` projects) | `200 { items: ProjectSummaryDTO[] }` |
| `/api/projects` | `POST` | `requireEditor` + CSRF | `{ title, status, beneficiary, location, dateLabel?, summary, impact?, presetTheme?, coverMediaId? }` | `201 { project: ProjectDetailDTO }` / `400` / `401` |
| `/api/projects/[id]` | `GET` | Public | Path `id` (UUID) | `200 { project: ProjectDetailDTO }` (with ordered `photos[]`) / `404` |
| `/api/projects/[id]` | `PATCH` | `requireEditor` + CSRF | Partial project fields (including setting `coverMediaId` to an image asset or `null`) | `200 { project: ProjectDetailDTO }` / `400` / `401` / `404` |
| `/api/projects/[id]` | `DELETE` | `requireEditor` + CSRF | Path `id` (UUID) | `204 No Content` (+ cascades `project_photos` & safe orphan media cleanup) / `401` / `404` |
| `/api/projects/[id]/photos` | `POST` | `requireEditor` + CSRF | `{ mediaAssetId, caption?, setAsCover? }` | `201 { photo: ProjectPhotoDTO, project: ProjectDetailDTO }` / `400` / `401` / `404` |
| `/api/projects/[id]/photos/[photoId]` | `DELETE` | `requireEditor` + CSRF | Path `id`, `photoId` (UUIDs) | `200 { project: ProjectDetailDTO }` (auto-updates cover if removed photo was cover) / `401` / `404` |

---

## Data Persistence

Extend `src/db/schema/resources-showcase.ts` and `src/db/client.ts` `INIT_SQL`:

| Table | Columns | Indexes & Relationships |
|-------|---------|-------------------------|
| `resources` | `id TEXT PK`, `type TEXT NOT NULL CHECK(type IN ('article','file','link','picture'))`, `title TEXT NOT NULL`, `summary TEXT NOT NULL`, `tag TEXT NOT NULL`, `badge TEXT NOT NULL DEFAULT ''`, `author TEXT NOT NULL DEFAULT ''`, `published_at TEXT NOT NULL`, `article_html TEXT`, `external_url TEXT`, `media_asset_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL`, `alt_text TEXT NOT NULL DEFAULT ''`, `created_at TEXT NOT NULL`, `updated_at TEXT NOT NULL` | `INDEX idx_resources_type ON resources(type, published_at)`, `INDEX idx_resources_media ON resources(media_asset_id)` |
| `projects` | `id TEXT PK`, `title TEXT NOT NULL`, `status TEXT NOT NULL CHECK(status IN ('present','past','future'))`, `beneficiary TEXT NOT NULL`, `location TEXT NOT NULL`, `date_label TEXT NOT NULL DEFAULT ''`, `summary TEXT NOT NULL`, `impact TEXT NOT NULL DEFAULT ''`, `preset_theme TEXT NOT NULL DEFAULT 'amber' CHECK(preset_theme IN ('amber','mint','coral'))`, `cover_media_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL`, `created_at TEXT NOT NULL`, `updated_at TEXT NOT NULL` | `INDEX idx_projects_status ON projects(status, created_at)` |
| `project_photos` | `id TEXT PK`, `project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE`, `media_asset_id TEXT NOT NULL REFERENCES media_assets(id) ON DELETE CASCADE`, `caption TEXT NOT NULL DEFAULT ''`, `sort_order INTEGER NOT NULL DEFAULT 0`, `created_at TEXT NOT NULL` | `INDEX idx_project_photos_project ON project_photos(project_id, sort_order)`, `INDEX idx_project_photos_media ON project_photos(media_asset_id)` |

### Reference-Counted Orphan Media Cleanup
Helper `cleanupMediaAssetIfUnused(mediaId)` checks:
```text
totalRefs = resources.countByMediaAssetId(mediaId)
          + projects.countByCoverMediaId(mediaId)
          + projectPhotos.countByMediaAssetId(mediaId)
```
Only when `totalRefs === 0` does it call `mediaService.deleteAsset(mediaId)`, safely preserving shared assets while preventing disk bloat on the VPS.

---

## Security Design

| Concern | Approach |
|---------|----------|
| **Editor Protection** | All Resource & Project `POST`, `PATCH`, `DELETE` routes enforce `verifyCsrfOrigin` + `requireEditor` (**ADR-001**). |
| **Article XSS Prevention** | `articleHtml` sanitized via `sanitizeRichHtml` (**ADR-003**); rejects script-only bodies that sanitize to empty string. |
| **External Link Safety** | `externalUrl` must parse via `new URL(...)` with protocol strictly `https:` or `http:` (rejects `javascript:`, `data:`, `file:`, `vbscript:`). |
| **Media Kind Enforcement** | `file` resources call `mediaService.assertAssetKind(id, 'document')`; `picture` resources, `coverMediaId`, and `project_photos` call `mediaService.assertAssetKind(id, 'image')` (**ADR-002**). |

---

## NFR Implementation

| Requirement | Design Approach |
|-------------|-----------------|
| **Performance (< 250ms p95)** | Indexed queries with `LEFT JOIN media_assets` so resource lists return real download URLs and file sizes in a single SQLite roundtrip (< 3 ms). |
| **Unified Seed Script** | Also add `scripts/seed-all.ts` (`npm run seed:all`) idempotently seeding CMS Pages + Events + Programs + Resources (articles & links) + Projects (6 prototype initiatives) for instant VPS onboarding! |

---

## Error Handling

| Error Type | HTTP Status | Code | Trigger |
|------------|-------------|------|---------|
| `ValidationError` | `400` | `VALIDATION_ERROR` | Wrong `MediaAsset.kind`, missing type-required field, unsafe `externalUrl` scheme, script-only article body |
| `UnauthorizedError` | `401` | `UNAUTHORIZED` | Unauthenticated write/delete |
| `ForbiddenError` | `403` | `CSRF_FORBIDDEN` | Cross-origin mutation |
| `NotFoundError` | `404` | `NOT_FOUND` | Unknown resource, project, photo, or referenced media ID |

---

## External Dependencies

| Service / Library | Purpose | Integration |
|-------------------|---------|-------------|
| `001-auth-and-media` | `requireEditor`, `verifyCsrfOrigin`, `MediaService` (`assertAssetKind`, `deleteAsset`) | Internal module import |
| `002-page-cms` | `sanitizeRichHtml` allowlist sanitizer | Internal module import |
