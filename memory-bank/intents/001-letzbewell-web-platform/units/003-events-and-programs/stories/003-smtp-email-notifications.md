---
id: 003-smtp-email-notifications
unit: 003-events-and-programs
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:35:00.000Z
assigned_bolt: 003-events-and-programs
implemented: true
---

# Story: 003-smtp-email-notifications

## User Story

**As a** public visitor or nonprofit staff member  
**I want** automated, clear transactional emails sent via our configured SMTP server when events are booked, programs are inquired about, or contact messages are submitted  
**So that** everyone receives timely confirmation without manual follow-up  

## Acceptance Criteria

- [ ] **Given** SMTP environment variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `ORG_NOTIFICATION_EMAIL`), **When** an event RSVP succeeds, **Then** a clean HTML + plain-text confirmation email is sent to the guest containing event title, date/time, location, and reserved seats
- [ ] **Given** a program inquiry is submitted, **When** persisted, **Then** a confirmation receipt email is sent to the visitor AND a notification email listing selected programs and requester details is sent to `ORG_NOTIFICATION_EMAIL`
- [ ] **Given** a contact message is submitted, **When** persisted, **Then** a notification email is sent to `ORG_NOTIFICATION_EMAIL` with `Reply-To` set to the sender's email
- [ ] **Given** SMTP fails or times out (e.g., invalid host or network blip), **When** sending an email, **Then** the error is caught and logged, the record's `email_status` is updated to `failed`, and the originating HTTP submission does NOT fail with `500`
- [ ] **Given** local development mode without SMTP credentials configured, **When** triggered, **Then** the email service logs the rendered email cleanly to console/stdout without crashing

## Technical Notes

- Escape all user-provided strings in HTML email templates to prevent email HTML injection.
- Use a short SMTP connection timeout (e.g., 5 seconds) or non-blocking dispatch so API p95 stays < 250ms.

## Dependencies

### Requires
- None within unit

### Enables
- `002-atomic-guest-event-rsvp`
- `005-program-inquiry-submission`
- `006-contact-message-submission`

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Header injection (`\r\n`) in sender name or email | Stripped/rejected before constructing mail headers |
| Missing `ORG_NOTIFICATION_EMAIL` env var | Falls back safely to `SMTP_FROM` with startup warning |

## Out of Scope

- Bulk marketing newsletters or unsubscribe campaigns
