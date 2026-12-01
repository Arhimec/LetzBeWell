---
id: 002-dynamic-page-renderer-and-page-manager
unit: 005-letzbewell-web-platform-ui
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:36:00.000Z
assigned_bolt: 006-letzbewell-web-platform-ui
implemented: true
---

# Story: 002-dynamic-page-renderer-and-page-manager

## User Story

**As a** non-technical Editor  
**I want** a simple Page Manager to create new pages, update page titles/navigation links, and delete entire pages in just a few clicks  
**So that** I can maintain the full website structure without asking a developer or website administrator  

## Acceptance Criteria

- [ ] **Given** any public route backed by `002-page-cms`, **When** loaded, **Then** the dynamic page renderer renders each ordered section (`hero`, `rich_text`, `feature_cards`, `image_gallery`, `cta_banner`, `team_grid`) using LetzBeWell's design system components
- [ ] **Given** an authenticated Editor clicks `Manage Pages` in the top Editor bar, **When** filling out New Page (title with live slug preview, "Show in navigation" toggle), **Then** saving creates the page, updates live site navigation immediately, and navigates the Editor to the new page ready to add sections
- [ ] **Given** an authenticated Editor clicks Rename/Settings on any page, **When** saving changes, **Then** the page title, slug, or nav placement updates live immediately
- [ ] **Given** an authenticated Editor clicks Delete Page on a non-system page, **When** confirming in the explicit delete confirmation dialog, **Then** the page is permanently deleted, removed from navigation, and the Editor is redirected to `/` with a confirmation toast

## Technical Notes

- Keep form language plain and jargon-free ("Page Name", "Web Address", "Show in Top Menu") to optimize for non-technical Editors (NFR-1).
- Never allow deleting the root Home page; show a helpful tooltip explaining it can be edited instead.

## Dependencies

### Requires
- `001-design-system-and-adaptive-shell`
- `002-page-cms` (`001-page-crud-and-routing`)

### Enables
- `003-inline-visual-section-editor`

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Editor enters a slug already in use | Inline validation message appears immediately without closing the modal |
| Newly created page has no sections yet | Shows a welcoming empty state with a prominent `+ Add First Section` button for Editors |

## Out of Scope

- Nested multi-level dropdown menus (flat single-row nav + mobile strip matches prototype)
