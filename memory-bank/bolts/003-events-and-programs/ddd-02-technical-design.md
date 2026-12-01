---
unit: 003-events-and-programs
bolt: 003-events-and-programs
stage: design
status: complete
updated: 2026-12-01T20:29:40Z
---

# Technical Design - Events, Capacity & Transactional Email (`003-events-and-programs`)

## Architecture Pattern

**Domain-Modular Clean Architecture (`src/modules/events-programs/`) with Atomic SQLite Transactions & Pluggable SMTP Transport**

Events and Registrations live under `src/modules/events-programs/` alongside the shared `EmailNotificationService` (consumed both here for RSVP confirmations and in Bolt `004-events-and-programs` for Program Inquiries & Contact Messages). All write endpoints use `requireEditor` and `verifyCsrfOrigin` from `001-auth-and-media` (**ADR-001**), while guest RSVP enforces `enforceRateLimit('rsvp')` and atomic `IMMEDIATE` SQLite locking.

---

## Layer Structure

```text
┌───────────────────────────────────────────────────────────────────────────┐
│ Presentation (Next.js App Router API Handlers)                            │
│  - src/app/api/events/route.ts                     (GET list, POST create)│
│  - src/app/api/events/[id]/route.ts                (GET, PATCH, DELETE)   │
│  - src/app/api/events/[id]/rsvp/route.ts           (POST guest RSVP)      │
│  - src/app/api/events/[id]/registrations/route.ts  (GET Editor attendees) │
├───────────────────────────────────────────────────────────────────────────┤
│ Application (Services, Schemas, Email Templates & Prototype Seed)         │
│  - src/modules/events-programs/application/event-service.ts               │
│  - src/modules/events-programs/application/email-service.ts               │
│  - src/modules/events-programs/application/event-schemas.ts (Zod)         │
│  - src/modules/events-programs/application/seed-events.ts                 │
├───────────────────────────────────────────────────────────────────────────┤
│ Domain (Entities, Capacity Helpers, Email Escaping & Contracts)           │
│  - src/modules/events-programs/domain/event-entities.ts                   │
│  - src/modules/events-programs/domain/email-types.ts                      │
│  - src/modules/events-programs/domain/event-repositories.ts               │
├───────────────────────────────────────────────────────────────────────────┤
│ Infrastructure (Drizzle/SQLite Atomic Repo & Nodemailer SMTP Transport)   │
│  - src/db/schema/events-programs.ts (exported via src/db/schema/index.ts) │
│  - src/modules/events-programs/infrastructure/drizzle-event-repo.ts       │
│  - src/modules/events-programs/infrastructure/smtp-mail-transport.ts      │
└───────────────────────────────────────────────────────────────────────────┘
```

---

## API Design

| Endpoint | Method | Auth / Rate Limit | Request | Response |
|----------|--------|-------------------|---------|----------|
| `/api/events` | `GET` | Public | Query `?category=Kids\|Adults\|Workplace\|Community` (optional), `?spotlight=true` (optional) | `200 { items: EventDTO[], spotlight?: EventDTO \| null }` ordered by `startsAt ASC` |
| `/api/events` | `POST` | `requireEditor` + CSRF | `{ title, category, startsAt, endsAt, location, language?, priceLabel?, description?, maxCapacity }` | `201 { event: EventDTO }` / `400` / `401` |
| `/api/events/[id]` | `GET` | Public | Path `id` (UUID) | `200 { event: EventDTO }` / `404` |
| `/api/events/[id]` | `PATCH` | `requireEditor` + CSRF | Partial event fields (`maxCapacity >= seatsReserved`, `endsAt > startsAt`) | `200 { event: EventDTO }` / `400` / `401` / `404` |
| `/api/events/[id]` | `DELETE` | `requireEditor` + CSRF | Path `id` (UUID) | `204 No Content` / `401` / `404` |
| `/api/events/[id]/rsvp` | `POST` | Public + CSRF + `enforceRateLimit('rsvp')` | `{ fullName, email, seatsCount }` (`1..10`) | `201 { registration: EventRegistrationDTO, event: EventDTO }` / `400` / `404` / `409 EVENT_FULL` / `429` |
| `/api/events/[id]/registrations` | `GET` | `requireEditor` | Path `id` (UUID) | `200 { event: EventDTO, registrations: EventRegistrationDTO[] }` / `401` / `404` |

### `EventDTO` Derived Fields
Every event response includes live computed capacity fields:
- `maxCapacity`, `seatsReserved`, `seatsRemaining = Math.max(0, maxCapacity - seatsReserved)`, `isFull = seatsRemaining === 0`.

---

## Data Persistence

Extend `src/db/client.ts` `INIT_SQL` and `src/db/schema/events-programs.ts`:

| Table | Columns | Indexes & Relationships |
|-------|---------|-------------------------|
| `events` | `id TEXT PK`, `title TEXT NOT NULL`, `category TEXT NOT NULL CHECK(category IN ('Kids','Adults','Workplace','Community'))`, `starts_at TEXT NOT NULL`, `ends_at TEXT NOT NULL`, `location TEXT NOT NULL`, `language TEXT NOT NULL DEFAULT 'EN'`, `price_label TEXT NOT NULL DEFAULT 'Free'`, `description TEXT NOT NULL DEFAULT ''`, `max_capacity INTEGER NOT NULL CHECK(max_capacity >= 1)`, `seats_reserved INTEGER NOT NULL DEFAULT 0 CHECK(seats_reserved >= 0 AND seats_reserved <= max_capacity)`, `created_at TEXT NOT NULL`, `updated_at TEXT NOT NULL` | `INDEX idx_events_starts_at ON events(starts_at)`, `INDEX idx_events_category ON events(category)` |
| `event_registrations` | `id TEXT PK`, `event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE`, `full_name TEXT NOT NULL`, `email TEXT NOT NULL`, `seats_count INTEGER NOT NULL CHECK(seats_count >= 1 AND seats_count <= 10)`, `email_status TEXT NOT NULL DEFAULT 'pending' CHECK(email_status IN ('pending','sent','logged','failed'))`, `email_error TEXT`, `created_at TEXT NOT NULL` | `INDEX idx_event_registrations_event ON event_registrations(event_id, created_at)` |

### Atomic Zero-Overbooking Algorithm (`reserveSeatsAtomic`)
Uses `sqlite.transaction(...).immediate()` (acquiring SQLite's write lock immediately at transaction start):
1. Verify event exists (`404 NotFoundError` if missing).
2. Execute conditional atomic update:
   ```sql
   UPDATE events
   SET seats_reserved = seats_reserved + ?, updated_at = ?
   WHERE id = ? AND seats_reserved + ? <= max_capacity
   ```
3. If `changes === 0`, throw `ConflictError('Not enough seats remaining for this event.', 'EVENT_FULL')` (`409`).
4. Insert `event_registrations` row (`email_status = 'pending'`) inside the same transaction and return updated `Event` + `EventRegistration`.
5. After commit, dispatch `EmailNotificationService.sendEventRsvpConfirmation(...)` inside `try/catch`, updating `email_status` to `'sent'`, `'logged'`, or `'failed'` (with error summary) so SMTP failure never rolls back or loses a confirmed booking.

---

## Security Design

| Concern | Approach |
|---------|----------|
| **Editor Protection** | Event `POST`, `PATCH`, `DELETE`, and `GET /registrations` require `requireEditor` + `verifyCsrfOrigin` (**ADR-001**). |
| **RSVP Abuse Protection** | `POST /api/events/[id]/rsvp` enforces `verifyCsrfOrigin` + `enforceRateLimit('rsvp')` (`15 req / 15 min` per IP). |
| **Email Header & HTML Injection** | Strip `\r` and `\n` from subject/recipient/reply-to headers; HTML-escape `& < > " '` on all guest/event text inserted into HTML email templates. |
| **SMTP Secrets** | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `ORG_NOTIFICATION_EMAIL` read solely from environment variables (added to `.env.example`, redacted in `pino` logs). |

---

## NFR Implementation

| Requirement | Design Approach |
|-------------|-----------------|
| **Zero Overbooking (`0%`)** | SQLite `BEGIN IMMEDIATE` + conditional `WHERE seats_reserved + ? <= max_capacity` + DB `CHECK(seats_reserved <= max_capacity)` double-layer defense. |
| **Email Resilience** | 5-second SMTP connection/socket timeout; failed delivery logs structured error via `pino`, updates `email_status = 'failed'`, and returns HTTP `201` with `emailStatus: 'failed'` so the UI still confirms the reserved spot. |
| **Local Dev DX** | When `SMTP_HOST` is unset, `SmtpMailTransport` automatically uses dev console/structured logging returning `{ status: 'logged' }` without crashing. |
| **Performance (< 250ms p95)** | Indexed chronological queries + single-roundtrip atomic transaction; transport injectable in tests for instant zero-network verification. |
| **Idempotent Seed** | `seedInitialEvents()` migrates all 5 prototype Luxembourg events (`Dec 2026 – Feb 2027`) with realistic capacities (`20–50`) when the `events` table is empty. |

---

## Error Handling

| Error Type | HTTP Status | Code | Trigger |
|------------|-------------|------|---------|
| `ValidationError` | `400` | `VALIDATION_ERROR` | `endsAt <= startsAt`, `maxCapacity < seatsReserved`, invalid category/email, `seatsCount` outside `1..10` |
| `UnauthorizedError` | `401` | `UNAUTHORIZED` | Unauthenticated Editor event mutation or attendee list fetch |
| `ForbiddenError` | `403` | `CSRF_FORBIDDEN` | Cross-origin mutation |
| `NotFoundError` | `404` | `NOT_FOUND` | Unknown event ID |
| `ConflictError` | `409` | `EVENT_FULL` | Event is full or requested `seatsCount > seatsRemaining` |
| `RateLimitError` | `429` | `RATE_LIMITED` | IP exceeds RSVP rate limit |

---

## External Dependencies

| Service / Library | Purpose | Integration |
|-------------------|---------|-------------|
| `nodemailer` (+ `@types/nodemailer`) | Industry-standard SMTP client supporting TLS/STARTTLS & timeouts | Wrapped behind `MailTransport` interface in `smtp-mail-transport.ts` |
| `001-auth-and-media` | `requireEditor`, `verifyCsrfOrigin`, `enforceRateLimit`, `normalizeEmail` | Internal TypeScript module import |
