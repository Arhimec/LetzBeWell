---
unit: 003-events-and-programs
bolt: 004-events-and-programs
stage: design
status: complete
updated: 2026-12-01T20:44:35Z
---

# Technical Design - Program Catalog, Inquiry Shop & Contact Inbox (`004-events-and-programs`)

## Architecture Pattern

**Domain-Modular Extension of `src/modules/events-programs/`**

Extends the existing `events-programs` module with Programs, Program Inquiries (inquiry-only shopping), and Contact Messages—directly reusing `EmailNotificationService` (`sendProgramInquiryEmails`, `sendContactMessageAlert`) from Bolt `003` (**ADR-004**) and auth/CSRF/rate-limit guards from `001-auth-and-media` (**ADR-001**).

---

## Layer Structure

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ Presentation (Next.js App Router API Handlers)                          │
│  - src/app/api/programs/route.ts           (GET list, POST create)      │
│  - src/app/api/programs/[id]/route.ts      (GET, PATCH, DELETE)         │
│  - src/app/api/program-inquiries/route.ts  (GET Editor inbox, POST)     │
│  - src/app/api/contact/route.ts            (GET Editor inbox, POST)     │
├─────────────────────────────────────────────────────────────────────────┤
│ Application (Services, Zod Schemas & 12-Program Prototype Seed)         │
│  - src/modules/events-programs/application/program-schemas.ts           │
│  - src/modules/events-programs/application/program-service.ts           │
│  - src/modules/events-programs/application/contact-service.ts           │
│  - src/modules/events-programs/application/seed-programs.ts             │
├─────────────────────────────────────────────────────────────────────────┤
│ Domain (Entities & Repository Interfaces)                               │
│  - src/modules/events-programs/domain/program-entities.ts               │
│  - src/modules/events-programs/domain/program-repositories.ts           │
├─────────────────────────────────────────────────────────────────────────┤
│ Infrastructure (SQLite/Drizzle Tables & Repositories)                   │
│  - src/db/schema/events-programs.ts (+ programs, program_inquiries,     │
│    contact_messages)                                                    │
│  - src/modules/events-programs/infrastructure/drizzle-program-repo.ts   │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## API Design

| Endpoint | Method | Auth / Rate Limit | Request | Response |
|----------|--------|-------------------|---------|----------|
| `/api/programs` | `GET` | Public | Query `?group=kids\|adults\|workplaces\|community` (optional) | `200 { items: ProgramEntity[] }` ordered by `sortOrder ASC, createdAt ASC` |
| `/api/programs` | `POST` | `requireEditor` + CSRF | `{ title, beneficiaryGroup, summary, details, targetAudience, outcome?, sortOrder? }` | `201 { program: ProgramEntity }` / `400` / `401` |
| `/api/programs/[id]` | `GET` | Public | Path `id` (UUID) | `200 { program: ProgramEntity }` / `404` |
| `/api/programs/[id]` | `PATCH` | `requireEditor` + CSRF | Partial program fields | `200 { program: ProgramEntity }` / `400` / `401` / `404` |
| `/api/programs/[id]` | `DELETE` | `requireEditor` + CSRF | Path `id` (UUID) | `204 No Content` / `401` / `404` |
| `/api/program-inquiries` | `GET` | `requireEditor` | None | `200 { items: ProgramInquiryEntity[] }` (newest first) / `401` |
| `/api/program-inquiries` | `POST` | Public + CSRF + `enforceRateLimit('inquiry')` | `{ requesterName, email, phone?, organization?, groupSize?, message, programIds: string[] (1..20) }` | `201 { inquiry: ProgramInquiryEntity }` / `400` / `429` |
| `/api/contact` | `GET` | `requireEditor` | None | `200 { items: ContactMessageEntity[] }` (newest first) / `401` |
| `/api/contact` | `POST` | Public + CSRF + `enforceRateLimit('contact')` | `{ senderName, email, topic, message }` | `201 { contactMessage: ContactMessageEntity }` / `400` / `429` |

---

## Data Persistence

Extend `src/db/schema/events-programs.ts` and `src/db/client.ts` `INIT_SQL`:

| Table | Columns | Indexes |
|-------|---------|---------|
| `programs` | `id TEXT PK`, `title TEXT NOT NULL`, `beneficiary_group TEXT NOT NULL CHECK(beneficiary_group IN ('kids','adults','workplaces','community'))`, `summary TEXT NOT NULL`, `details TEXT NOT NULL`, `target_audience TEXT NOT NULL`, `outcome TEXT NOT NULL DEFAULT ''`, `sort_order INTEGER NOT NULL DEFAULT 0`, `created_at TEXT NOT NULL`, `updated_at TEXT NOT NULL` | `INDEX idx_programs_group_order ON programs(beneficiary_group, sort_order)` |
| `program_inquiries` | `id TEXT PK`, `requester_name TEXT NOT NULL`, `email TEXT NOT NULL`, `phone TEXT NOT NULL DEFAULT ''`, `organization TEXT NOT NULL DEFAULT ''`, `group_size TEXT NOT NULL DEFAULT ''`, `message TEXT NOT NULL`, `selected_programs_json TEXT NOT NULL`, `email_status TEXT NOT NULL DEFAULT 'pending'`, `email_error TEXT`, `created_at TEXT NOT NULL` | `INDEX idx_program_inquiries_created ON program_inquiries(created_at)` |
| `contact_messages` | `id TEXT PK`, `sender_name TEXT NOT NULL`, `email TEXT NOT NULL`, `topic TEXT NOT NULL`, `message TEXT NOT NULL`, `email_status TEXT NOT NULL DEFAULT 'pending'`, `email_error TEXT`, `created_at TEXT NOT NULL` | `INDEX idx_contact_messages_created ON contact_messages(created_at)` |

### Program Snapshot Preservation
When `POST /api/program-inquiries` receives `programIds`:
1. Deduplicate IDs and query live rows via `programRepo.findByIds(uniqueIds)`.
2. If any requested ID is missing, reject with HTTP `400` (`One or more selected programs are no longer available. Please refresh and try again.`).
3. Store `selected_programs_json` as `[{ programId, title, beneficiaryGroup }, ...]` so deleting a `Program` later never breaks historical inquiries.
4. Dispatch `emailService.sendProgramInquiryEmails(...)` post-commit and persist `email_status` (`sent | logged | failed`) per **ADR-004**.

---

## Security Design

| Concern | Approach |
|---------|----------|
| **Editor Protection** | `POST/PATCH/DELETE /api/programs`, `GET /api/program-inquiries`, and `GET /api/contact` enforce `requireEditor` (+ `verifyCsrfOrigin` on mutations) per **ADR-001**. |
| **Spam & Abuse Protection** | `POST /api/program-inquiries` (`inquiry` scope: 10/15m) and `POST /api/contact` (`contact` scope: 10/15m) enforce `verifyCsrfOrigin` + IP rate limiting (`429`). |
| **Input Bounds & Escaping** | Message bodies capped at `5,000` chars; `programIds` capped at `1..20` valid UUIDs; SMTP headers/HTML sanitized by `EmailNotificationService`. |

---

## NFR Implementation

| Requirement | Design Approach |
|-------------|-----------------|
| **Inquiry-Only Simplicity** | Zero payment fields, zero cart tax/currency logic; straightforward multi-program selection + inquiry inbox. |
| **Email Resilience** | Reuses `EmailNotificationService` post-commit non-blocking dispatch (**ADR-004**). |
| **Performance (< 250ms p95)** | Indexed beneficiary-group catalog reads (< 2 ms on SQLite WAL). |
| **Idempotent Prototype Seed** | `seedInitialPrograms()` seeds all 12 prototype offerings (3 each for `kids`, `adults`, `workplaces`, `community`) when `programs` table is empty. |

---

## Error Handling

| Error Type | HTTP Status | Code | Trigger |
|------------|-------------|------|---------|
| `ValidationError` | `400` | `VALIDATION_ERROR` | Invalid `beneficiaryGroup`, empty `programIds`, unknown/deleted program ID, message > 5000 chars |
| `UnauthorizedError` | `401` | `UNAUTHORIZED` | Unauthenticated Editor catalog mutation or inbox read |
| `ForbiddenError` | `403` | `CSRF_FORBIDDEN` | Cross-origin mutation |
| `NotFoundError` | `404` | `NOT_FOUND` | Unknown program ID |
| `RateLimitError` | `429` | `RATE_LIMITED` | Exceeds inquiry or contact IP rate limit |

---

## External Dependencies

| Service / Library | Purpose | Integration |
|-------------------|---------|-------------|
| `EmailNotificationService` (Bolt `003`) | Visitor inquiry receipt + LetzBeWell staff inquiry & contact alerts | Internal module import |
| `001-auth-and-media` | `requireEditor`, `verifyCsrfOrigin`, `enforceRateLimit`, `normalizeEmail` | Internal module import |
