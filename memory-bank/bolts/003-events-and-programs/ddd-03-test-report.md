---
unit: 003-events-and-programs
bolt: 003-events-and-programs
stage: test
status: complete
updated: 2026-12-01T20:41:30Z
---

# Test Report - Events, Capacity & Transactional Email (`003-events-and-programs`)

## Test Summary

| Category | Passed | Failed | Skipped | Coverage |
|----------|--------|--------|---------|----------|
| Unit (`tests/unit/events-email-domain.test.ts`) | 4 | 0 | 0 | 100.00% (`domain`) |
| Integration (`tests/integration/events-rsvp-api.test.ts`) | 3 | 0 | 0 | 93.79% (`application`) / 80.11% (`infrastructure`) |
| Security (`tests/security/events-rsvp-security.test.ts`) | 3 | 0 | 0 | - |
| Performance (`tests/integration/events-rsvp-api.test.ts` p95 check) | 1 | 0 | 0 | - |
| **Bolt Total (Full Suite: 39/39)** | **11** | **0** | **0** | **91.83% Overall / 97.57% Funcs** |

---

## Acceptance Criteria Validation

| Story | Criteria | Status |
|-------|----------|--------|
| `001-event-management-and-capacity` | Event CRUD, chronological listing, category filtering (`Kids`, `Adults`, `Workplace`, `Community`), and Home spotlight query | ✅ |
| `001-event-management-and-capacity` | Rejects `endsAt <= startsAt` and capacity reduction below `seatsReserved` (`400`); Editor attendee list protected (`401` if unauth) | ✅ |
| `001-event-management-and-capacity` | Idempotent seed populates all 5 prototype Luxembourg events | ✅ |
| `002-atomic-guest-event-rsvp` | 10 concurrent guest RSVPs competing for 3 remaining seats: exactly 3 succeed (`201`), 7 rejected (`409 EVENT_FULL`), `0%` overbooking, `isFull: true` | ✅ |
| `002-atomic-guest-event-rsvp` | Rejects out-of-range seat counts (`0`, `11`) and invalid emails (`400`) | ✅ |
| `003-smtp-email-notifications` | Sends formatted HTML + plain-text RSVP confirmation, Program Inquiry receipts/alerts, and Contact alerts with CR/LF stripping & HTML escaping | ✅ |
| `003-smtp-email-notifications` | SMTP error/timeout does not fail booking (`201` returned, seats decremented, `emailStatus: 'failed'` + `emailError` recorded) | ✅ |
| `003-smtp-email-notifications` | Local dev without `SMTP_HOST` cleanly falls back to structured console log (`emailStatus: 'logged'`) | ✅ |

---

## Unit Tests

4/4 passed in `tests/unit/events-email-domain.test.ts`:
- `toEventDTO` live `seatsRemaining` and `isFull` computation
- Event schedule (`endsAt > startsAt`) and RSVP `seatsCount` (`1..10`) Zod validation
- Header-injection CR/LF stripping & HTML escaping across RSVP, Program Inquiry, and Contact templates
- `SmtpMailTransport` local dev fallback (`status: 'logged'`)

## Integration Tests

4/4 passed in `tests/integration/events-rsvp-api.test.ts`:
- Idempotent seeding of 5 prototype Luxembourg events + category filter + `?spotlight=true`
- **Concurrency Zero-Overbooking Test**: 10 simultaneous `Promise.all` RSVP requests for a 3-seat event → 3× `201`, 7× `409 EVENT_FULL`, final `seatsReserved = 3`, `isFull = true`, capacity shrink blocked (`400`), Editor attendee list verified (`3` rows), delete (`204`)
- **SMTP Failure Resilience Test**: Failing `MailTransport` still persists RSVP (`201`), decrements seats, and records `emailStatus: 'failed'` + `emailError`
- Public `GET /api/events` p95 latency < 250ms

## Security Tests

3/3 passed in `tests/security/events-rsvp-security.test.ts`:
- `401 Unauthorized` on unauthenticated `POST /api/events`, `PATCH/DELETE /api/events/[id]`, and `GET /api/events/[id]/registrations`
- `403 Forbidden` CSRF rejection on cross-origin guest RSVP
- `429 Too Many Requests` + `Retry-After` after 15 RSVPs from same forwarded IP + HTML escaping verified on `<script>` in guest `fullName`

## Performance Tests

| Metric | Target | Actual | Status |
|--------|--------|--------|--------|
| Public `GET /api/events` p95 (30 requests, SQLite WAL) | < 250 ms | < 5 ms | ✅ |
| Static Typecheck & ESLint (`tsc --noEmit`, `eslint .`) | 0 errors | 0 errors | ✅ |

## Coverage Report

| Module | Statements | Branches | Functions | Lines |
|--------|------------|----------|-----------|-------|
| `src/modules/events-programs/domain` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/modules/events-programs/application` | 93.79% | 45.16% | 100.00% | 93.79% |
| `src/modules/events-programs/infrastructure` | 80.11% | 65.62% | 93.75% | 80.11% |
| **Overall Project (Bolts 001–003)** | **91.83%** | **74.22%** | **97.57%** | **91.83%** |

## Issues Found

| Issue | Severity | Status |
|-------|----------|--------|
| None | - | - |

## Ready for Completion

- [x] All acceptance criteria met
- [x] Code coverage > 80% (91.83% overall; 80–100% across `events-programs`)
- [x] Zero overbooking verified under concurrency
- [x] Performance targets met
- [x] Security tests passing
