---
id: 008-editable-page-images-and-logo
unit: 001-editable-page-images-and-logo
intent: 002-editable-page-images-and-logo
type: simple-construction-bolt
status: complete
stories:
  - 001-official-brand-logo-integration
  - 002-editable-images-across-cms-blocks-and-projects
created: 2026-12-03T18:40:00.000Z
started: 2026-12-03T18:40:00.000Z
completed: "2026-12-03T18:54:10Z"
current_stage: null
stages_completed:
  - name: plan
    completed: 2026-12-03T18:43:35.000Z
    artifact: implementation-plan.md
  - name: implement
    completed: 2026-12-03T18:50:50.000Z
    artifact: implementation-walkthrough.md
  - name: test
    completed: 2026-12-03T18:53:40.000Z
    artifact: test-walkthrough.md
  - name: test
    completed: 2026-12-03T18:53:40Z
    artifact: test-walkthrough.md
requires_bolts:
  - 006-letzbewell-web-platform-ui
  - 007-letzbewell-web-platform-ui
enables_bolts: []
requires_units: []
blocks: false
complexity:
  avg_complexity: 2
  avg_uncertainty: 1
  max_dependencies: 2
  testing_scope: 2
---

# Bolt: 008-editable-page-images-and-logo

## Overview

Replace the prototype SVG emblem and favicon with LetzBeWell's official circular logo artwork and add direct photo upload, replacement, and removal across all existing CMS page section types (`hero`, `rich_text`, `feature_cards`, `cta_banner`, `team_grid`, `image_gallery`) plus the Create/Edit Project form.

## Objective

Deliver immediate brand authenticity and full visual editing control on existing pages while maintaining 100% backward compatibility with existing live Cloud Run SQLite content.

## Stories Included

- [x] **001-official-brand-logo-integration**: Replace SVG emblem and favicon with official LetzBeWell logo asset (Must)
- [x] **002-editable-images-across-cms-blocks-and-projects**: Enable image upload, replacement, and removal across existing CMS blocks and project editor (Must)

## Bolt Type

**Type**: Simple Construction Bolt  
**Definition**: `.specsmd/aidlc/templates/construction/bolt-types/simple-construction-bolt.md`

## Stages

- ✅ **1. plan**: Complete → `implementation-plan.md`
- ✅ **2. implement**: Complete → `implementation-walkthrough.md`
- ✅ **3. test**: Complete → `test-walkthrough.md`

## Dependencies

### Requires
- `006-letzbewell-web-platform-ui` (Brand components, `ImageUploadField`, `SectionRenderer`, `SectionEditorModal`)
- `007-letzbewell-web-platform-ui` (`ProjectsPageClient` & live showcase)

### Enables
- Updated Cloud Run deployment with official logo and editable page imagery

## Success Criteria

- [x] Official logo serves at `/images/letzbewell-logo.jpg` locally and inside Cloud Run Docker standalone builds, and replaces `src/app/icon.svg` with `src/app/icon.jpg`
- [x] Editors can upload, replace, and remove photos on Hero, Rich Text, Feature Cards, CTA Banner, Team Grid, Image Gallery, and Project forms
- [x] Existing live CMS sections without image fields validate and render cleanly with graceful fallbacks
- [x] `npm run typecheck`, `npm run lint`, `npm run build`, and full Vitest suite pass with zero errors
