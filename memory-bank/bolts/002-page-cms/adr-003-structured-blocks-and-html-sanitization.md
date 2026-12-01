---
bolt: 002-page-cms
created: 2026-12-01T20:19:30Z
status: accepted
superseded_by: null
---

# ADR-003: Typed JSON Section Blocks, Shared HTML Sanitization, and Immediate Live Publish

## Context

Non-technical LetzBeWell Editors must be able to add, edit, reorder, and delete parts of pages or entire pages in ≤ 3 minutes without developer help, while preserving the *"Warm Radiant Optimism"* visual identity on mobile (`320px+`) and desktop viewports and preventing stored XSS vulnerabilities. Furthermore, stakeholders explicitly chose an immediate live-publish model with no draft/approval staging workflow.

## Decision

Store modular page sections (`page_sections`) as a closed union of **6 typed, Zod-validated JSON block schemas** (`hero`, `rich_text`, `feature_cards`, `image_gallery`, `cta_banner`, `team_grid`), enforce **server-side allowlist HTML sanitization (`sanitize-html`) and safe URL validation** on write (exported as a shared utility for Unit `004` educational articles), and publish all page/section mutations live immediately with explicit UI delete confirmations rather than a draft/revision pipeline.

## Rationale

Freeform raw-HTML or drag-and-drop absolute-position builders make it easy for non-technical editors to accidentally break mobile responsiveness, typography, or accessibility—and widen the XSS attack surface. Structured JSON blocks give non-technical editors plain-language form inputs that always render with LetzBeWell's brand tokens, while `sanitize-html` provides parser-based XSS protection for rich-text content.

### Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|--------------|
| Freeform Raw HTML / Visual Canvas Builder | Unlimited layout freedom | Easy for non-technical users to break mobile layouts & brand styling; high XSS risk | Conflicts with primary NFR (ease of use for non-technical editors) and brand continuity |
| Headless CMS (Strapi / Payload / Sanity) | Built-in admin UI & drafts | Extra container/RAM footprint on VPS, separate admin portal disconnected from live inline editing, or SaaS lock-in | Adds unnecessary operational weight and complexity for a single-VPS nonprofit app |
| Draft / Staging / Revision History Workflow | Allows previewing unpublished edits | Extra state transitions, UI clutter, and cognitive load for editors | Explicitly excluded by stakeholder requirement ("no drafts") |

## Consequences

### Positive
- Non-technical editors get simple, predictable forms and cannot accidentally break mobile layouts or brand tokens.
- One audited server-side sanitizer (`sanitizeRichHtml`, `assertSafeUrl`) protects both CMS rich-text sections (`002-page-cms`) and educational articles/links (`004-resources-and-showcase`).
- Simpler data model (`pages` + `page_sections`) with instant live updates and sub-2ms SQLite reads.

### Negative
- Adding a brand-new visual block layout beyond the 6 core block types requires adding a schema + renderer component in code.
- Because edits go live immediately without drafts, destructive actions rely on explicit confirmation dialogs (and periodic VPS DB backups).

### Risks
- **Accidental deletion of a page or section**: Mitigated by mandatory confirmation modals on all UI delete actions and protecting the root `home` page (`isSystemPage: true`) from deletion.
- **Stored XSS via rich text or link fields**: Mitigated by strict `sanitize-html` allowlist parsing and `safeUrlSchema` (`/` | `https://` | `http://` | `mailto:` only) executed server-side on every write.

## Related

- **Stories**: `001-page-crud-and-routing`, `002-section-block-crud`, `003-section-reordering`, `004-cms-content-sanitization`
- **Standards**: [tech-stack.md](file:///Users/vladimirvechiu/Antigravity/LetzBeWell/memory-bank/standards/tech-stack.md), [coding-standards.md](file:///Users/vladimirvechiu/Antigravity/LetzBeWell/memory-bank/standards/coding-standards.md)
- **Previous ADRs**: ADR-001, ADR-002
