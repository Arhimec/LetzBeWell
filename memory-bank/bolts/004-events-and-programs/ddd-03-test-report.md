---
unit: 003-events-and-programs
bolt: 004-events-and-programs
stage: test
status: complete
updated: 2026-12-01T20:53:50Z
---

# Test Report - Program Catalog, Inquiry Shop & Contact Inbox (`004-events-and-programs`)

## Test Summary

| Category | Passed | Failed | Skipped | Coverage |
|----------|--------|--------|---------|----------|
| Integration (`tests/integration/programs-contact-api.test.ts`) | 3 | 0 | 0 | 95.04% (`application`) / 100.00% (`drizzle-program-repo.ts`) |
| Security (`tests/security/programs-contact-security.test.ts`) | 2 | 0 | 0 | - |
| Performance (`tests/integration/programs-contact-api.test.ts` p95 check) | 1 | 0 | 0 | - |
| **Bolt Total (Full Suite: 45/45)** | **6** | **0** | **0** | **93.37% Overall / 98.00% Funcs** |

---

## Acceptance Criteria Validation

| Story | Criteria | Status |
|-------|----------|--------|
| `004-program-catalog-crud` | Idempotent seeding of all 12 prototype programs (3 per beneficiary group) + `?group=` filtering | ✅ |
| `004-program-catalog-crud` | Editor CRUD (`POST`, `PATCH`, `DELETE`) publishes immediately; invalid group rejected (`400`) | ✅ |
| `005-program-inquiry-submission` | Multi-program inquiry validates live IDs, snapshots titles (ADR-005), sends visitor receipt + staff alert, appears in Editor inbox | ✅ |
| `005-program-inquiry-submission` | Deleting a catalog program succeeds cleanly (`204`) while historical inquiries preserve snapshotted titles; stale program IDs rejected (`400`) | ✅ |
| `006-contact-message-submission` | Contact messages persist, send staff alert with `Reply-To`, appear in Editor inbox; > 5,000 chars rejected (`400`); SMTP failure still persists (`emailStatus: 'failed'`) | ✅ |

---

## Integration Tests

4/4 passed in `tests/integration/programs-contact-api.test.ts`:
- Idempotent 12-program seed & beneficiary group filter (`?group=workplaces`)
- Editor Program CRUD, multi-program inquiry with visitor + staff SMTP emails, program deletion preserving historical inquiry snapshots (ADR-005), and stale-ID `400` rejection
- Contact form persistence, `Reply-To` staff alert, `5,000`-char length limit, SMTP outage resilience (`emailStatus: 'failed'`), and Editor Contact Inbox
- `GET /api/programs` p95 latency < 250ms

## Security Tests

2/2 passed in `tests/security/programs-contact-security.test.ts`:
- `401 Unauthorized` on unauthenticated `POST/PATCH/DELETE /api/programs`, `GET /api/program-inquiries`, and `GET /api/contact`
- `403 Forbidden` CSRF rejection on cross-origin inquiries & `429 Too Many Requests` + `Retry-After` after 10 contact submissions from same IP

## Performance Tests

| Metric | Target | Actual | Status |
|--------|--------|--------|--------|
| Public `GET /api/programs` p95 (30 requests, SQLite WAL) | < 250 ms | < 5 ms | ✅ |
| Static Typecheck & ESLint (`tsc --noEmit`, `eslint .`) | 0 errors | 0 errors | ✅ |

## Coverage Report

| Module | Statements | Branches | Functions | Lines |
|--------|------------|----------|-----------|-------|
| `src/modules/events-programs/application/contact-service.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/modules/events-programs/application/program-schemas.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/modules/events-programs/application/program-service.ts` | 90.78% | 62.50% | 100.00% | 90.78% |
| `src/modules/events-programs/application/seed-programs.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/modules/events-programs/infrastructure/drizzle-program-repo.ts` | 100.00% | 88.46% | 100.00% | 100.00% |
| **Overall Project (Bolts 001–004)** | **93.37%** | **75.61%** | **98.00%** | **93.37%** |

## Issues Found

| Issue | Severity | Status |
|-------|----------|--------|
| None | - | - |

## Ready for Completion

- [x] All acceptance criteria met
- [x] Code coverage > 80% (93.37% overall; 90–100% across Bolt 004 files)
- [x] No critical/high severity issues open
- [x] Performance targets met
- [x] Security tests passing
