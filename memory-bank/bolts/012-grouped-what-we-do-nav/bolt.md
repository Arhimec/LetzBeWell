---
id: 012-grouped-what-we-do-nav
unit: 001-grouped-what-we-do-nav
intent: 006-grouped-what-we-do-nav
type: simple-construction-bolt
status: complete
stories:
  - 001-group-projects-programs-events-dropdown
created: 2026-12-14T19:40:00.000Z
started: 2026-12-14T19:40:00.000Z
completed: "2026-12-14T19:45:34Z"
current_stage: null
stages_completed:
  - name: plan
    completed: 2026-12-14T19:41:00.000Z
    artifact: implementation-plan.md
  - name: implement
    completed: 2026-12-14T19:43:20.000Z
    artifact: implementation-walkthrough.md
  - name: test
    completed: 2026-12-14T19:45:15.000Z
    artifact: test-walkthrough.md
  - name: test
    completed: 2026-12-14T19:45:15Z
    artifact: test-walkthrough.md
requires_bolts:
  - 011-about-team-submenu-nav
enables_bolts: []
requires_units: []
blocks: false
complexity:
  avg_complexity: 1
  avg_uncertainty: 1
  max_dependencies: 1
  testing_scope: 1
---

# Bolt: 012-grouped-what-we-do-nav

## Overview

Group **Projects** (`/projects`), **Programs** (`/programs`), and **Events** (`/events`) under a single top-level **What We Do ▾** dropdown in the navigation model, streamlining the primary top menu bar to 5 clean items (`Home | About ▾ | What We Do ▾ | Resources | Contact`).

## Objective

Apply the exact same clean nested dropdown & mobile sub-strip pattern established for **About ▾** to **Projects**, **Programs**, and **Events**.

## Stories Included

- [x] **001-group-projects-programs-events-dropdown**: Group Projects, Programs, and Events under "What We Do" dropdown (Must)

## Bolt Type

**Type**: Simple Construction Bolt  
**Definition**: `.specsmd/aidlc/templates/construction/bolt-types/simple-construction-bolt.md`

## Stages

- ✅ **1. plan**: Complete → `implementation-plan.md`
- ✅ **2. implement**: Complete → `implementation-walkthrough.md`
- ✅ **3. test**: Complete → `test-walkthrough.md`

## Dependencies

### Requires
- `011-about-team-submenu-nav` (Hierarchical `SiteNavItem.children` model and accessible dropdown header)

### Enables
- Streamlined 5-item top navigation bar on Cloud Run

## Success Criteria

- [x] Top-level menu bar shows `Home`, `About ▾`, `What We Do ▾`, `Resources`, `Contact` (+ any custom CMS pages)
- [x] **What We Do ▾** dropdown opens cleanly with `Projects`, `Programs`, and `Events` and highlights active across all three routes
- [x] Mobile quick-swipe sub-strip and mobile drawer mirror the grouped **What We Do** menu cleanly
- [x] `npm run typecheck`, `npm run lint`, `npm run build`, and full Vitest suite pass with zero errors
