---
id: 001-resource-articles-and-links
unit: 004-resources-and-showcase
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:35:00.000Z
assigned_bolt: 005-resources-and-showcase
implemented: true
---

# Story: 001-resource-articles-and-links

## User Story

**As a** public visitor or Editor  
**I want** educational articles and curated external links to be browsable, filterable, and directly manageable  
**So that** visitors can educate themselves on wellbeing and Editors can publish new guides anytime  

## Acceptance Criteria

- [ ] **Given** a visitor queries `GET /api/resources?type=article` or `type=link` (or `all`), **When** fetched, **Then** matching resources are returned with title, summary, tag, badge metadata, and type-specific fields (`author`, `published_at`, sanitized `article_html` for articles; validated `external_url` for links)
- [ ] **Given** an authenticated Editor creates or updates an `article`, **When** saved, **Then** `article_html` is sanitized server-side (reusing the strict allowlist sanitizer) and published live immediately
- [ ] **Given** an authenticated Editor creates or updates a `link` with an unsafe URL scheme (e.g., `javascript:` or `data:`), **When** submitted, **Then** the API rejects it with HTTP `400`
- [ ] **Given** an authenticated Editor deletes an article or link, **When** confirmed, **Then** it is removed immediately from the database
- [ ] **Given** a fresh database, **When** seeded, **Then** the prototype blog articles and external directory links (KJT Luxembourg, UNICEF/WHO) are populated idempotently

## Technical Notes

- Ensure article titles containing apostrophes or special characters are handled safely as JSON data (fixing the prototype's inline quote issue).

## Dependencies

### Requires
- `001-auth-and-media` (`002-auth-guard-and-rate-limiting`)

### Enables
- `006-resources-projects-and-contact-ui` (UI)

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Article contains `<script>` or inline event handlers | Stripped cleanly before DB persistence |
| Request for single article by unknown ID | Returns HTTP `404` |

## Out of Scope

- Article comments or social sharing analytics
