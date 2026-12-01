---
id: 004-program-catalog-crud
unit: 003-events-and-programs
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:35:00.000Z
assigned_bolt: 004-events-and-programs
implemented: true
---

# Story: 004-program-catalog-crud

## User Story

**As an** Editor  
**I want** to create, edit, and delete wellbeing programs organized by beneficiary group (Kids, Parents & Caregivers, Workplaces, Community)  
**So that** visitors can browse and compare accurate LetzBeWell offerings  

## Acceptance Criteria

- [ ] **Given** public visitors call `GET /api/programs` (optionally filtered by `beneficiary_group`), **When** queried, **Then** programs are returned ordered by `sort_order` with title, beneficiary group, summary, details, target audience, and outcome
- [ ] **Given** an authenticated Editor creates, updates, or deletes a program, **When** saved, **Then** changes persist immediately to the database and appear live in the public catalog
- [ ] **Given** an invalid `beneficiary_group` value outside `['kids', 'adults', 'workplaces', 'community']`, **When** submitted, **Then** the API returns HTTP `400`
- [ ] **Given** a fresh database, **When** seeded, **Then** all 12 prototype beneficiary programs (3 per group: Kids, Adults & Caregivers, Workplaces, Community) are populated idempotently

## Technical Notes

- Keeps pricing/format descriptive only (no SKU/currency/checkout cart logic) since program shopping is inquiry-only.

## Dependencies

### Requires
- `001-auth-and-media` (`002-auth-guard-and-rate-limiting`)

### Enables
- `005-program-inquiry-submission`
- `005-program-shop-and-inquiry-ui` (UI)

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Deleting a program referenced by a historical inquiry | Historical inquiry preserves the snapshotted program title(s) so past inquiries remain readable |

## Out of Scope

- Online pricing tables, coupons, or payment gateways
