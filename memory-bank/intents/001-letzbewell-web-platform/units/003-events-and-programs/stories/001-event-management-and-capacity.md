---
id: 001-event-management-and-capacity
unit: 003-events-and-programs
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:35:00.000Z
assigned_bolt: 003-events-and-programs
implemented: true
---

# Story: 001-event-management-and-capacity

## User Story

**As an** Editor  
**I want** to create, edit, and delete nonprofit events with maximum seat capacity and view who registered  
**So that** visitors always see accurate upcoming event schedules and real-time seat availability  

## Acceptance Criteria

- [ ] **Given** an authenticated Editor creates an event with title, category (`Kids`, `Adults`, `Workplace`, `Community`), `starts_at`, `ends_at`, location, price label, description, and `max_capacity` (integer ≥ 1), **When** saved, **Then** the event is immediately visible in `GET /api/events` ordered chronologically with `seats_remaining = max_capacity`
- [ ] **Given** a public visitor queries `GET /api/events?category=Kids`, **When** processed, **Then** only matching events are returned with accurate `max_capacity`, `seats_reserved`, `seats_remaining`, and `is_full` boolean
- [ ] **Given** an Editor updates an event's `max_capacity` below current `seats_reserved`, **When** saved, **Then** the API rejects it with HTTP `400` to prevent inconsistent capacity state
- [ ] **Given** an authenticated Editor requests `GET /api/events/:id/registrations`, **When** authorized, **Then** the list of guest registrations (name, email, seats, timestamp, email delivery status) is returned; unauthenticated requests receive `401`
- [ ] **Given** a fresh database, **When** seeded, **Then** the 5 prototype Luxembourg events are populated idempotently with realistic capacities

## Technical Notes

- Support querying the single next upcoming event for the Home page spotlight card.
- Deleting an event cascades cleanly to its registrations after Editor confirmation.

## Dependencies

### Requires
- `001-auth-and-media` (`002-auth-guard-and-rate-limiting`)

### Enables
- `002-atomic-guest-event-rsvp`
- `004-events-calendar-and-rsvp-ui` (UI)

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| `ends_at` earlier than `starts_at` | Rejected with HTTP `400` validation error |
| `max_capacity <= 0` | Rejected with HTTP `400` validation error |

## Out of Scope

- Recurring event series auto-generation
