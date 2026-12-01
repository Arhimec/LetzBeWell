---
id: 002-auth-guard-and-rate-limiting
unit: 001-auth-and-media
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:34:00.000Z
assigned_bolt: 001-auth-and-media
implemented: true
---

# Story: 002-auth-guard-and-rate-limiting

## User Story

**As a** platform maintainer  
**I want** reusable authentication guards on all Editor write/delete endpoints and IP rate limiting on login and public forms  
**So that** unauthorized visitors cannot alter content and public endpoints resist brute-force or spam abuse  

## Acceptance Criteria

- [ ] **Given** an unauthenticated request to any CMS, Event, Program, Resource, Project, or Media write/delete endpoint, **When** the `requireEditor` guard executes, **Then** it immediately responds with HTTP `401 Unauthorized`
- [ ] **Given** a valid Editor session cookie, **When** `requireEditor` executes, **Then** it attaches the authenticated `EditorUser` to the request context and allows the handler to proceed
- [ ] **Given** repeated failed login attempts from the same IP exceeding the threshold (e.g., 10 per 15 minutes), **When** another attempt arrives, **Then** the server responds with HTTP `429 Too Many Requests` and a `Retry-After` header
- [ ] **Given** rapid submissions to public RSVP, Program Inquiry, or Contact endpoints exceeding the rate limit, **When** another request arrives, **Then** the server returns HTTP `429` without inserting spam records
- [ ] **Given** a cross-origin state-changing request with an invalid `Origin` / `Referer` header, **When** submitted to a mutation endpoint, **Then** CSRF origin protection rejects it with HTTP `403`

## Technical Notes

- Support `X-Forwarded-For` safely when running behind a VPS reverse proxy (Caddy/Nginx).
- Provide clean helper/middleware exports reusable by units `002`, `003`, and `004`.

## Dependencies

### Requires
- `001-editor-login-and-session`

### Enables
- Protected write endpoints in units `002`, `003`, and `004`

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Tampered or malformed cookie value | Rejected cleanly as `401` without server exception |
| Reverse proxy forwarding real client IP | Rate limiter keys on trusted forwarded IP rather than loopback `127.0.0.1` |

## Out of Scope

- Distributed Redis cluster rate limiting (single-VPS in-memory or DB-backed limiter is sufficient)
