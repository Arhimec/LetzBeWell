---
unit: 003-events-and-programs
intent: 001-letzbewell-web-platform
unit_type: backend
default_bolt_type: ddd-construction-bolt
phase: inception
status: complete
created: 2026-12-01T19:32:00.000Z
updated: 2026-12-01T19:32:00.000Z
---

# Unit Brief: Events, Programs & Inquiries (`003-events-and-programs`)

## Purpose

Manage LetzBeWell's interactive community engagements: chronological events with atomic real-time seat capacity tracking and guest RSVPs, the beneficiary-segmented program catalog with inquiry-only shopping requests, public contact submissions, and automated SMTP transactional emails.

## Scope

### In Scope
- Events CRUD (date, time, category, location, price label, description, `max_capacity`) + registrant list for Editors
- Atomic guest event registration guaranteeing zero overbooking (`remaining_seats = max_capacity - reserved_seats`)
- Configurable SMTP email notification service (event confirmation to guest, inquiry confirmation to visitor + staff alert, contact alert to staff) with non-blocking error logging
- Program catalog CRUD segmented by beneficiary group (`Kids`, `Parents & Caregivers`, `Workplaces`, `Community`)
- Multi-program shopping inquiry submission, persistence, and Editor inbox view (inquiry only, no payments)
- Public contact message submission, persistence, and Editor inbox view
- Seed data migrating prototype events and beneficiary programs

### Out of Scope
- Online payments, Stripe/invoicing, or checkout flows (inquiry only)
- Visitor login/accounts (guest submissions only)
- Frontend calendar/shop UIs (owned by Unit `005`)

---

## Assigned Requirements

| FR | Requirement | Priority |
|----|-------------|----------|
| FR-4 | Event Management & Real-Time Capacity Tracking | Must |
| FR-5 | Guest Event Registration & Automated Confirmation Emails | Must |
| FR-6 | Program Catalog & Inquiry-Only Shopping Experience | Must |
| FR-9 | Public Contact Form & Organization Information | Should |

---

## Domain Concepts

### Key Entities
| Entity | Description | Attributes |
|--------|-------------|------------|
| `Event` | Scheduled LetzBeWell workshop or gathering | `id`, `title`, `category`, `starts_at`, `ends_at`, `location`, `language`, `price_label`, `description`, `max_capacity`, `seats_reserved`, `created_at` |
| `EventRegistration` | Guest RSVP record tied to an Event | `id`, `event_id`, `full_name`, `email`, `seats_count`, `email_status`, `created_at` |
| `Program` | Wellbeing offering browsable in Program Shop | `id`, `title`, `beneficiary_group`, `summary`, `details`, `target_audience`, `outcome`, `sort_order`, `created_at` |
| `ProgramInquiry` | Visitor's inquiry covering one or more selected programs | `id`, `requester_name`, `email`, `phone`, `organization`, `group_size`, `message`, `program_ids[]`, `email_status`, `created_at` |
| `ContactMessage` | General public contact submission | `id`, `sender_name`, `email`, `topic`, `message`, `email_status`, `created_at` |

### Key Operations
| Operation | Description | Inputs | Outputs |
|-----------|-------------|--------|---------|
| `manageEvent` | Create/update/delete Event and list registrants | Event fields / `event_id` | `Event` or `EventRegistration[]` |
| `registerForEvent` | Atomically check & increment `seats_reserved`, insert RSVP, send SMTP confirmation | `event_id`, `full_name`, `email`, `seats_count` | `EventRegistration` + updated remaining seats or `409 Full` |
| `manageProgram` | Create/update/delete Program in beneficiary catalog | Program fields / `program_id` | `Program` |
| `submitProgramInquiry` | Persist multi-program inquiry and dispatch visitor + staff SMTP emails | Requester details + `program_ids[]` | `ProgramInquiry` |
| `submitContactMessage` | Persist contact message and dispatch staff SMTP alert | Contact form fields | `ContactMessage` |

---

## Story Summary

| Metric | Count |
|--------|-------|
| Total Stories | 6 |
| Must Have | 5 |
| Should Have | 1 |
| Could Have | 0 |

### Stories

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| `001-event-management-and-capacity` | Event CRUD, category filtering & registrant list | Must | Planned |
| `002-atomic-guest-event-rsvp` | Atomic guest event RSVP with zero-overbooking enforcement | Must | Planned |
| `003-smtp-email-notifications` | Configurable SMTP transactional email service & delivery logging | Must | Planned |
| `004-program-catalog-crud` | Beneficiary-segmented program catalog CRUD & seeding | Must | Planned |
| `005-program-inquiry-submission` | Multi-program shopping inquiry persistence, inbox & emails | Must | Planned |
| `006-contact-message-submission` | Contact message submission, inbox & email alert | Should | Planned |

---

## Dependencies

### Depends On
| Unit | Reason |
|------|--------|
| `001-auth-and-media` | Protects Editor management/inbox endpoints and rate-limits public forms |

### Depended By
| Unit | Reason |
|------|--------|
| `005-letzbewell-web-platform-ui` | Powers Events calendar/RSVP, Program Shop inquiry flow, and Contact form |

### External Dependencies
| System | Purpose | Risk |
|--------|---------|------|
| SMTP Email Service | Send event confirmations, inquiry receipts, and staff alerts | Medium (mitigated by non-blocking DB persistence + status logging) |

---

## Technical Context

### Suggested Technology
Relational database transactions (`SELECT ... FOR UPDATE` or atomic `UPDATE ... WHERE seats_reserved + :qty <= max_capacity`) + standard SMTP client (e.g., Nodemailer) configured via environment variables.

### Integration Points
| Integration | Type | Protocol |
|-------------|------|----------|
| Events, Programs & Contact API | REST API | HTTP / JSON |
| SMTP Mail Server | Outbound Mail | SMTP / TLS |

### Data Storage
| Data | Type | Volume | Retention |
|------|------|--------|-----------|
| Events, RSVPs, Programs, Inquiries, Contacts | SQL | Low-Medium | Persistent |

---

## Constraints

- Atomic seat reservation is mandatory (`0%` overbooking under concurrent requests).
- SMTP failure must never lose a valid registration, inquiry, or contact message.
- Program shopping must NOT include payment collection.

---

## Success Criteria

### Functional
- [ ] Concurrent RSVP test confirms zero overbooking when seats reach capacity
- [ ] Confirmed RSVPs trigger formatted confirmation emails with event details
- [ ] Visitors can submit inquiries for 1+ programs and Editors can review them
- [ ] Contact messages persist and notify LetzBeWell via SMTP

### Non-Functional
- [ ] API p95 < 250ms (email dispatch runs asynchronously or with tight timeout + resilient logging)
- [ ] Public endpoints rate-limited against spam

### Quality
- [ ] Integration tests cover concurrency capacity checks, SMTP mock delivery, and failure resilience
- [ ] All acceptance criteria met

---

## Bolt Suggestions

| Bolt | Type | Stories | Objective |
|------|------|---------|-----------|
| `003-events-and-programs` | DDD | `001-event-management-and-capacity`, `002-atomic-guest-event-rsvp`, `003-smtp-email-notifications` | Events CRUD, atomic capacity tracking, guest RSVP & SMTP email engine |
| `004-events-and-programs` | DDD | `004-program-catalog-crud`, `005-program-inquiry-submission`, `006-contact-message-submission` | Program catalog, inquiry-only shopping & public contact inbox |
