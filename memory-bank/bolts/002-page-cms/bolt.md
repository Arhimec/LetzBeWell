---
id: 002-page-cms
unit: 002-page-cms
intent: 001-letzbewell-web-platform
type: ddd-construction-bolt
status: complete
stories:
  - 001-page-crud-and-routing
  - 002-section-block-crud
  - 003-section-reordering
  - 004-cms-content-sanitization
created: 2026-12-01T19:37:00.000Z
started: 2026-12-01T20:11:40.000Z
completed: "2026-12-01T20:28:05Z"
current_stage: null
stages_completed:
  - name: model
    completed: 2026-12-01T20:13:20.000Z
    artifact: ddd-01-domain-model.md
  - name: design
    completed: 2026-12-01T20:17:10.000Z
    artifact: ddd-02-technical-design.md
  - name: adr
    completed: 2026-12-01T20:20:15.000Z
    artifact: adr-003-structured-blocks-and-html-sanitization.md
  - name: implement
    completed: 2026-12-01T20:25:15.000Z
    artifact: src/modules/page-cms/
  - name: test
    completed: 2026-12-01T20:27:40.000Z
    artifact: ddd-03-test-report.md
  - name: test
    completed: 2026-12-01T20:27:40Z
    artifact: ddd-03-test-report.md
requires_bolts:
  - 001-auth-and-media
enables_bolts:
  - 006-letzbewell-web-platform-ui
requires_units:
  - 001-auth-and-media
blocks: false
complexity:
  avg_complexity: 2
  avg_uncertainty: 1
  max_dependencies: 2
  testing_scope: 2
---

# Bolt: 002-page-cms

## Overview

Backend CMS bolt enabling authenticated Editors to create, edit, reorder, and delete full pages and modular page sections with immediate live publishing and strict XSS sanitization.

## Objective

Deliver the complete Page & Section CMS domain model, REST APIs, seed migration of prototype pages, atomic reordering, and HTML sanitization.

## Stories Included

- [ ] **001-page-crud-and-routing**: Full-page CRUD, slug registry, nav ordering & seed pages (Must)
- [ ] **002-section-block-crud**: Modular section block add, edit & delete with live publish (Must)
- [ ] **003-section-reordering**: Atomic section reordering within a page (Must)
- [ ] **004-cms-content-sanitization**: Strict server-side HTML sanitization & block schema validation (Must)

## Bolt Type

**Type**: DDD Construction Bolt  
**Definition**: `.specsmd/aidlc/templates/construction/bolt-types/ddd-construction-bolt.md`

## Stages

- ✅ **1. model**: Complete → `ddd-01-domain-model.md`
- ✅ **2. design**: Complete → `ddd-02-technical-design.md`
- ✅ **3. adr**: Complete → `adr-003-structured-blocks-and-html-sanitization.md`
- ✅ **4. implement**: Complete → Page CMS source code
- ✅ **5. test**: Complete → `ddd-03-test-report.md`

## Dependencies

### Requires
- `001-auth-and-media` (Editor auth guard & media asset references)

### Enables
- `006-letzbewell-web-platform-ui`

## Success Criteria

- [ ] All 4 stories implemented and acceptance criteria verified
- [ ] XSS test vectors stripped on save; slug conflicts and root Home delete guards tested
- [ ] Tests passing and code reviewed
