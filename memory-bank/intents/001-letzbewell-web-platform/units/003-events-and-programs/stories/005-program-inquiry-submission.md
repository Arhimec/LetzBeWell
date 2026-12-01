---
id: 005-program-inquiry-submission
unit: 003-events-and-programs
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:35:00.000Z
assigned_bolt: 004-events-and-programs
implemented: true
---

# Story: 005-program-inquiry-submission

## User Story

**As a** parent, school/community organizer, or company representative  
**I want** to select one or more LetzBeWell programs and submit a single inquiry request  
**So that** the organization can follow up with tailored scheduling and details without requiring online payment  

## Acceptance Criteria

- [ ] **Given** a visitor submits `POST /api/program-inquiries` with `requester_name`, valid `email`, optional `phone`, optional `organization`, optional `group_size`, `message`, and 1+ valid `program_ids`, **When** saved, **Then** the inquiry and snapshotted program titles are stored in the database and HTTP `201` is returned
- [ ] **Given** an inquiry with 0 selected programs or invalid email, **When** submitted, **Then** the API rejects it with HTTP `400`
- [ ] **Given** a saved inquiry, **When** created, **Then** automated confirmation email goes to the visitor AND staff notification email goes to LetzBeWell via `003-smtp-email-notifications`
- [ ] **Given** an authenticated Editor calls `GET /api/program-inquiries`, **When** authorized, **Then** submitted inquiries are returned newest-first; unauthenticated requests return `401`

## Technical Notes

- Protected by rate limiting from `001-auth-and-media`.
- Snapshot selected program titles alongside IDs so deleting a program later never breaks inquiry records.

## Dependencies

### Requires
- `003-smtp-email-notifications`
- `004-program-catalog-crud`

### Enables
- `005-program-shop-and-inquiry-ui` (UI)

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Visitor submits a program ID that was just deleted | Returns HTTP `400` prompting refresh, or validates existing IDs cleanly |

## Out of Scope

- Online checkout, Stripe, or invoice generation
