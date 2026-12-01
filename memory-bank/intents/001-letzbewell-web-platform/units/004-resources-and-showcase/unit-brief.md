---
unit: 004-resources-and-showcase
intent: 001-letzbewell-web-platform
unit_type: backend
default_bolt_type: ddd-construction-bolt
phase: inception
status: complete
created: 2026-12-01T19:32:00.000Z
updated: 2026-12-01T19:32:00.000Z
---

# Unit Brief: Resources & Projects Showcase (`004-resources-and-showcase`)

## Purpose

Power LetzBeWell's Educational Resources Hub (articles, downloadable files, curated external links, and educational pictures) and the Projects Showcase (`Present`, `Past`, `Future` initiatives with multi-photo galleries), all directly manageable by authenticated Editors.

## Scope

### In Scope
- Educational Resource CRUD supporting 4 distinct resource types: `article`, `file`, `link`, `picture`
- Category/type filtering (`All`, `Articles`, `Files`, `Links`, `Pictures`) and sanitized article body storage
- Integration with `001-auth-and-media` for real file downloads and picture storage
- Projects Showcase CRUD with status (`present`, `past`, `future`), beneficiary tag, location, date label, summary, impact statement, and Home featured query
- Multi-photo gallery attachment, cover photo selection, and photo removal for projects
- Seed migration of prototype resources and projects

### Out of Scope
- Raw binary upload validation & disk I/O (delegated to `001-auth-and-media`)
- Frontend reader/lightbox/gallery UIs (owned by Unit `005`)

---

## Assigned Requirements

| FR | Requirement | Priority |
|----|-------------|----------|
| FR-7 | Educational Resources Hub (Articles, Files, Links & Pictures) | Must |
| FR-8 | Projects Showcase & Photo Gallery Management | Should |

---

## Domain Concepts

### Key Entities
| Entity | Description | Attributes |
|--------|-------------|------------|
| `ResourceItem` | Educational item in the Knowledge Hub | `id`, `type` (`article\|file\|link\|picture`), `title`, `summary`, `tag`, `author`, `published_at`, `article_html`, `external_url`, `media_asset_id`, `created_at` |
| `Project` | Nonprofit field initiative | `id`, `title`, `status` (`present\|past\|future`), `beneficiary`, `location`, `date_label`, `summary`, `impact`, `cover_media_id`, `preset_theme`, `created_at` |
| `ProjectPhoto` | Photo attached to a project gallery | `id`, `project_id`, `media_asset_id`, `caption`, `sort_order` |

### Key Operations
| Operation | Description | Inputs | Outputs |
|-----------|-------------|--------|---------|
| `listResources` | Filter educational resources by type (`all\|article\|file\|link\|picture`) | `type` | `ResourceItem[]` with download/image URLs |
| `manageResource` | Create/update/delete Article, File, Link, or Picture (sanitizing article HTML & validating URLs) | Resource payload | `ResourceItem` or `204` |
| `listProjects` | Filter projects by status or fetch featured `present` projects | `status`, `featured` | `Project[]` |
| `manageProject` | Create/update/delete Project metadata | Project payload | `Project` or `204` |
| `manageProjectPhotos` | Attach uploaded photos, set cover photo, or remove photo from project gallery | `project_id`, `media_asset_id` | Updated `ProjectPhoto[]` |

---

## Story Summary

| Metric | Count |
|--------|-------|
| Total Stories | 4 |
| Must Have | 2 |
| Should Have | 2 |
| Could Have | 0 |

### Stories

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| `001-resource-articles-and-links` | Educational articles & curated external links CRUD and filtering | Must | Planned |
| `002-resource-files-and-pictures` | Downloadable resource files & educational pictures CRUD | Must | Planned |
| `003-projects-showcase-crud` | Projects showcase CRUD, status filters & Home featured feed | Should | Planned |
| `004-project-photo-gallery` | Multi-photo project gallery management & cover selection | Should | Planned |

---

## Dependencies

### Depends On
| Unit | Reason |
|------|--------|
| `001-auth-and-media` | Protects Editor write endpoints and stores uploaded files, pictures, and project photos |

### Depended By
| Unit | Reason |
|------|--------|
| `005-letzbewell-web-platform-ui` | Renders Resources Hub, Article reader, Picture lightbox, and Projects Showcase |

### External Dependencies
| System | Purpose | Risk |
|--------|---------|------|
| None | Uses `001-auth-and-media` and relational DB | Low |

---

## Technical Context

### Suggested Technology
Relational tables (`resources`, `projects`, `project_photos`) referencing `media_assets` in `001-auth-and-media`, with strict URL scheme validation (`https://` / `http://` only) for external links and HTML sanitization for article bodies.

### Integration Points
| Integration | Type | Protocol |
|-------------|------|----------|
| Resources & Projects API | REST API | HTTP / JSON |

### Data Storage
| Data | Type | Volume | Retention |
|------|------|--------|-----------|
| Resources & Projects metadata | SQL | Low-Medium | Persistent |

---

## Constraints

- External link URLs must reject unsafe schemes (`javascript:`, `data:`).
- Article content must be sanitized server-side before storage/rendering.
- Deleting a file/picture resource or project photo should clean up orphaned media assets safely.

---

## Success Criteria

### Functional
- [ ] All 4 resource types (Articles, Files, Links, Pictures) filter, display, and download/open properly
- [ ] Editors can upload real PDFs/files and pictures without touching the server
- [ ] Projects filter cleanly by `Present`, `Past`, `Future` and support multi-photo galleries

### Non-Functional
- [ ] API p95 < 250ms
- [ ] Sanitized article HTML and validated external links prevent XSS

### Quality
- [ ] Unit and integration tests cover all 4 resource types and project galleries
- [ ] All acceptance criteria met

---

## Bolt Suggestions

| Bolt | Type | Stories | Objective |
|------|------|---------|-----------|
| `005-resources-and-showcase` | DDD | `001-resource-articles-and-links`, `002-resource-files-and-pictures`, `003-projects-showcase-crud`, `004-project-photo-gallery` | Complete Resources Hub & Projects Showcase backend |
