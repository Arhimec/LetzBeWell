---
last_updated: 2026-12-01T20:46:45Z
total_decisions: 5
---

# Decision Index

This index tracks all Architecture Decision Records (ADRs) created during Construction bolts.
Use this to find relevant prior decisions when working on related features.

## How to Use

**For Agents**: Scan the "Read when" fields below to identify decisions relevant to your current task. Before implementing new features, check if existing ADRs constrain or guide your approach. Load the full ADR for matching entries.

**For Humans**: Browse decisions chronologically or search for keywords. Each entry links to the full ADR with complete context, alternatives considered, and consequences.

---

## Decisions

### ADR-005: Immutable Program Snapshots on Inquiries Instead of Foreign-Key Join Table
- **Status**: accepted
- **Date**: 2026-12-01
- **Bolt**: 004-events-and-programs (003-events-and-programs)
- **Path**: `bolts/004-events-and-programs/adr-005-immutable-program-snapshots.md`
- **Summary**: Editors must be able to rename or delete catalog programs freely without breaking historical visitor inquiries. Validate `programIds` against live rows at submission time and store immutable `{ programId, title, beneficiaryGroup }` JSON snapshots on `program_inquiries`.
- **Read when**: Working on Program Catalog CRUD, Program Shop inquiry basket/submissions, or Editor Inquiry Inbox (`004`, `007`).

### ADR-004: Atomic SQLite `BEGIN IMMEDIATE` Seat Reservations and Post-Commit Non-Blocking SMTP Dispatch
- **Status**: accepted
- **Date**: 2026-12-01
- **Bolt**: 003-events-and-programs (003-events-and-programs)
- **Path**: `bolts/003-events-and-programs/adr-004-atomic-capacity-and-resilient-smtp.md`
- **Summary**: Event registrations must enforce 0% overbooking under concurrency and send SMTP confirmation emails on a single modest VPS without adding Redis/queue infrastructure. Use SQLite `BEGIN IMMEDIATE` conditional capacity updates + `CHECK` constraints, and dispatch Nodemailer SMTP emails post-commit with persisted `email_status` (`sent | logged | failed`).
- **Read when**: Working on event seat capacity, guest RSVPs, SMTP email notifications, program inquiries, or contact form alerts (`003`, `004`, `007`).

### ADR-003: Typed JSON Section Blocks, Shared HTML Sanitization, and Immediate Live Publish
- **Status**: accepted
- **Date**: 2026-12-01
- **Bolt**: 002-page-cms (002-page-cms)
- **Path**: `bolts/002-page-cms/adr-003-structured-blocks-and-html-sanitization.md`
- **Summary**: Non-technical Editors need to manage page sections and entire pages in ≤ 3 minutes without breaking responsive brand design or introducing XSS, with no draft workflow. Store page sections as 6 typed Zod-validated JSON block types using shared server-side `sanitize-html` allowlist sanitization and immediate live publishing.
- **Read when**: Working on CMS pages/sections, inline visual editor UI (`005-letzbewell-web-platform-ui`), educational articles or external links (`004-resources-and-showcase`), or any rich-text/URL sanitization.

### ADR-002: Local VPS Disk Volume Media Storage with Magic-Byte Inspection
- **Status**: accepted
- **Date**: 2026-12-01
- **Bolt**: 001-auth-and-media (001-auth-and-media)
- **Path**: `bolts/001-auth-and-media/adr-002-local-vps-media-storage.md`
- **Summary**: Editors must upload raster images and downloadable documents on a single Linux VPS without cloud storage overhead or malicious upload risks. Store uploaded binary media as UUID files on a mounted VPS persistent volume (`UPLOAD_DIR`) with `media_assets` metadata, magic-byte validation, and safe serving headers.
- **Read when**: Working on file/image uploads, resource downloads, project photo galleries, CMS image blocks, or VPS volume backups.

### ADR-001: DB-Backed Session Cookies with Same-Origin CSRF Guard
- **Status**: accepted
- **Date**: 2026-12-01
- **Bolt**: 001-auth-and-media (001-auth-and-media)
- **Path**: `bolts/001-auth-and-media/adr-001-session-cookie-auth.md`
- **Summary**: LetzBeWell requires authentication exclusively for a single nonprofit Editor role on a self-hosted VPS with instant logout revocation and zero SaaS lock-in. Implement DB-backed opaque session tokens in `HttpOnly`, `SameSite=Lax` cookies (`lbw_session`) backed by `bcryptjs` and same-origin CSRF checks.
- **Read when**: Working on authentication, Editor login/logout UI, protecting API write/delete routes, or configuring VPS HTTPS cookies and reverse-proxy headers.
