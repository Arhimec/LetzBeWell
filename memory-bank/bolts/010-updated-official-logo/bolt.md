---
id: 010-updated-official-logo
unit: 001-updated-official-logo
intent: 004-updated-official-logo
type: simple-construction-bolt
status: complete
stories:
  - 001-updated-official-logo-and-wordmark
created: 2026-12-10T18:58:00.000Z
started: 2026-12-10T18:58:00.000Z
completed: "2026-12-10T19:04:07Z"
current_stage: null
stages_completed:
  - name: plan
    completed: 2026-12-10T19:00:20.000Z
    artifact: implementation-plan.md
  - name: implement
    completed: 2026-12-10T19:02:15.000Z
    artifact: implementation-walkthrough.md
  - name: test
    completed: 2026-12-10T19:03:40.000Z
    artifact: test-walkthrough.md
  - name: test
    completed: 2026-12-10T19:03:40Z
    artifact: test-walkthrough.md
requires_bolts:
  - 008-editable-page-images-and-logo
enables_bolts: []
requires_units: []
blocks: false
complexity:
  avg_complexity: 1
  avg_uncertainty: 1
  max_dependencies: 1
  testing_scope: 1
---

# Bolt: 010-updated-official-logo

## Overview

Replace the existing circular JPG brand emblem and favicon with the newly uploaded transparent-background PNG **`LëtzBeWell`** logo and update the header/footer wordmark to match its amber (`#EBAF06`) + teal (`#14979E`) styling.

## Objective

Deliver the updated official logo seamlessly across Header, Footer, Hero brand card, 404 page, favicon, automated tests, and the live Cloud Run deployment.

## Stories Included

- [x] **001-updated-official-logo-and-wordmark**: Integrate new transparent PNG LëtzBeWell logo, favicon, and harmonized wordmark (Must)

## Bolt Type

**Type**: Simple Construction Bolt  
**Definition**: `.specsmd/aidlc/templates/construction/bolt-types/simple-construction-bolt.md`

## Stages

- ✅ **1. plan**: Complete → `implementation-plan.md`
- ✅ **2. implement**: Complete → `implementation-walkthrough.md`
- ✅ **3. test**: Complete → `test-walkthrough.md`

## Dependencies

### Requires
- `008-editable-page-images-and-logo` (Existing static logo asset pipeline and `Dockerfile` `public/` copy)

### Enables
- Updated Cloud Run release displaying the new official `LëtzBeWell` logo

## Success Criteria

- [x] `public/images/letzbewell-logo.png` and `src/app/icon.png` replace legacy `.jpg` files
- [x] Header, Footer, Hero lockup, and 404 page render the new PNG logo cleanly with harmonized `LëtzBeWell` styling
- [x] `npm run typecheck`, `npm run lint`, `npm run build`, and full Vitest suite pass with zero errors
