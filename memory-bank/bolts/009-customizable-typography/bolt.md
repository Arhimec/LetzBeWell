---
id: 009-customizable-typography
unit: 001-customizable-typography
intent: 003-customizable-typography
type: simple-construction-bolt
status: complete
stories:
  - 001-site-wide-typography-settings
  - 002-per-section-typography-overrides
created: 2026-12-03T19:52:00.000Z
started: 2026-12-03T19:52:00.000Z
completed: "2026-12-03T20:01:28Z"
current_stage: null
stages_completed:
  - name: plan
    completed: 2026-12-03T19:52:25.000Z
    artifact: implementation-plan.md
  - name: implement
    completed: 2026-12-03T19:58:40.000Z
    artifact: implementation-walkthrough.md
  - name: test
    completed: 2026-12-03T20:01:05.000Z
    artifact: test-walkthrough.md
requires_bolts:
  - 006-letzbewell-web-platform-ui
  - 008-editable-page-images-and-logo
enables_bolts: []
requires_units: []
blocks: false
complexity:
  avg_complexity: 2
  avg_uncertainty: 1
  max_dependencies: 2
  testing_scope: 2
---

# Bolt: 009-customizable-typography

## Overview

Add self-hosted, XSS-safe typography customization allowing Editors to modify font family (name), size, and color both site-wide (persisted in SQLite and applied via root CSS custom properties) and per CMS section block.

## Objective

Give non-technical LetzBeWell Editors intuitive, live-previewed control over site-wide and per-section typography while keeping zero external font requests, full mobile responsiveness, and 100% backward compatibility with live SQLite data.

## Stories Included

- [x] **001-site-wide-typography-settings**: Persist and apply site-wide font family, size, and color settings via Editor modal (Must)
- [x] **002-per-section-typography-overrides**: Add optional per-section font, size, and color overrides to all CMS blocks (Must)

## Bolt Type

**Type**: Simple Construction Bolt  
**Definition**: `.specsmd/aidlc/templates/construction/bolt-types/simple-construction-bolt.md`

## Stages

- ✅ **1. plan**: Complete → `implementation-plan.md`
- ✅ **2. implement**: Complete → `implementation-walkthrough.md`
- ✅ **3. test**: Complete → `test-walkthrough.md`

## Dependencies

### Requires
- `006-letzbewell-web-platform-ui` (Shell, `EditorAuthProvider`, `SectionRenderer`, `SectionEditorModal`)
- `008-editable-page-images-and-logo` (Latest CMS block schemas & renderers)

### Enables
- Updated live Cloud Run release with full visual + typography self-service editing

## Success Criteria

- [x] 8 curated fonts self-hosted via `next/font/google` in `layout.tsx`
- [x] Authenticated Editors can update and reset site-wide fonts, size scale, and heading/body colors live via `/api/site-settings/typography`
- [x] Authenticated Editors can override and reset fonts, sizes, and colors on any CMS section inside `SectionEditorModal`
- [x] Strict Zod validation rejects invalid font names, size tokens, and non-hex colors
- [x] `npm run typecheck`, `npm run lint`, `npm run build`, and full Vitest suite pass with zero errors
