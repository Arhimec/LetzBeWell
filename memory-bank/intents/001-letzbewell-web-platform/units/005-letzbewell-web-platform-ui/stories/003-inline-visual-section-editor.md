---
id: 003-inline-visual-section-editor
unit: 005-letzbewell-web-platform-ui
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:36:00.000Z
assigned_bolt: 006-letzbewell-web-platform-ui
implemented: true
---

# Story: 003-inline-visual-section-editor

## User Story

**As a** non-technical Editor  
**I want** clear inline visual buttons on every page section to edit, reorder, delete, or insert new sections directly on the page  
**So that** I can update any part of a page in under 3 minutes without needing technical training  

## Acceptance Criteria

- [ ] **Given** I am signed in as an Editor viewing any CMS page, **When** looking at the page, **Then** each section displays a clean, unobtrusive action bar (`Edit`, `Move Up`, `Move Down`, `Delete`) and `+ Add Section Here` buttons appear cleanly between sections and at the bottom of the page (≤ 2 clicks to start editing)
- [ ] **Given** I click `+ Add Section`, **When** choosing from visual block cards (`Hero Banner`, `Text Section`, `Feature Cards`, `Photo Gallery`, `Call-to-Action`, `Team Grid`), **Then** a plain-language form with live image upload opens and saves live immediately
- [ ] **Given** I click `Edit` on an existing section, **When** updating text, cards, links, or images and clicking `Save Live`, **Then** the section updates immediately in-place with a success toast
- [ ] **Given** I click `Move Up` or `Move Down`, **When** triggered, **Then** the section swaps position immediately and persists via the reorder API
- [ ] **Given** I click `Delete` on a section, **When** triggered, **Then** a clear confirmation modal asks me to confirm before deleting the section permanently
- [ ] **Given** I log out or open the page in an incognito window, **When** viewing the page, **Then** zero editing toolbars or buttons are rendered

## Technical Notes

- Include a simple formatting toolbar (Bold, Italic, Heading, Bullet List, Link) for Rich Text blocks so non-technical Editors never have to type raw HTML tags.
- Upload images directly inside the section modal via `001-auth-and-media` with instant thumbnail preview.

## Dependencies

### Requires
- `002-dynamic-page-renderer-and-page-manager`
- `002-page-cms` (`002-section-block-crud`, `003-section-reordering`, `004-cms-content-sanitization`)

### Enables
- End-to-end self-service editing goal (NFR-1)

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Editor clicks Save while image upload is still in progress | Save button disabled with upload progress indicator until image upload completes |
| Top section's `Move Up` or bottom section's `Move Down` | Button cleanly disabled |

## Out of Scope

- Drag-and-drop freeform pixel positioning (structured responsive blocks keep the design clean and mobile-safe)
