---
unit: 003-events-and-programs
bolt: 003-events-and-programs
stage: model
status: complete
updated: 2026-12-01T20:28:45Z
---

# Static Model - Events, Capacity & Transactional Email (`003-events-and-programs`)

## Bounded Context

**Community Events, Real-Time Seat Capacity & Transactional Email Context**: Owns scheduled LetzBeWell events (`Event`), strict zero-overbooking guest seat reservations (`EventRegistration`), chronological discovery & Home spotlight queries, and the reusable SMTP transactional email notification service (`EmailNotificationService`) shared with Bolt `004-events-and-programs` (Program Inquiries & Contact Messages). Protected by `001-auth-and-media` per **ADR-001** (`requireEditor`, `verifyCsrfOrigin`, and `enforceRateLimit('rsvp')`).

---

## Domain Entities

| Entity | Properties | Business Rules |
|--------|------------|----------------|
| `Event` | `id` (UUID), `title` (1–160 chars), `category` (`EventCategory`), `startsAt` (ISO timestamp), `endsAt` (ISO timestamp), `location` (1–180 chars), `language` (1–60 chars, default `'EN'`), `priceLabel` (1–80 chars, default `'Free'`), `description` (0–2000 chars), `maxCapacity` (integer ≥ 1), `seatsReserved` (integer ≥ 0), `createdAt`, `updatedAt` | `endsAt` must be strictly after `startsAt`; `seatsReserved` can never exceed `maxCapacity`; Editors cannot reduce `maxCapacity` below current `seatsReserved`; derived `seatsRemaining = maxCapacity - seatsReserved` and `isFull = seatsRemaining === 0`; deleting an Event cascades to its `EventRegistration` records. |
| `EventRegistration` | `id` (UUID), `eventId` (UUID → `Event`), `fullName` (1–120 chars), `email` (`EmailAddress`), `seatsCount` (integer `1..10`), `emailStatus` (`EmailDeliveryStatus`), `emailError` (string \| null), `createdAt` | Created atomically alongside incrementing `Event.seatsReserved`; guest registration requires no account; registration succeeds and remains persisted even if SMTP delivery transiently fails (`emailStatus: 'failed'`). |

---

## Value Objects

| Value Object | Properties | Constraints |
|--------------|------------|-------------|
| `EventCategory` | `value` (`'Kids' \| 'Adults' \| 'Workplace' \| 'Community'`) | Closed union matching LetzBeWell's 4 beneficiary categories. |
| `SeatCapacity` | `maxCapacity`, `seatsReserved`, `seatsRemaining`, `isFull` | `maxCapacity >= 1`, `0 <= seatsReserved <= maxCapacity`, `seatsRemaining = maxCapacity - seatsReserved`. |
| `EmailDeliveryStatus` | `value` (`'pending' \| 'sent' \| 'logged' \| 'failed'`) | `'sent'` when SMTP accepts mail; `'logged'` in local dev without SMTP host; `'failed'` when SMTP errors/times out (never loses the DB record). |
| `TransactionalEmailMessage` | `to`, `replyTo?`, `subject`, `text`, `html` | Header values strip `\r`/`\n` (prevents SMTP header injection); HTML body escapes all user-supplied interpolations. |

---

## Aggregates

| Aggregate Root | Members | Invariants |
|----------------|---------|------------|
| `Event` | `Event`, `EventRegistration[]` | **Zero-Overbooking Invariant**: Under arbitrary concurrency, `SUM(registrations.seatsCount) == Event.seatsReserved <= Event.maxCapacity`. Enforced via a single atomic SQLite `IMMEDIATE` transaction executing conditional `UPDATE events SET seats_reserved = seats_reserved + ? WHERE id = ? AND seats_reserved + ? <= max_capacity` before inserting `EventRegistration`. |

---

## Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `EventCreated` | Editor publishes an event | `{ eventId, title, category, startsAt, maxCapacity, editorId, occurredAt }` |
| `EventUpdated` | Editor updates an event | `{ eventId, title, maxCapacity, editorId, occurredAt }` |
| `EventDeleted` | Editor deletes an event | `{ eventId, editorId, occurredAt }` |
| `GuestRegisteredForEvent` | Atomic seat reservation commits | `{ registrationId, eventId, email, seatsCount, seatsRemaining, occurredAt }` |
| `EventRegistrationRejectedFull` | Requested seats exceed `seatsRemaining` | `{ eventId, requestedSeats, seatsRemaining, occurredAt }` |
| `TransactionalEmailDispatched` | SMTP delivery succeeds, logs (dev), or fails | `{ kind, recipient, status, error?, occurredAt }` |

---

## Domain Services

| Service | Operations | Dependencies |
|---------|------------|--------------|
| `EventService` | `listEvents(category?)`, `getNextSpotlightEvent()`, `getEventById(id)`, `createEvent(input)`, `updateEvent(id, input)`, `deleteEvent(id)`, `listRegistrations(eventId)`, `registerGuest(eventId, input)`, `seedInitialEvents()` | `EventRepository`, `EventRegistrationRepository`, `EmailNotificationService` |
| `EmailNotificationService` | `sendEventRsvpConfirmation(event, registration)`, `sendProgramInquiryEmails(inquiry)`, `sendContactMessageAlert(contact)` | `MailTransport` (Nodemailer SMTP or dev logger transport) |

---

## Repository Interfaces

| Repository | Entity | Methods |
|------------|--------|---------|
| `EventRepository` | `Event` | `findAll(category?)`, `findNextUpcoming(nowIso)`, `findById(id)`, `create(event)`, `update(id, patch)`, `deleteById(id)` |
| `EventRegistrationRepository` | `EventRegistration` | `reserveSeatsAtomic(eventId, registration)`, `findByEventId(eventId)`, `updateEmailStatus(id, status, error?)` |
| `MailTransport` | Outbound email | `sendMail(message: TransactionalEmailMessage): Promise<{ status: 'sent' \| 'logged' }>` |

---

## Ubiquitous Language

| Term | Definition |
|------|------------|
| **Atomic Seat Reservation** | Checking remaining seats, incrementing `seats_reserved`, and inserting `EventRegistration` inside one SQLite `BEGIN IMMEDIATE` transaction so concurrent guests can never overbook an event. |
| **Full Event** | An event where `seatsRemaining === 0` (`seatsReserved === maxCapacity`); displays a `Full` badge and rejects new registrations with HTTP `409 Conflict`. |
| **Non-Blocking Email Resilience** | Persisting a guest's RSVP (or inquiry/contact) first and catching any SMTP timeout/error so transient mail server failures record `emailStatus: 'failed'` instead of losing the visitor's booking. |
| **Spotlight Event** | The earliest upcoming open event returned for the Home page "Next Community Event" card. |
