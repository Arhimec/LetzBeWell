---
id: 002-atomic-guest-event-rsvp
unit: 003-events-and-programs
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:35:00.000Z
assigned_bolt: 003-events-and-programs
implemented: true
---

# Story: 002-atomic-guest-event-rsvp

## User Story

**As a** public visitor  
**I want** to register as a guest for an open event and have my seats immediately reserved  
**So that** my spot is guaranteed and events are never overbooked  

## Acceptance Criteria

- [ ] **Given** an event with `seats_remaining >= requested_seats`, **When** a guest POSTs `full_name`, valid `email`, and `seats_count` (`1..10`), **Then** inside a single atomic DB transaction `seats_reserved` increments by `seats_count`, the `EventRegistration` record is inserted, and HTTP `201` returns the confirmation and updated `seats_remaining`
- [ ] **Given** an event with `seats_remaining == 0` or `requested_seats > seats_remaining`, **When** a guest attempts to register, **Then** the transaction aborts, zero seats are modified, and HTTP `409 Conflict` returns a clear capacity message
- [ ] **Given** 10 concurrent RSVP requests competing for the last 3 seats, **When** executed simultaneously, **Then** total `seats_reserved` never exceeds `max_capacity` (`0%` overbooking)
- [ ] **Given** a successful RSVP, **When** committed, **Then** the transactional confirmation email workflow (`003-smtp-email-notifications`) is triggered with event title, date, time, location, and seats reserved

## Technical Notes

- Use conditional atomic SQL update (`UPDATE events SET seats_reserved = seats_reserved + $qty WHERE id = $id AND seats_reserved + $qty <= max_capacity`) or row-level lock (`FOR UPDATE`) inside the transaction.
- Protected by public rate-limiting middleware from `001-auth-and-media`.

## Dependencies

### Requires
- `001-event-management-and-capacity`
- `003-smtp-email-notifications`

### Enables
- `004-events-calendar-and-rsvp-ui` (UI)

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Guest registers for a non-existent event | Returns HTTP `404` |
| `seats_count` is `0`, negative, or non-integer | Rejected with HTTP `400` |
| SMTP server temporarily unreachable | Registration still returns `201` with `email_status: "failed"` logged server-side |

## Out of Scope

- Automated waitlists or paid event ticketing
