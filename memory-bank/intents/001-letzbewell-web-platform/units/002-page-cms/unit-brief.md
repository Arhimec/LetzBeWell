---
unit: 002-page-cms
intent: 001-letzbewell-web-platform
unit_type: backend
default_bolt_type: ddd-construction-bolt
phase: inception
status: complete
created: 2026-12-01T19:32:00.000Z
updated: 2026-12-01T19:32:00.000Z
---

# Unit Brief: Page & Section CMS (`002-page-cms`)

## Purpose

Enable authenticated Editors to autonomously create, edit, reorder, and delete modular page sections and entire pages—publishing live immediately (no draft workflow)—while keeping all rendered HTML strictly sanitized.

## Scope

### In Scope
- Full-page CRUD (title, unique URL slug, navigation visibility, nav order, metadata) with immediate live publish
- Modular section/block CRUD (`hero`, `rich_text`, `feature_cards`, `image_gallery`, `cta_banner`, `team_grid`) attached to any page
- Atomic section reordering (move up/down or ordered ID list)
- Strict server-side HTML sanitization and JSON schema validation for block payloads
- Idempotent seed migration of prototype pages (`Home`, `About`, `Team`, etc.) into CMS pages/sections

### Out of Scope
- Draft/staging/approval workflows (explicitly excluded—immediate live publishing)
- Event registrations, program inquiries, resources, and project galleries (owned by Units `003` and `004`)
- Frontend visual editor UI (owned by Unit `005`)

---

## Assigned Requirements

| FR | Requirement | Priority |
|----|-------------|----------|
| FR-2 | Self-Service Full-Page Management (Page CRUD & Routing) | Must |
| FR-3 | Self-Service Modular Section Editing (Part-of-Page CRUD) | Must |

---

## Domain Concepts

### Key Entities
| Entity | Description | Attributes |
|--------|-------------|------------|
| `Page` | Website page addressable by slug | `id`, `slug`, `title`, `description`, `is_system_page`, `show_in_nav`, `nav_order`, `created_at`, `updated_at` |
| `PageSection` | Modular content block belonging to a page | `id`, `page_id`, `block_type`, `sort_order`, `content_json`, `created_at`, `updated_at` |

### Key Operations
| Operation | Description | Inputs | Outputs |
|-----------|-------------|--------|---------|
| `listNavigationPages` | Return ordered public navigation items | None | Ordered `Page[]` summaries |
| `getPageBySlug` | Fetch page metadata + ordered sanitized sections | `slug` | `Page` with `PageSection[]` or `404` |
| `createPage` / `updatePage` / `deletePage` | Full page lifecycle (immediate live publish) | Page fields / `page_id` | Updated `Page` or `204` |
| `addSection` / `updateSection` / `deleteSection` | Modular section lifecycle with schema validation & HTML sanitization | `page_id`, `block_type`, `content_json` | Updated `PageSection` or `204` |
| `reorderSections` | Update `sort_order` of sections within a page atomically | `page_id`, `ordered_section_ids[]` | Ordered `PageSection[]` |

---

## Story Summary

| Metric | Count |
|--------|-------|
| Total Stories | 4 |
| Must Have | 4 |
| Should Have | 0 |
| Could Have | 0 |

### Stories

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| `001-page-crud-and-routing` | Full-page CRUD, slug registry, nav ordering & seed pages | Must | Planned |
| `002-section-block-crud` | Modular section block add, edit & delete with live publish | Must | Planned |
| `003-section-reordering` | Atomic section reordering within a page | Must | Planned |
| `004-cms-content-sanitization` | Strict server-side HTML sanitization & block schema validation | Must | Planned |

---

## Dependencies

### Depends On
| Unit | Reason |
|------|--------|
| `001-auth-and-media` | Protects all CMS write endpoints and stores section images |

### Depended By
| Unit | Reason |
|------|--------|
| `005-letzbewell-web-platform-ui` | Renders dynamic pages/sections and powers inline visual CMS editing |

### External Dependencies
| System | Purpose | Risk |
|--------|---------|------|
| None | Self-contained relational storage | Low |

---

## Technical Context

### Suggested Technology
Relational database tables (`pages`, `page_sections`) with validated JSON block payloads and server-side HTML sanitizer (e.g., `sanitize-html` / DOMPurify).

### Integration Points
| Integration | Type | Protocol |
|-------------|------|----------|
| Pages & Sections API | REST API | HTTP / JSON |

### Data Storage
| Data | Type | Volume | Retention |
|------|------|--------|-----------|
| Pages & Page Sections | SQL | Low (< 1,000 rows) | Persistent until deleted |

---

## Constraints

- Immediate live publish on save—no `draft` status column or staging pipeline.
- Prevent duplicate slugs and guard system-reserved route prefixes (`/api`, `/media`).
- Deleting a page cascades cleanly to its child sections.

---

## Success Criteria

### Functional
- [ ] Editors can create, rename, reorder in nav, and delete entire pages
- [ ] Editors can add, edit, reorder, and delete sections of all supported block types
- [ ] All changes are immediately live on public page fetches

### Non-Functional
- [ ] API p95 response time < 250ms
- [ ] XSS payloads (`<script>`, `onerror=`, `javascript:`) are stripped on write and never rendered

### Quality
- [ ] Unit and integration tests cover CRUD, reordering, slug conflicts, and XSS sanitization
- [ ] All acceptance criteria met

---

## Bolt Suggestions

| Bolt | Type | Stories | Objective |
|------|------|---------|-----------|
| `002-page-cms` | DDD | `001-page-crud-and-routing`, `002-section-block-crud`, `003-section-reordering`, `004-cms-content-sanitization` | Complete self-service Page & Section CMS backend with XSS sanitization |
