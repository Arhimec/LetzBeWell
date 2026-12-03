---
id: 002-per-section-typography-overrides
unit: 001-customizable-typography
intent: 003-customizable-typography
status: complete
priority: must
created: 2026-12-03T19:52:00.000Z
assigned_bolt: 009-customizable-typography
implemented: true
---

# Story: 002-per-section-typography-overrides

## User Story

**As an** authenticated Editor  
**I want** to optionally customize font family, size, and color for any individual CMS page section (`Hero`, `Rich Text`, `Feature Cards`, `Image Gallery`, `CTA Banner`, `Team Grid`)  
**So that** specific sections can stand out visually while preserving global site defaults everywhere else  

## Acceptance Criteria

- [ ] **Given** any existing CMS block in SQLite without `typography`, **When** validated and rendered, **Then** it remains 100% valid and inherits site-wide typography seamlessly
- [ ] **Given** an Editor opens `SectionEditorModal` on any of the 6 block types, **When** they expand **Font, Size & Color (Optional)**, **Then** they can pick heading/body font, heading/body size, and heading/body color with live preview or reset back to inherited defaults
- [ ] **Given** a section saved with custom typography, **When** rendered by `SectionRenderer`, **Then** scoped CSS custom properties apply the chosen font family, size scale, and colors cleanly without leaking outside the section
- [ ] **Given** unsafe color strings (e.g. `red; background:url(javascript:alert(1))`) or unknown font names, **When** submitted to `validateAndSanitizeBlockContent`, **Then** Zod validation rejects them cleanly
