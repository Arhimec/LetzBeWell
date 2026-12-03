---
unit: 001-editable-page-images-and-logo
intent: 002-editable-page-images-and-logo
unit_type: full-stack
default_bolt_type: simple-construction-bolt
phase: inception
status: complete
created: 2026-12-03T18:40:00.000Z
updated: 2026-12-03T18:40:00.000Z
---

# Unit Brief: Editable Page Images & Official Logo (`001-editable-page-images-and-logo`)

## Purpose

Integrate LetzBeWell's official circular logo artwork across all brand surfaces (including favicon and Cloud Run static assets) and enable authenticated Editors to upload, replace, and remove photos directly on existing CMS sections and Project cards without leaving the inline editing flow.

## Scope

### In Scope
- Official logo asset at `public/images/letzbewell-logo.jpg` and favicon at `src/app/icon.jpg` (replacing `src/app/icon.svg`)
- `Dockerfile` runner stage copying `/app/public` for Cloud Run standalone deployments
- Updated `LetzBeWellLogo.tsx` (`BrandHeaderLogo`, `BrandHeroLockup`, `HeartSunLeafEmblem` / `LetzBeWellEmblem`) and `not-found.tsx`
- Reusable `onClear` ("Remove Photo") action in `ImageUploadField.tsx`
- Optional, backward-compatible image fields in `page-cms` domain entities & Zod block schemas (`hero`, `rich_text`, `feature_cards`, `cta_banner`, `team_grid`)
- Responsive image rendering in `SectionRenderer.tsx` with clean fallbacks (logo card in Hero, initials avatar in Team Grid, clean text-only layout when omitted)
- Inline photo upload/replace/remove controls in `SectionEditorModal.tsx` across all 6 block types
- Direct cover photo upload/replace/remove inside Create/Edit Project modal in `ProjectsPageClient.tsx`

### Out of Scope
- Image cropping/filters or stock media library browser
- Changes to `/api/media` storage backends (`GcsBlobStore` / `LocalDiskBlobStore` already handle uploads persistently)

---

## Story Summary

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| `001-official-brand-logo-integration` | Replace SVG emblem and favicon with official LetzBeWell logo asset | Must | Planned |
| `002-editable-images-across-cms-blocks-and-projects` | Enable image upload, replacement, and removal across existing CMS blocks and project editor | Must | Planned |

---

## Bolt Suggestions

| Bolt | Type | Stories | Objective |
|------|------|---------|-----------|
| `008-editable-page-images-and-logo` | Simple | `001-official-brand-logo-integration`, `002-editable-images-across-cms-blocks-and-projects` | Integrate official brand logo and make images editable across all existing CMS blocks and projects |
