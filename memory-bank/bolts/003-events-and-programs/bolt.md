---
id: 003-events-and-programs
unit: 003-events-and-programs
intent: 001-letzbewell-web-platform
type: ddd-construction-bolt
status: complete
stories:
  - 001-event-management-and-capacity
  - 002-atomic-guest-event-rsvp
  - 003-smtp-email-notifications
created: 2026-12-01T19:37:00.000Z
started: 2026-12-01T20:28:45.000Z
completed: "2026-12-01T20:42:43Z"
current_stage: null
stages_completed:
  - name: model
    completed: 2026-12-01T20:29:40.000Z
    artifact: ddd-01-domain-model.md
  - name: design
    completed: 2026-12-01T20:31:30.000Z
    artifact: ddd-02-technical-design.md
  - name: adr
    completed: 2026-12-01T20:36:00.000Z
    artifact: adr-004-atomic-capacity-and-resilient-smtp.md
  - name: implement
    completed: 2026-12-01T20:40:05.000Z
    artifact: src/modules/events-programs/
  - name: test
    completed: 2026-12-01T20:42:20.000Z
    artifact: ddd-03-test-report.md
requires_bolts:
  - 001-auth-and-media
enables_bolts:
  - 004-events-and-programs
  - 007-letzbewell-web-platform-ui
requires_units:
  - 001-auth-and-media
blocks: false
complexity:
  avg_complexity: 3
  avg_uncertainty: 1
  max_dependencies: 2
  testing_scope: 2
---

# Bolt: 003-events-and-programs

## Overview

First bolt for `003-events-and-programs` covering Events CRUD, atomic real-time seat capacity tracking, guest RSVP registration, and the shared SMTP transactional email notification service.

## Objective

Guarantee zero-overbooking event registrations with live seat tracking and resilient SMTP confirmation emails.

## Stories Included

- [ ] **001-event-management-and-capacity**: Event CRUD, category filtering & registrant list (Must)
- [ ] **002-atomic-guest-event-rsvp**: Atomic guest event RSVP with zero-overbooking enforcement (Must)
- [ ] **003-smtp-email-notifications**: Configurable SMTP transactional email service & delivery logging (Must)

## Bolt Type

**Type**: DDD Construction Bolt  
**Definition**: `.specsmd/aidlc/templates/construction/bolt-types/ddd-construction-bolt.md`

## Stages

- ✅ **1. model**: Complete → `ddd-01-domain-model.md`
- ✅ **2. design**: Complete → `ddd-02-technical-design.md`
- ✅ **3. adr**: Complete → `adr-004-atomic-capacity-and-resilient-smtp.md`
- ✅ **4. implement**: Complete → Events & Email source code
- ✅ **5. test**: Complete → `ddd-03-test-report.md`

## Dependencies

### Requires
- `001-auth-and-media` (Editor auth guard & public rate limiting)

### Enables
- `004-events-and-programs` (reuses SMTP email service)
- `007-letzbewell-web-platform-ui`

## Success Criteria

- [ ] Concurrency test confirms 0% overbooking under parallel RSVP calls
- [ ] SMTP confirmation emails render cleanly and log failures without failing the RSVP
- [ ] All 3 stories implemented, tested, and reviewed
