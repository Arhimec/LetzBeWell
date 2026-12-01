---
unit: 002-page-cms
bolt: 002-page-cms
stage: model
status: complete
updated: 2026-12-01T20:11:40Z
---

# Static Model - Page & Section CMS (`002-page-cms`)

## Bounded Context

**Self-Service Website Structure & Modular Content Context**: Owns dynamic website pages (`Page`), top-level navigation visibility and ordering, modular page sections (`PageSection`) across 6 non-technical block types, atomic section ordering, strict server-side HTML/URL sanitization, and idempotent seeding of core prototype pages (`home`, `about`, `team`). Publishes all edits live immediately (no draft/approval states). Relies on `001-auth-and-media` per **ADR-001** (Editor session + CSRF protection) and **ADR-002** (`MediaAsset` references for section imagery).

---

## Domain Entities

| Entity | Properties | Business Rules |
|--------|------------|----------------|
| `Page` | `id` (UUID), `slug` (`PageSlug`), `title` (string, 1–120 chars), `description` (string, 0–300 chars), `isSystemPage` (boolean), `showInNav` (boolean), `navOrder` (integer ≥ 0), `createdAt`, `updatedAt` | `slug` is globally unique and cannot use reserved system prefixes (`api`, `media`, `login`, `admin`, `_next`); root `home` page (`isSystemPage: true`) cannot be deleted or renamed off `home` (only edited); deleting a non-system page cascades atomically to all child `PageSection` records; edits are live immediately (no draft state). |
| `PageSection` | `id` (UUID), `pageId` (UUID → `Page`), `blockType` (`SectionBlockType`), `sortOrder` (integer ≥ 0), `content` (`SanitizedBlockContent`), `createdAt`, `updatedAt` | Belongs to exactly one `Page`; `sortOrder` is contiguous (`0..N-1`) within a page; `content` must conform to the typed schema for `blockType` and pass strict HTML & URL sanitization before persistence; deleting a section compacts remaining `sortOrder` values cleanly. |

---

## Value Objects

| Value Object | Properties | Constraints |
|--------------|------------|-------------|
| `PageSlug` | `value` (string) | Lowercase kebab-case (`^[a-z0-9]+(?:-[a-z0-9]+)*$`), length `1..80`; auto-slugified from title if omitted; rejects reserved prefixes (`api`, `media`, `login`, `_next`, `events`, `programs`, `resources`, `projects`, `contact` unless seeded as built-in route). |
| `SectionBlockType` | `value` (`'hero' \| 'rich_text' \| 'feature_cards' \| 'image_gallery' \| 'cta_banner' \| 'team_grid'`) | Closed union of 6 responsive, brand-aligned block types designed for non-technical Editors. |
| `SanitizedHtml` | `html` (string) | Passed through strict allowlist HTML parser permitting only safe structural tags (`p`, `h2`, `h3`, `strong`, `em`, `u`, `ul`, `ol`, `li`, `blockquote`, `br`, `a`); strips `<script>`, `<iframe>`, `<style>`, inline `on*` handlers, and `javascript:`/`data:` URIs; external `<a>` tags receive `rel="noopener noreferrer"`. |
| `SafeUrl` | `href` (string) | Permits only internal relative paths (`/events`, `/programs`), `https://`, `http://`, or `mailto:` links; rejects `javascript:`, `vbscript:`, `data:`. |
| `BlockContent` | Typed union per `SectionBlockType` | `hero` (badge, headline, subheadline, ctaButtons[], stats[], showBrandEmblem), `rich_text` (eyebrow?, heading, bodyHtml: `SanitizedHtml`, tone), `feature_cards` (eyebrow?, heading, cards[{title, description, badge?, accent, linkLabel?, linkHref?: `SafeUrl`}]), `image_gallery` (heading?, caption?, images[{mediaId?, url?, alt, caption?}]), `cta_banner` (badge?, heading, body, primaryCta{label, href: `SafeUrl`}, tone), `team_grid` (eyebrow?, heading, intro?, featuredMember?, members[{name, initials, role, bio, languages?, accent}]). |

---

## Aggregates

| Aggregate Root | Members | Invariants |
|----------------|---------|------------|
| `Page` | `Page`, `PageSection[]` (ordered by `sortOrder`) | Every `PageSection` has a unique contiguous `sortOrder` (`0..N-1`) within its parent `Page`; reordering must provide an exact permutation of all existing section IDs belonging to that `Page` inside a single DB transaction; deleting a `Page` removes all child sections atomically; system `home` page cannot be deleted. |

---

## Domain Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `PageCreated` | Editor creates a new page | `{ pageId, slug, title, showInNav, editorId, occurredAt }` |
| `PageUpdated` | Editor updates page metadata/nav | `{ pageId, slug, changes, editorId, occurredAt }` |
| `PageDeleted` | Editor deletes non-system page | `{ pageId, slug, deletedSectionsCount, editorId, occurredAt }` |
| `SectionAdded` | Editor adds a section block | `{ pageId, sectionId, blockType, sortOrder, editorId, occurredAt }` |
| `SectionUpdated` | Editor edits a section block | `{ pageId, sectionId, blockType, editorId, occurredAt }` |
| `SectionDeleted` | Editor removes a section block | `{ pageId, sectionId, editorId, occurredAt }` |
| `SectionsReordered` | Editor reorders sections on a page | `{ pageId, orderedSectionIds, editorId, occurredAt }` |

---

## Domain Services

| Service | Operations | Dependencies |
|---------|------------|--------------|
| `ContentSanitizerService` | `sanitizeRichHtml(rawHtml)`, `validateSafeUrl(rawUrl)`, `validateAndSanitizeBlockContent(blockType, rawContent)` | Strict allowlist HTML sanitizer + Zod block schemas (reusable by Unit `004` for educational articles) |
| `PageCmsService` | `listNavPages()`, `listAllPages()`, `getPageBySlug(slug)`, `createPage(input)`, `updatePage(pageId, input)`, `deletePage(pageId)`, `seedInitialPages()` | `PageRepository`, `PageSectionRepository`, `ContentSanitizerService` |
| `SectionCmsService` | `addSection(pageId, input)`, `updateSection(sectionId, input)`, `deleteSection(sectionId)`, `reorderSections(pageId, orderedIds)` | `PageRepository`, `PageSectionRepository`, `ContentSanitizerService` |

---

## Repository Interfaces

| Repository | Entity | Methods |
|------------|--------|---------|
| `PageRepository` | `Page` | `findAll()`, `findNavPages()`, `findById(id)`, `findBySlug(slug)`, `create(page)`, `update(id, patch)`, `deleteById(id)` |
| `PageSectionRepository` | `PageSection` | `findByPageId(pageId)`, `findById(id)`, `createAtOrder(section, insertAfterSectionId?)`, `update(id, patch)`, `deleteAndCompact(id)`, `reorderTransaction(pageId, orderedSectionIds)` |

---

## Ubiquitous Language

| Term | Definition |
|------|------------|
| **Live Publish** | Every CMS creation, edit, reorder, or deletion becomes visible immediately to public visitors upon save—no draft or staging approval step. |
| **System Page** | The protected root landing page (`slug: 'home'`, `isSystemPage: true`) whose sections are fully editable by Editors but whose page shell cannot be accidentally deleted. |
| **Reserved Route** | Built-in application paths (`api`, `media`, `login`, `events`, `programs`, `resources`, `projects`, `contact`, `_next`) that custom CMS page slugs cannot collide with. |
| **Section Block** | One structured, responsive content module (`hero`, `rich_text`, `feature_cards`, `image_gallery`, `cta_banner`, `team_grid`) editable through plain-language fields by non-technical staff. |
| **Atomic Reorder** | Updating `sort_order` across all sections of a page inside a single SQLite transaction so visitors never see duplicate or missing section indices. |
