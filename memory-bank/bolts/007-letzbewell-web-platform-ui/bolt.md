---
id: 007-letzbewell-web-platform-ui
unit: 005-letzbewell-web-platform-ui
intent: 001-letzbewell-web-platform
type: simple-construction-bolt
status: complete
stories:
  - 004-events-calendar-and-rsvp-ui
  - 005-program-shop-and-inquiry-ui
  - 006-resources-projects-and-contact-ui
created: 2026-12-01T19:37:00.000Z
started: 2026-12-01T22:43:30.000Z
completed: "2026-12-01T22:03:10Z"
current_stage: null
stages_completed:
  - name: plan
    completed: 2026-12-01T22:45:10.000Z
    artifact: implementation-plan.md
  - name: implement
    completed: 2026-12-01T22:54:32.000Z
    artifact: implementation-walkthrough.md
  - name: test
    completed: 2026-12-01T23:02:46.000Z
    artifact: test-walkthrough.md
requires_bolts:
  - 003-events-and-programs
  - 004-events-and-programs
  - 005-resources-and-showcase
  - 006-letzbewell-web-platform-ui
enables_bolts: []
requires_units:
  - 003-events-and-programs
  - 004-resources-and-showcase
blocks: false
complexity:
  avg_complexity: 2
  avg_uncertainty: 1
  max_dependencies: 3
  testing_scope: 3
---

# Bolt: 007-letzbewell-web-platform-ui

## Overview

Second frontend bolt completing all public engagement & Editor management views: Events calendar with live capacity & guest RSVP, Program Shop inquiry basket, Educational Resources Hub (articles, files, links, pictures), Projects gallery, and Contact page + Editor inboxes.

## Objective

Complete full end-to-end visitor and Editor experiences across Events, Program Shop, Resources, Projects, and Contact, ready for VPS deployment.

## Stories Included

- [ ] **004-events-calendar-and-rsvp-ui**: Events calendar, live capacity display, guest RSVP & Editor event manager (Must)
- [ ] **005-program-shop-and-inquiry-ui**: Program catalog, multi-program inquiry basket & Editor program manager (Must)
- [ ] **006-resources-projects-and-contact-ui**: Resources hub, projects gallery & contact UI (Must)

## Bolt Type

**Type**: Simple Construction Bolt  
**Definition**: `.specsmd/aidlc/templates/construction/bolt-types/simple-construction-bolt.md`

## Stages

- ✅ **1. plan**: Complete → `implementation-plan.md`
- ✅ **2. implement**: Complete → `implementation-walkthrough.md`
- ✅ **3. test**: Complete → `test-walkthrough.md`

## Dependencies

### Requires
- `003-events-and-programs` (Events & RSVP APIs)
- `004-events-and-programs` (Programs, Inquiries & Contact APIs)
- `005-resources-and-showcase` (Resources & Projects APIs)
- `006-letzbewell-web-platform-ui` (Design system & shell)

### Enables
- Production VPS deployment (Operations phase)

## Success Criteria

- [x] Live seat decrements and `Full` state verified in UI; RSVP form resets cleanly
- [x] Multi-program inquiry basket submits cleanly without payment UI
- [x] Real PDF downloads, article reader, picture lightbox, project galleries, and contact inbox verified end-to-end
