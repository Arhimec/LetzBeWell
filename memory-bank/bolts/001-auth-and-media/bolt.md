---
id: 001-auth-and-media
unit: 001-auth-and-media
intent: 001-letzbewell-web-platform
type: ddd-construction-bolt
status: complete
stories:
  - 001-editor-login-and-session
  - 002-auth-guard-and-rate-limiting
  - 003-media-upload-and-storage
created: 2026-12-01T19:37:00.000Z
started: 2026-12-01T19:41:00.000Z
completed: "2026-12-01T20:10:56Z"
current_stage: null
stages_completed:
  - name: model
    completed: 2026-12-01T19:54:22.000Z
    artifact: ddd-01-domain-model.md
  - name: design
    completed: 2026-12-01T19:56:43.000Z
    artifact: ddd-02-technical-design.md
  - name: adr
    completed: 2026-12-01T19:59:10.000Z
    artifact: adr-001-session-cookie-auth.md, adr-002-local-vps-media-storage.md
  - name: implement
    completed: 2026-12-01T20:04:30.000Z
    artifact: src/modules/auth-media/
  - name: test
    completed: 2026-12-01T20:10:33.000Z
    artifact: ddd-03-test-report.md
  - name: test
    completed: 2026-12-01T20:10:33Z
    artifact: ddd-03-test-report.md
requires_bolts: []
enables_bolts:
  - 002-page-cms
  - 003-events-and-programs
  - 004-events-and-programs
  - 005-resources-and-showcase
  - 006-letzbewell-web-platform-ui
requires_units: []
blocks: false
complexity:
  avg_complexity: 2
  avg_uncertainty: 1
  max_dependencies: 1
  testing_scope: 2
---

# Bolt: 001-auth-and-media

## Overview

Foundational backend bolt implementing single-role Editor authentication, reusable auth/CSRF/rate-limiting guards, and validated VPS media upload & serving.

## Objective

Establish secure Editor sessions and persistent local-disk image/document storage so all domain units can protect write endpoints and store uploaded assets safely.

## Stories Included

- [ ] **001-editor-login-and-session**: Editor login, logout, session persistence & initial bootstrap (Must)
- [ ] **002-auth-guard-and-rate-limiting**: Protected endpoint auth guard, CSRF checks & IP rate limiting (Must)
- [ ] **003-media-upload-and-storage**: Validated image & document upload, VPS storage, serving & deletion (Must)

## Bolt Type

**Type**: DDD Construction Bolt  
**Definition**: `.specsmd/aidlc/templates/construction/bolt-types/ddd-construction-bolt.md`

## Stages

- ✅ **1. model**: Complete → `ddd-01-domain-model.md`
- ✅ **2. design**: Complete → `ddd-02-technical-design.md`
- ✅ **3. adr**: Complete → `adr-001-session-cookie-auth.md`, `adr-002-local-vps-media-storage.md`
- ✅ **4. implement**: Complete → Auth & Media source code
- ✅ **5. test**: Complete → `ddd-03-test-report.md`

## Dependencies

### Requires
- None (first bolt)

### Enables
- `002-page-cms`
- `003-events-and-programs`
- `004-events-and-programs`
- `005-resources-and-showcase`
- `006-letzbewell-web-platform-ui`

## Success Criteria

- [ ] All 3 stories implemented with acceptance criteria verified
- [ ] Password hashing, HttpOnly cookie sessions, rate limiting, and magic-byte upload checks tested
- [ ] Tests passing and code reviewed
