---
id: 003-section-reordering
unit: 002-page-cms
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:34:00.000Z
assigned_bolt: 002-page-cms
implemented: true
---

# Story: 003-section-reordering

## User Story

**As an** Editor  
**I want** to reorder sections on a page (move up, move down, or set explicit order)  
**So that** I can adjust the visual flow of any page effortlessly  

## Acceptance Criteria

- [ ] **Given** a page with multiple sections, **When** an authenticated Editor calls `PUT /api/pages/:pageId/sections/reorder` with an ordered array of all section IDs belonging to that page, **Then** `sort_order` values (`0..N-1`) are updated atomically inside a single database transaction
- [ ] **Given** the ordered array contains an ID not belonging to that page or omits an existing section, **When** submitted, **Then** the API rejects the request with HTTP `400` and leaves existing order unchanged
- [ ] **Given** a successful reorder, **When** public visitors fetch the page, **Then** sections are returned in the exact new order immediately

## Technical Notes

- Wrapping reorder updates in a transaction avoids transient duplicate/broken ordering states.

## Dependencies

### Requires
- `002-section-block-crud`

### Enables
- Move Up / Move Down controls in `003-inline-visual-section-editor` (UI)

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Reordering a page with 0 or 1 sections | Succeeds as a clean no-op returning current sections |
| Duplicate section ID in input array | Rejected with HTTP `400` |

## Out of Scope

- Moving sections across two different pages
