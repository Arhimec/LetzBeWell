---
id: 001-page-crud-and-routing
unit: 002-page-cms
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:34:00.000Z
assigned_bolt: 002-page-cms
implemented: true
---

# Story: 001-page-crud-and-routing

## User Story

**As an** Editor  
**I want** to create, rename, configure navigation placement for, and delete entire website pages with immediate live publishing  
**So that** I can expand or reorganize the LetzBeWell website without developer or administrator assistance  

## Acceptance Criteria

- [ ] **Given** an authenticated Editor submits a new page with title, slug (normalized kebab-case), `show_in_nav`, and `nav_order`, **When** saved, **Then** the page is persisted and immediately queryable via `GET /api/pages/:slug` and included in `GET /api/pages/nav` (no draft state)
- [ ] **Given** a duplicate slug or a reserved prefix (`api`, `media`, `login`), **When** creating or renaming a page, **Then** the API rejects it with HTTP `409` / `400` and a clear validation message
- [ ] **Given** an authenticated Editor updates a page's title, description, slug, `show_in_nav`, or `nav_order`, **When** saved, **Then** live page metadata and navigation order reflect the update immediately
- [ ] **Given** an authenticated Editor deletes a non-system page, **When** confirmed via `DELETE /api/pages/:id`, **Then** the page and all its child `PageSection` records are removed atomically
- [ ] **Given** a fresh database, **When** the seed script runs, **Then** initial prototype pages (`home`, `about`, `team`) and their sections are seeded idempotently

## Technical Notes

- Protected core home route (`home` / `/`) should not allow accidental deletion of the root landing route (mark `is_system_page: true` on home, while still allowing full section editing on it).
- Unknown slugs return HTTP `404`.

## Dependencies

### Requires
- `001-auth-and-media` (`002-auth-guard-and-rate-limiting`)

### Enables
- `002-section-block-crud`
- `002-dynamic-page-renderer-and-page-manager` (UI)

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Title contains spaces, accents, or punctuation (e.g., `"Parents & Kids!"`) | Auto-slugifies cleanly to `parents-kids` |
| Attempting to delete root `home` page | Returns HTTP `400` with clear explanation that the Home page cannot be deleted (only edited) |

## Out of Scope

- Draft/publish staging states or scheduled publishing
