---
id: 004-events-and-programs
unit: 003-events-and-programs
intent: 001-letzbewell-web-platform
type: ddd-construction-bolt
status: complete
stories:
  - 004-program-catalog-crud
  - 005-program-inquiry-submission
  - 006-contact-message-submission
created: 2026-12-01T19:37:00.000Z
started: 2026-12-01T20:43:40.000Z
completed: "2026-12-01T21:01:28Z"
current_stage: null
stages_completed:
  - name: model
    completed: 2026-12-01T20:44:35.000Z
    artifact: ddd-01-domain-model.md
  - name: design
    completed: 2026-12-01T20:45:40.000Z
    artifact: ddd-02-technical-design.md
  - name: adr
    completed: 2026-12-01T20:49:20.000Z
    artifact: adr-005-immutable-program-snapshots.md
  - name: implement
    completed: 2026-12-01T20:52:30.000Z
    artifact: src/modules/events-programs/
  - name: test
    completed: 2026-12-01T21:00:50.000Z
    artifact: ddd-03-test-report.md
  - name: test
    completed: 2026-12-01T21:00:50Z
    artifact: ddd-03-test-report.md
requires_bolts:
  - 001-auth-and-media
  - 003-events-and-programs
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

# Bolt: 004-events-and-programs

## Overview

Second bolt for `003-events-and-programs` implementing the beneficiary-segmented Program Catalog, multi-program inquiry-only shopping submissions, and the public Contact form & Editor inbox.

## Objective

Enable visitors to browse programs, submit multi-program inquiries without payments, and send contact messages backed by persistence and SMTP notifications.

## Stories Included

- [ ] **004-program-catalog-crud**: Beneficiary-segmented program catalog CRUD & seeding (Must)
- [ ] **005-program-inquiry-submission**: Multi-program shopping inquiry persistence, inbox & emails (Must)
- [ ] **006-contact-message-submission**: Contact message submission, inbox & email alert (Should)

## Bolt Type

**Type**: DDD Construction Bolt  
**Definition**: `.specsmd/aidlc/templates/construction/bolt-types/ddd-construction-bolt.md`

## Stages

- ✅ **1. model**: Complete → `ddd-01-domain-model.md`
- ✅ **2. design**: Complete → `ddd-02-technical-design.md`
- ✅ **3. adr**: Complete → `adr-005-immutable-program-snapshots.md`
- ✅ **4. implement**: Complete → Programs & Contact source code
- ✅ **5. test**: Complete → `ddd-03-test-report.md`

## Dependencies

### Requires
- `001-auth-and-media` (Editor auth guard & rate limiting)
- `003-events-and-programs` (SMTP email notification service)

### Enables
- `007-letzbewell-web-platform-ui`

## Success Criteria

- [ ] All 12 seeded beneficiary programs queryable and Editor-editable
- [ ] Multi-program inquiry snapshots program titles, persists, and sends visitor + staff emails
- [ ] Contact messages persist, notify staff via SMTP, and display in Editor inbox
