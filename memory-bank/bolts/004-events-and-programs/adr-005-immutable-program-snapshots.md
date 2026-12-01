---
bolt: 004-events-and-programs
created: 2026-12-01T20:46:45Z
status: accepted
superseded_by: null
---

# ADR-005: Immutable Program Snapshots on Inquiries Instead of Foreign-Key Join Table

## Context

LetzBeWell's Program Catalog is managed directly by non-technical Editors who frequently update, retire, or delete seasonal workshops and offerings. Meanwhile, visitors "shop" by selecting one or more programs into an inquiry basket and submitting a `ProgramInquiry`. Historical inquiries in the Editor inbox must remain completely readable and accurate even if a referenced program is later renamed or removed from the catalog.

## Decision

Validate selected `programIds` against live `programs` rows at inquiry submission time, and persist an immutable JSON snapshot (`selected_programs_json`) containing `[{ programId, title, beneficiaryGroup }, ...]` directly on `program_inquiries` rather than enforcing a relational foreign-key join table (`inquiry_programs`).

## Rationale

A relational join table with `ON DELETE RESTRICT` blocks non-technical Editors from deleting retired programs (frustrating UX), while `ON DELETE CASCADE` silently erases or corrupts historical visitor inquiries. Freezing a snapshot at submission time captures the exact program names the visitor inquired about while keeping catalog CRUD completely frictionless.

### Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|--------------|
| Join table (`inquiry_programs`) with `ON DELETE RESTRICT` | Strict referential integrity | Prevents Editors from deleting any program that ever received an inquiry | Violates ease-of-use primary metric for non-technical Editors |
| Join table with `ON DELETE CASCADE` | Allows deleting programs | Silently strips selected programs from past inquiries | Destroys historical inquiry context in Editor inbox |
| Soft-delete (`archived_at`) on `programs` | Preserves FK references | Adds archive/restore complexity and extra query filters across every catalog endpoint | Over-engineered for a lightweight nonprofit catalog |

## Consequences

### Positive
- Non-technical Editors can rename or delete any catalog program at any time without FK errors.
- Historical inquiries always preserve the exact program titles and beneficiary groups requested by the visitor.
- Single-table `SELECT` renders the Editor Inquiry Inbox in < 1 ms with zero joins.

### Negative
- Ad-hoc SQL analytics grouping inquiries by `programId` require SQLite `json_each()` rather than a plain SQL `JOIN`.

### Risks
- **Stale program ID submitted by a visitor whose browser tab was open while a program was deleted**: Mitigated by validating all submitted `programIds` against live `programs` rows before inserting and returning a friendly `400` prompt to refresh.

## Related

- **Stories**: `004-program-catalog-crud`, `005-program-inquiry-submission`
- **Standards**: [data-stack.md](file:///Users/vladimirvechiu/Antigravity/LetzBeWell/memory-bank/standards/data-stack.md)
- **Previous ADRs**: ADR-001, ADR-004
