---
id: 004-cms-content-sanitization
unit: 002-page-cms
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:34:00.000Z
assigned_bolt: 002-page-cms
implemented: true
---

# Story: 004-cms-content-sanitization

## User Story

**As a** platform maintainer  
**I want** all rich-text and URL fields saved in CMS sections to be strictly sanitized on the server  
**So that** stored XSS attacks and broken markup can never reach public visitors  

## Acceptance Criteria

- [ ] **Given** a section payload containing `<script>`, `<iframe>`, inline event handlers (`onerror=`, `onclick=`), or `javascript:` URLs, **When** saved via section create or update, **Then** dangerous tags, attributes, and schemes are stripped before persistence
- [ ] **Given** safe formatting markup (`<p>`, `<h2>`, `<h3>`, `<strong>`, `<em>`, `<ul>`, `<ol>`, `<li>`, `<blockquote>`, `<a href="https://...">`), **When** saved, **Then** safe formatting is preserved cleanly and external links receive `rel="noopener noreferrer"`
- [ ] **Given** a CTA or card link with a disallowed URI scheme (`javascript:`, `data:`), **When** submitted, **Then** validation rejects it with HTTP `400`

## Technical Notes

- Centralize the sanitizer utility so Unit `004` (`001-resource-articles-and-links`) can reuse the exact same sanitization policy for educational articles.

## Dependencies

### Requires
- `001-page-crud-and-routing`

### Enables
- Safe rendering in `002-section-block-crud` and `005-letzbewell-web-platform-ui`

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Nested obfuscated script tags (`<scr<script>ipt>`) | Stripped completely by allowlist HTML parser (not regex) |
| Internal relative links (`/events`, `/programs`) | Allowed alongside `https://` and `mailto:` links |

## Out of Scope

- Markdown-to-HTML conversion (can be added later if desired)
