---
id: 006-letzbewell-web-platform-ui
unit: 005-letzbewell-web-platform-ui
intent: 001-letzbewell-web-platform
type: simple-construction-bolt
status: complete
stories:
  - 001-design-system-and-adaptive-shell
  - 002-dynamic-page-renderer-and-page-manager
  - 003-inline-visual-section-editor
created: 2026-12-01T19:37:00.000Z
started: 2026-12-01T22:25:00.000Z
completed: "2026-12-01T21:42:24Z"
current_stage: null
stages_completed:
  - name: plan
    completed: 2026-12-01T22:26:16.000Z
    artifact: implementation-plan.md
  - name: implement
    completed: 2026-12-01T22:36:28.000Z
    artifact: implementation-walkthrough.md
  - name: test
    completed: 2026-12-01T22:42:05.000Z
    artifact: test-walkthrough.md
  - name: test
    completed: 2026-12-01T22:42:05Z
    artifact: test-walkthrough.md
requires_bolts:
  - 001-auth-and-media
  - 002-page-cms
enables_bolts:
  - 007-letzbewell-web-platform-ui
requires_units:
  - 001-auth-and-media
  - 002-page-cms
blocks: false
complexity:
  avg_complexity: 2
  avg_uncertainty: 1
  max_dependencies: 2
  testing_scope: 3
---

# Bolt: 006-letzbewell-web-platform-ui

## Overview

First frontend bolt building the *"Warm Radiant Optimism"* design system, adaptive desktop/mobile navigation shell, real URL routing, dynamic CMS page renderer, Page Manager, and non-technical inline visual section editor.

## Objective

Enable non-technical Editors to sign in and add, edit, reorder, or delete any page section or entire page in ≤ 3 minutes while preserving the prototype's warm visual identity and mobile UX.

## Stories Included

- [ ] **001-design-system-and-adaptive-shell**: Brand design system, real routing, responsive shell & Editor auth UI (Must)
- [ ] **002-dynamic-page-renderer-and-page-manager**: Dynamic section renderer & full-page manager UI (Must)
- [ ] **003-inline-visual-section-editor**: Non-technical inline visual section editor (Must)

## Bolt Type

**Type**: Simple Construction Bolt  
**Definition**: `.specsmd/aidlc/templates/construction/bolt-types/simple-construction-bolt.md`

## Stages

- ✅ **1. plan**: Complete → `implementation-plan.md`
- ✅ **2. implement**: Complete → `implementation-walkthrough.md`
- ✅ **3. test**: Complete → `test-walkthrough.md`

## Dependencies

### Requires
- `001-auth-and-media` (Auth & media upload APIs)
- `002-page-cms` (Pages & sections APIs)

### Enables
- `007-letzbewell-web-platform-ui`

## Success Criteria

- [x] Compiled Tailwind CSS < 100 KB gzipped; zero horizontal overflow at `320px`
- [x] Accessible dialogs (`role="dialog"`, `aria-modal="true"`, Escape, scroll lock) and consistent header/footer logout
- [x] Non-technical Editor workflow verified end-to-end (create page, add/edit/reorder/delete section with confirmation)
