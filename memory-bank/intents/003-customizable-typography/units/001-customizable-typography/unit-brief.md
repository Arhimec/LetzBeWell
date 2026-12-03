---
unit: 001-customizable-typography
intent: 003-customizable-typography
unit_type: full-stack
default_bolt_type: simple-construction-bolt
phase: inception
status: complete
created: 2026-12-03T19:52:00.000Z
updated: 2026-12-03T19:52:00.000Z
---

# Unit Brief: Customizable Typography (`001-customizable-typography`)

## Purpose

Enable non-technical LetzBeWell Editors to customize font name, size, and color globally across the entire site and individually per CMS page section, backed by self-hosted `next/font/google` typography and strict Zod validation.

## Scope

### In Scope
- Curated 8-font self-hosted registry (`Bricolage Grotesque`, `DM Sans`, `Plus Jakarta Sans`, `Nunito`, `Inter`, `Lora`, `Merriweather`, `Playfair Display`), size scales, and brand color presets in `src/modules/page-cms/domain/typography.ts`
- `site_settings` SQLite table, Drizzle schema, repository, service, and `/api/site-settings/typography` (`GET`, `PUT`, `DELETE`) route
- Server-rendered root CSS variable injection in `src/app/layout.tsx` and live DOM updates in `SiteTypographyModal.tsx` (accessible via Editor toolbar & footer)
- Optional `typography` field across all 6 CMS block entities, Zod schemas, `SectionRenderer.tsx`, and a collapsible **Font, Size & Color** panel in `SectionEditorModal.tsx`

### Out of Scope
- Inline word-by-word font/color spans inside `RichTextEditor`
- Arbitrary external font URL imports (self-hosted fonts only for privacy and speed)

---

## Story Summary

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| `001-site-wide-typography-settings` | Persist and apply site-wide font family, size, and color settings via Editor modal | Must | Planned |
| `002-per-section-typography-overrides` | Add optional per-section font, size, and color overrides to all CMS blocks | Must | Planned |

---

## Bolt Suggestions

| Bolt | Type | Stories | Objective |
|------|------|---------|-----------|
| `009-customizable-typography` | Simple | `001-site-wide-typography-settings`, `002-per-section-typography-overrides` | Implement site-wide and per-section font name, size, and color customization |
