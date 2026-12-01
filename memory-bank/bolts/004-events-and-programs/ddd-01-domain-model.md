---
unit: 003-events-and-programs
bolt: 004-events-and-programs
stage: model
status: complete
updated: 2026-12-01T20:43:40Z
---

# Static Model - Program Catalog, Inquiry Shop & Contact Inbox (`004-events-and-programs`)

## Bounded Context

**Wellbeing Program Catalog, Inquiry-Only Shopping & General Contact Context**: Owns the beneficiary-segmented Program Catalog (`Program`) across `kids`, `adults`, `workplaces`, and `community`, visitor multi-program inquiry requests (`ProgramInquiry` — strictly inquiry-only, zero payment/billing processing), and public contact submissions (`ContactMessage`). Reuses `EmailNotificationService` per **ADR-004** (post-commit resilient SMTP receipts & staff alerts) and `001-auth-and-media` guards per **ADR-001** (`requireEditor`, `verifyCsrfOrigin`, `enforceRateLimit('inquiry' | 'contact')`).

---

## Domain Entities

| Entity | Properties | Business Rules |
|--------|------------|----------------|
| `Program` | `id` (UUID), `title` (1–160 chars), `beneficiaryGroup` (`BeneficiaryGroup`), `summary` (1–320 chars), `details` (1–2500 chars), `targetAudience` (1–120 chars), `outcome` (0–400 chars), `sortOrder` (integer ≥ 0), `createdAt`, `updatedAt` | Ordered by `sortOrder ASC, createdAt ASC`; strictly descriptive/inquiry-only (no SKU, price checkout, or payment state); deleting a Program never corrupts historical `ProgramInquiry` records because inquiries snapshot selected program titles at submission time. |
| `ProgramInquiry` | `id` (UUID), `requesterName` (1–120 chars), `email` (`EmailAddress`), `phone` (0–40 chars), `organization` (0–160 chars), `groupSize` (0–80 chars), `message` (1–5000 chars), `selectedPrograms` (`ProgramSnapshot[]`), `emailStatus` (`EmailDeliveryStatus`), `emailError` (string \| null), `createdAt` | Must reference at least 1 valid existing `Program` ID at submission time (`1..20`); snapshots `{ programId, title, beneficiaryGroup }` onto the inquiry record so past inquiries remain legible even if a program is later renamed or deleted; triggers visitor confirmation + LetzBeWell staff notification post-commit. |
| `ContactMessage` | `id` (UUID), `senderName` (1–120 chars), `email` (`EmailAddress`), `topic` (1–120 chars), `message` (1–5000 chars), `emailStatus` (`EmailDeliveryStatus`), `emailError` (string \| null), `createdAt` | Persisted before SMTP notification; triggers LetzBeWell staff alert with `Reply-To` set to sender's email; viewable newest-first by authenticated Editors. |

---

## Value Objects

| Value Object | Properties | Constraints |
|--------------|------------|-------------|
| `BeneficiaryGroup` | `value` (`'kids' \| 'adults' \| 'workplaces' \| 'community'`) | Closed union matching LetzBeWell's 4 core beneficiary groups from the prototype. |
| `ProgramSnapshot` | `{ programId: string, title: string, beneficiaryGroup: BeneficiaryGroup }` | Immutable snapshot captured from live `Program` rows at inquiry submission time so historical inquiries are immune to future catalog edits/deletions. |
| `EmailDeliveryStatus` | `'pending' \| 'sent' \| 'logged' \| 'failed'` | Shared with Bolt `003` per **ADR-004**. |

---

## Aggregates

| Aggregate Root | Members | Invariants |
|----------------|---------|------------|
| `Program` | `Program` | Belongs to exactly one valid `BeneficiaryGroup`; mutations require authenticated `Editor` and publish immediately live. |
| `ProgramInquiry` | `ProgramInquiry` + immutable `ProgramSnapshot[]` | Cannot be created with 0 programs or non-existent program IDs; persists atomically prior to non-blocking SMTP dispatch. |
| `ContactMessage` | `ContactMessage` | Message body bounded to `1..5000` chars; persists atomically prior to non-blocking SMTP alert. |

---

## Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `ProgramCreated` / `ProgramUpdated` / `ProgramDeleted` | Editor manages catalog | `{ programId, beneficiaryGroup, editorId, occurredAt }` |
| `ProgramInquirySubmitted` | Visitor submits multi-program inquiry | `{ inquiryId, email, programCount, occurredAt }` |
| `ContactMessageSubmitted` | Visitor sends contact message | `{ messageId, email, topic, occurredAt }` |

---

## Domain Services

| Service | Operations | Dependencies |
|---------|------------|--------------|
| `ProgramService` | `listPrograms(beneficiaryGroup?)`, `getProgramById(id)`, `createProgram(input)`, `updateProgram(id, input)`, `deleteProgram(id)`, `seedInitialPrograms()` | `ProgramRepository` |
| `ProgramInquiryService` | `submitInquiry(input)`, `listInquiries()` | `ProgramRepository`, `ProgramInquiryRepository`, `EmailNotificationService` |
| `ContactService` | `submitContactMessage(input)`, `listContactMessages()` | `ContactMessageRepository`, `EmailNotificationService` |

---

## Repository Interfaces

| Repository | Entity | Methods |
|------------|--------|---------|
| `ProgramRepository` | `Program` | `findAll(beneficiaryGroup?)`, `findById(id)`, `findByIds(ids[])`, `countAll()`, `create(program)`, `update(id, patch)`, `deleteById(id)` |
| `ProgramInquiryRepository` | `ProgramInquiry` | `create(inquiry)`, `findAll()`, `updateEmailStatus(id, status, error?)` |
| `ContactMessageRepository` | `ContactMessage` | `create(message)`, `findAll()`, `updateEmailStatus(id, status, error?)` |

---

## Ubiquitous Language

| Term | Definition |
|------|------------|
| **Inquiry-Only Program Shop** | Visitors browse programs across 4 beneficiary groups, select one or more offerings into an inquiry basket, and submit a single inquiry request—no payment gateway or checkout. |
| **Program Snapshot** | Frozen copy of `{ programId, title, beneficiaryGroup }` stored with each `ProgramInquiry` so deleting or editing a program later never breaks historical inquiry records. |
| **Editor Inbox** | Authenticated read-only views (`GET /api/program-inquiries`, `GET /api/contact`) allowing LetzBeWell Editors to review all submitted inquiries and contact messages alongside their SMTP delivery status. |
