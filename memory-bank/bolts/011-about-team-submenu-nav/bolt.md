---
id: 011-about-team-submenu-nav
unit: 001-about-team-submenu-nav
intent: 005-about-team-submenu-nav
type: simple-construction-bolt
status: complete
stories:
  - 001-nested-about-team-navigation
created: 2026-12-14T18:49:00.000Z
started: 2026-12-14T18:49:00.000Z
completed: "2026-12-14T19:30:20Z"
current_stage: null
stages_completed:
  - name: plan
    completed: 2026-12-14T19:26:00.000Z
    artifact: implementation-plan.md
  - name: implement
    completed: 2026-12-14T19:27:40.000Z
    artifact: implementation-walkthrough.md
  - name: test
    completed: 2026-12-14T19:30:05.000Z
    artifact: test-walkthrough.md
requires_bolts:
  - 006-letzbewell-web-platform-ui
  - 010-updated-official-logo
enables_bolts: []
requires_units: []
blocks: false
complexity:
  avg_complexity: 1
  avg_uncertainty: 1
  max_dependencies: 1
  testing_scope: 2
---

# Bolt: 011-about-team-submenu-nav

## Overview

Move **Team** (`/team`) under **About** (`/about`) in the site navigation model and redesign the top menu bar (`SiteHeader`) with an accessible dropdown submenu on desktop and grouped sub-links on mobile, preserving both CMS pages and live edits intact.

## Objective

Streamline top-level navigation to 7 crisp items (`Home`, `About ▾`, `Projects`, `Resources`, `Programs`, `Events`, `Contact`) with accessible keyboard/mouse/touch submenu support.

## Stories Included

- [x] **001-nested-about-team-navigation**: Nest Team under About dropdown and redesign responsive top menu bar (Must)

## Bolt Type

**Type**: Simple Construction Bolt  
**Definition**: `.specsmd/aidlc/templates/construction/bolt-types/simple-construction-bolt.md`

## Stages

- ✅ **1. plan**: Complete → `implementation-plan.md`
- ✅ **2. implement**: Complete → `implementation-walkthrough.md`
- ✅ **3. test**: Complete → `test-walkthrough.md`

## Dependencies

### Requires
- `006-letzbewell-web-platform-ui` (Responsive shell & navigation builder)
- `010-updated-official-logo` (Latest header brand lockup)

### Enables
- Streamlined top menu bar on live Cloud Run deployment

## Success Criteria

- [x] `Team` no longer appears as a separate top-level item and nests cleanly under `About` (`About Us` + `Our Team`)
- [x] Desktop **About ▾** dropdown opens cleanly without overflow clipping and supports click, hover, Escape, and outside-click closing
- [x] Active state highlights `About` on both `/about` and `/team` across desktop and mobile
- [x] `npm run typecheck`, `npm run lint`, `npm run build`, and full Vitest suite pass with zero errors
