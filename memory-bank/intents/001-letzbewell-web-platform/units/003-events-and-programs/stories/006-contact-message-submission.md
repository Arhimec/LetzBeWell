---
id: 006-contact-message-submission
unit: 003-events-and-programs
intent: 001-letzbewell-web-platform
status: complete
priority: should
created: 2026-12-01T19:35:00.000Z
assigned_bolt: 004-events-and-programs
implemented: true
---

# Story: 006-contact-message-submission

## User Story

**As a** public visitor  
**I want** to send a general contact message to LetzBeWell and know it was reliably delivered  
**So that** I can ask questions or propose collaborations without needing a separate email client  

## Acceptance Criteria

- [ ] **Given** a visitor submits `POST /api/contact` with `sender_name`, valid `email`, `topic`, and `message`, **When** validated, **Then** the message is persisted in `ContactMessage`, an SMTP alert is dispatched to LetzBeWell, and HTTP `201` is returned
- [ ] **Given** missing required fields or invalid email format, **When** submitted, **Then** HTTP `400` returns field validation errors
- [ ] **Given** an authenticated Editor calls `GET /api/contact`, **When** authorized, **Then** submitted contact messages are listed newest-first; unauthenticated requests return `401`

## Technical Notes

- Protected by rate limiting from `001-auth-and-media`.

## Dependencies

### Requires
- `003-smtp-email-notifications`

### Enables
- Contact form & Editor inbox in `006-resources-projects-and-contact-ui`

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Extremely long message body (> 5,000 chars) | Rejected with HTTP `400` length limit |

## Out of Scope

- Two-way email threading/helpdesk ticketing inside the app
