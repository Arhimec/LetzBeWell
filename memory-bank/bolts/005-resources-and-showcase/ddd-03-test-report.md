---
unit: 004-resources-and-showcase
bolt: 005-resources-and-showcase
stage: test
status: complete
updated: 2026-12-01T22:21:00Z
---

# Test Report - Resources Hub & Projects Showcase (`005-resources-and-showcase`)

## Test Summary

| Category | Passed | Failed | Skipped | Coverage |
|----------|--------|--------|---------|----------|
| Unit (`tests/unit/resources-showcase-domain.test.ts`) | 4 | 0 | 0 | 100.00% (`domain/entities.ts`, `schemas.ts`) |
| Integration (`tests/integration/resources-showcase-api.test.ts`) | 3 | 0 | 0 | 89.60% (`application`) / 96.06% (`infrastructure`) |
| Security (`tests/security/resources-showcase-security.test.ts`) | 3 | 0 | 0 | - |
| Performance (`tests/integration/resources-showcase-api.test.ts` p95 check) | 1 | 0 | 0 | - |
| **Bolt Total (Full Suite: 56/56)** | **11** | **0** | **0** | **93.25% Overall / 98.40% Funcs** |

---

## Acceptance Criteria Validation

| Story | Criteria | Status |
|-------|----------|--------|
| `001-resource-articles-and-links` | Idempotent prototype article & link seed, `?type=` filtering, Editor CRUD, XSS sanitization with empty-body rejection, and `http(s)`-only URL enforcement | ✅ |
| `002-resource-files-and-pictures` | Real PDF file & PNG picture resources backed by VPS `MediaAsset` (`downloadUrl`, `fileSizeBytes`, `originalFilename`), strict `MediaAsset.kind` checks (`400` on mismatch), and orphan cleanup on delete | ✅ |
| `003-projects-showcase-crud` | Idempotent 6-project Luxembourg seed (`present`/`past`/`future`), `?status=` filter, `?featured=true` Home top-2 `present` feed, and Editor CRUD | ✅ |
| `004-project-photo-gallery` | Multi-photo gallery attach (`POST`), auto-cover assignment, explicit `setAsCover`, cover fallback on removal (`DELETE`), cascading project delete, and reference-counted preservation of shared media assets | ✅ |

---

## Unit Tests

4/4 passed in `tests/unit/resources-showcase-domain.test.ts`:
- `validateExternalHttpUrl` accepts `http://` and `https://` URLs and rejects `javascript:`, `data:`, `file:`, malformed URLs, and empty strings
- `toResourceDTO` resolves `mediaUrl`, `downloadUrl`, `fileSizeBytes`, `originalFilename`, and `altText` fallback cleanly
- `toProjectSummaryDTO` & `toProjectPhotoDTO` format `/api/media/...` URLs and counts accurately
- Zod schemas (`createResourceSchema`, `createProjectSchema`, `attachProjectPhotoSchema`) reject invalid types, statuses, themes, and malformed UUIDs

## Integration Tests

4/4 passed in `tests/integration/resources-showcase-api.test.ts`:
- Idempotent seed of 4 prototype resources & 6 Luxembourg projects + `?type=article`, `?status=past`, and `?featured=true` filters
- Full CRUD across `file` (PDF) and `picture` (PNG) resources with real download metadata and unreferenced asset cleanup on delete
- Full Project CRUD + multi-photo gallery attach, `setAsCover`, automatic cover fallback when removing cover photo, and reference-counted preservation of an image asset shared between a `picture` resource and a project gallery until the final reference is deleted
- `GET /api/resources` and `GET /api/projects` p95 latency < 250ms over 30 requests

## Security Tests

3/3 passed in `tests/security/resources-showcase-security.test.ts`:
- `401 Unauthorized` on unauthenticated `POST/PATCH/DELETE` across all 6 resource, project, and gallery endpoints + `403 Forbidden` CSRF rejection on cross-origin Editor mutations
- Article XSS sanitization (`<script>`, `onerror=`, `javascript:` links stripped), `400` rejection of script-only article bodies, and `400` rejection of `javascript:` external URLs
- Strict `MediaAsset.kind` boundary enforcement (`400` when attaching image to `file`, document to `picture`, or document to project cover / gallery)

## Performance Tests

| Metric | Target | Actual | Status |
|--------|--------|--------|--------|
| Public `GET /api/resources` & `GET /api/projects` p95 (30 requests, SQLite WAL) | < 250 ms | < 5 ms | ✅ |
| Static Typecheck & ESLint (`tsc --noEmit`, `eslint .`) | 0 errors | 0 errors | ✅ |

## Coverage Report

| Module | Statements | Branches | Functions | Lines |
|--------|------------|----------|-----------|-------|
| `src/modules/resources-showcase/domain/entities.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/modules/resources-showcase/application/schemas.ts` | 100.00% | 100.00% | 66.66% | 100.00% |
| `src/modules/resources-showcase/application/seed-showcase.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/modules/resources-showcase/application/project-service.ts` | 88.35% | 43.24% | 100.00% | 88.35% |
| `src/modules/resources-showcase/application/resource-service.ts` | 77.63% | 51.28% | 100.00% | 77.63% |
| `src/modules/resources-showcase/application/media-cleanup.ts` | 78.78% | 60.00% | 100.00% | 78.78% |
| `src/modules/resources-showcase/infrastructure/drizzle-project-repo.ts` | 96.12% | 78.57% | 100.00% | 96.12% |
| `src/modules/resources-showcase/infrastructure/drizzle-resource-repo.ts` | 95.95% | 77.27% | 100.00% | 95.95% |
| **Overall Project (Bolts 001–005)** | **93.25%** | **73.52%** | **98.40%** | **93.25%** |

## Issues Found

| Issue | Severity | Status |
|-------|----------|--------|
| None | - | - |

## Ready for Completion

- [x] All acceptance criteria met
- [x] Code coverage > 80% (93.25% overall; 98.40% functions)
- [x] No critical/high severity issues open
- [x] Performance targets met
- [x] Security tests passing
