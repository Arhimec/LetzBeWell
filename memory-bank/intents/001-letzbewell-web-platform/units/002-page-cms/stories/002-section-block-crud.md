---
id: 002-section-block-crud
unit: 002-page-cms
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:34:00.000Z
assigned_bolt: 002-page-cms
implemented: true
---

# Story: 002-section-block-crud

## User Story

**As an** Editor  
**I want** to add, edit, and delete individual modular sections on any page  
**So that** I can update parts of a page quickly and independently without risking the rest of the site  

## Acceptance Criteria

- [ ] **Given** an authenticated Editor adds a section to an existing page with a supported `block_type` (`hero`, `rich_text`, `feature_cards`, `image_gallery`, `cta_banner`, `team_grid`) and valid `content_json`, **When** saved, **Then** the section is appended at the next `sort_order` and immediately returned on public page fetches
- [ ] **Given** an authenticated Editor edits a section's `content_json`, **When** saved via `PATCH /api/sections/:id`, **Then** changes are validated, persisted, and immediately live
- [ ] **Given** an authenticated Editor deletes a section via `DELETE /api/sections/:id`, **When** executed, **Then** the section is removed and remaining sections on the page maintain a clean contiguous order
- [ ] **Given** an unsupported `block_type` or malformed `content_json`, **When** submitted, **Then** the API returns HTTP `400` with field-level validation errors

## Technical Notes

- Define typed schemas (e.g., Zod) per `block_type` so each section block has predictable, easy-to-edit fields for non-technical editors.
- Include optional `insert_after_section_id` on create so Editors can insert a new section directly where they want it on the page.

## Dependencies

### Requires
- `001-page-crud-and-routing`
- `004-cms-content-sanitization`

### Enables
- `003-section-reordering`
- `003-inline-visual-section-editor` (UI)

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Page has 0 sections after deleting the last section | Returns empty `sections: []` cleanly so UI can offer "+ Add First Section" |
| Section references a deleted `media_asset_id` | Graceful fallback in response without crashing page load |

## Out of Scope

- Arbitrary raw HTML/JavaScript code injection blocks
