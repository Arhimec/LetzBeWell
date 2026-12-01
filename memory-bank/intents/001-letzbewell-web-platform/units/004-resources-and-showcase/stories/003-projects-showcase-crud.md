---
id: 003-projects-showcase-crud
unit: 004-resources-and-showcase
intent: 001-letzbewell-web-platform
status: complete
priority: should
created: 2026-12-01T19:35:00.000Z
assigned_bolt: 005-resources-and-showcase
implemented: true
---

# Story: 003-projects-showcase-crud

## User Story

**As an** Editor  
**I want** to publish, edit, and delete nonprofit projects categorized as Present, Past, or Future  
**So that** the community and partners can follow LetzBeWell's field initiatives and impact  

## Acceptance Criteria

- [ ] **Given** visitors query `GET /api/projects` (optionally filtered by `status=present|past|future` or `featured=true`), **When** fetched, **Then** projects are returned with title, status, beneficiary group, location, date label, summary, impact, cover URL/preset theme, and photo count
- [ ] **Given** an authenticated Editor creates, edits, or deletes a project, **When** saved, **Then** changes persist immediately and `featured=true` surfaces the latest active (`present`) projects for the Home page
- [ ] **Given** an invalid `status` value, **When** submitted, **Then** the API returns HTTP `400`
- [ ] **Given** a fresh database, **When** seeded, **Then** all 6 prototype projects across Luxembourg are populated idempotently

## Technical Notes

- Supports fallback to the 3 illustrated SVG preset themes (`amber`, `mint`, `coral`) when no custom cover photo is uploaded.

## Dependencies

### Requires
- `001-auth-and-media` (`002-auth-guard-and-rate-limiting`)

### Enables
- `004-project-photo-gallery`
- `006-resources-projects-and-contact-ui` (UI)

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Deleting a project with attached gallery photos | Cascades deletion of `ProjectPhoto` links and cleans up unreferenced media files |

## Out of Scope

- Project budget tracking or donor fundraising bars
