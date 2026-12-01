---
id: 004-events-calendar-and-rsvp-ui
unit: 005-letzbewell-web-platform-ui
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:36:00.000Z
assigned_bolt: 007-letzbewell-web-platform-ui
implemented: true
---

# Story: 004-events-calendar-and-rsvp-ui

## User Story

**As a** public visitor or Editor  
**I want** to browse events with live remaining seat counts, register as a guest with instant email confirmation feedback, and allow Editors to manage events and view attendees  
**So that** event sign-ups are accurate, reliable, and effortless  

## Acceptance Criteria

- [ ] **Given** a visitor opens `/events`, **When** filtering by `All`, `Kids`, `Adults`, `Workplace`, or `Community`, **Then** matching events display chronologically with date pill, time, location, price label, and live remaining seat count (`X of Y spots left`)
- [ ] **Given** an event has `0` remaining seats, **When** rendered, **Then** it shows a prominent `Full` badge and disables the `Register / RSVP` button
- [ ] **Given** a visitor opens the RSVP dialog, enters name, email, and seat count (capped at remaining seats), and submits, **When** `POST /api/events/:id/rsvp` succeeds, **Then** the remaining seat count decrements immediately, a clear confirmation message appears, and reopening RSVP for another event starts with a cleanly reset form
- [ ] **Given** another visitor took the last seat moments earlier (`409 Conflict`), **When** submitting RSVP, **Then** a clear message explains the event no longer has enough spots and refreshes live counts
- [ ] **Given** an authenticated Editor is on `/events`, **When** logged in, **Then** they can Add Event, Edit Event (including max capacity), Delete Event (with confirmation), and open a `View Registrants` drawer showing attendee names, emails, seats, and email delivery status

## Technical Notes

- Also wire the Home page "Next Community Event" spotlight card to fetch the real next upcoming open event from `GET /api/events`.

## Dependencies

### Requires
- `001-design-system-and-adaptive-shell`
- `003-events-and-programs` (`001-event-management-and-capacity`, `002-atomic-guest-event-rsvp`)

### Enables
- End-to-end event discovery & registration

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| No upcoming events in selected category | Friendly empty state with option to view all events |
| SMTP confirmation email had transient failure (`email_status: "failed"`) | Confirmation UI still confirms the spot is reserved and advises screenshotting/saving details |

## Out of Scope

- Paid event ticketing or calendar `.ics` subscriptions (can be added later)
