---
id: 005-resources-and-showcase
unit: 004-resources-and-showcase
intent: 001-letzbewell-web-platform
type: ddd-construction-bolt
status: complete
stories:
  - 001-resource-articles-and-links
  - 002-resource-files-and-pictures
  - 003-projects-showcase-crud
  - 004-project-photo-gallery
created: 2026-12-01T19:37:00.000Z
started: 2026-12-01T21:05:45.000Z
completed: "2026-12-01T21:22:46Z"
current_stage: null
stages_completed:
  - name: model
    completed: 2026-12-01T21:06:55.000Z
    artifact: ddd-01-domain-model.md
  - name: design
    completed: 2026-12-01T22:09:13.000Z
    artifact: ddd-02-technical-design.md
  - name: implement
    completed: 2026-12-01T22:17:59.000Z
    artifact: src/modules/resources-showcase/
  - name: test
    completed: 2026-12-01T22:22:27.000Z
    artifact: ddd-03-test-report.md
  - name: test
    completed: 2026-12-01T22:22:27Z
    artifact: ddd-03-test-report.md
requires_bolts:
  - 001-auth-and-media
enables_bolts:
  - 007-letzbewell-web-platform-ui
requires_units:
  - 001-auth-and-media
blocks: false
complexity:
  avg_complexity: 2
  avg_uncertainty: 1
  max_dependencies: 2
  testing_scope: 2
---

# Bolt: 005-resources-and-showcase

## Overview

Backend bolt for `004-resources-and-showcase` covering the 4-format Educational Resources Hub (Articles, Files, Links, Pictures) and the Projects Showcase with multi-photo galleries.

## Objective

Deliver persistent, sanitized educational resources with real downloadable files and pictures, alongside filterable nonprofit projects and galleries.

## Stories Included

- [ ] **001-resource-articles-and-links**: Educational articles & curated external links CRUD and filtering (Must)
- [ ] **002-resource-files-and-pictures**: Downloadable resource files & educational pictures CRUD (Must)
- [ ] **003-projects-showcase-crud**: Projects showcase CRUD, status filters & Home featured feed (Should)
- [ ] **004-project-photo-gallery**: Multi-photo project gallery management & cover selection (Should)

## Bolt Type

**Type**: DDD Construction Bolt  
**Definition**: `.specsmd/aidlc/templates/construction/bolt-types/ddd-construction-bolt.md`

## Stages

- ✅ **1. model**: Complete → `ddd-01-domain-model.md`
- ✅ **2. design**: Complete → `ddd-02-technical-design.md`
- ⏭️ **3. adr**: Skipped (user approved direct transition to Implement)
- ✅ **4. implement**: Complete → Resources & Projects source code
- ✅ **5. test**: Complete → `ddd-03-test-report.md`

## Dependencies

### Requires
- `001-auth-and-media` (Editor auth guard & VPS media upload/serving)

### Enables
- `007-letzbewell-web-platform-ui`

## Success Criteria

- [x] All 4 resource formats and Projects Showcase CRUD pass integration tests
- [x] Unsafe link schemes and article XSS payloads rejected/sanitized
- [x] Media kind validation and orphan cleanup verified
