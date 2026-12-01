---
bolt: 003-events-and-programs
created: 2026-12-01T20:35:05Z
status: accepted
superseded_by: null
---

# ADR-004: Atomic SQLite `BEGIN IMMEDIATE` Seat Reservations and Post-Commit Non-Blocking SMTP Dispatch

## Context

LetzBeWell's Events registration system must enforce strict real-time seat capacity (`0%` overbooking under concurrent guest RSVPs) and send automated confirmation emails via the organization's configurable SMTP server, all while running on a single modest Linux VPS (≤ 2 vCPU / 2 GB RAM) without adding Redis or dedicated background-worker containers. The same transactional email pattern is also shared by Program Inquiries and Contact Messages in Bolt `004-events-and-programs`.

## Decision

Enforce event seat capacity using a single SQLite `BEGIN IMMEDIATE` transaction that executes a conditional atomic `UPDATE events SET seats_reserved = seats_reserved + ? WHERE id = ? AND seats_reserved + ? <= max_capacity` backed by a DB `CHECK(seats_reserved <= max_capacity)` constraint, and dispatch SMTP emails via Nodemailer **post-commit** with a 5-second timeout and persisted `email_status` (`pending | sent | logged | failed`) so transient SMTP failures never roll back or lose a confirmed booking or inquiry.

## Rationale

In SQLite WAL mode with `better-sqlite3`, `.transaction(...).immediate()` serializes concurrent writers cleanly at the database engine level without network roundtrips or distributed locks. Keeping SMTP I/O strictly outside the database transaction prevents slow external mail servers from holding write locks and ensures guest registrations and inquiries are never lost due to transient mail outages.

### Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|--------------|
| Read-then-write check in application code | Simple to read | Race condition allows concurrent RSVPs to overbook seats | Violates NFR-4 (`0%` overbooking guarantee) |
| External message queue (Redis + BullMQ worker) | Built-in retries & dead-letter queues | Extra Redis container + worker process RAM overhead on small VPS | Unnecessary operational footprint for nonprofit event/inquiry volumes; persisted `email_status` provides clear visibility |
| Rolling back RSVP if SMTP fails | Only confirms bookings when email succeeds | Transient SMTP hiccup blocks visitors from registering for an event | Poor user experience and violates NFR-4 email delivery resilience requirement |

## Consequences

### Positive
- Mathematical `0%` overbooking guarantee verified under concurrent requests, with zero extra containers.
- Fast write lock duration (< 1 ms per RSVP) because network SMTP calls occur strictly after transaction commit.
- Editors can inspect `email_status` on every registration, inquiry, and contact record—and local dev works smoothly without SMTP credentials (`email_status: 'logged'`).

### Negative
- Failed SMTP deliveries are recorded (`email_status: 'failed'`) for Editor visibility/manual follow-up rather than automatically retried by a background daemon.
- Horizontal multi-node scaling would later require moving from SQLite to PostgreSQL `SELECT ... FOR UPDATE` / conditional update (same SQL pattern applies cleanly).

### Risks
- **Slow SMTP server delaying HTTP response**: Mitigated via tight 5-second Nodemailer connection/greeting/socket timeouts.
- **Email header or HTML injection from guest input**: Mitigated by stripping `\r`/`\n` in all headers and HTML-escaping all interpolated fields in email templates.

## Related

- **Stories**: `001-event-management-and-capacity`, `002-atomic-guest-event-rsvp`, `003-smtp-email-notifications`, `005-program-inquiry-submission`, `006-contact-message-submission`
- **Standards**: [data-stack.md](file:///Users/vladimirvechiu/Antigravity/LetzBeWell/memory-bank/standards/data-stack.md), [tech-stack.md](file:///Users/vladimirvechiu/Antigravity/LetzBeWell/memory-bank/standards/tech-stack.md)
- **Previous ADRs**: ADR-001
