---
bolt: 001-auth-and-media
created: 2026-12-01T19:58:30Z
status: accepted
superseded_by: null
---

# ADR-001: DB-Backed Session Cookies with Same-Origin CSRF Guard

## Context

LetzBeWell requires authentication exclusively for a single nonprofit staff role (`Editor`) so editors can autonomously manage pages, sections, events, programs, projects, and resources on a self-hosted Linux VPS. Public visitors never log in. We need an authentication mechanism that supports immediate session revocation on logout, works cleanly with Next.js App Router SSR and API routes, avoids paid SaaS lock-in, and eliminates the prototype's hardcoded client-side credentials.

## Decision

Implement custom database-backed opaque session tokens stored in `HttpOnly`, `SameSite=Lax` (`Secure` in production HTTPS) cookies (`lbw_session`), backed by `bcryptjs` (cost 12) password hashes and a reusable same-origin CSRF guard (`verifyCsrfOrigin`) on all state-changing HTTP routes.

## Rationale

For a single-VPS full-stack monolith with a small set of Editor accounts, server-side SQLite session lookups take < 1 ms and provide immediate, deterministic logout/revocation without token blacklists or third-party auth fees. Storing only `SHA-256(rawToken)` in `editor_sessions` ensures a leaked database backup cannot be used to hijack active sessions.

### Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|--------------|
| Stateless JWT in cookies/localStorage | No DB lookup per request | Cannot revoke immediately on logout without a revocation list; `localStorage` is XSS-readable | Immediate logout and simplicity outweigh negligible DB lookup cost on SQLite WAL |
| Third-party Auth SaaS (Clerk / Auth0) | Pre-built login UI, MFA out of box | External dependency, recurring cost, visitor data leaves org VPS | Unnecessary complexity and vendor lock-in for a single self-hosted Editor role |
| NextAuth.js / Auth.js | Popular Next.js ecosystem | Heavy abstraction and credentials-provider caveats for simple DB sessions | ~100 lines of audited Drizzle + `bcryptjs` session code is simpler, clearer, and fully testable |

## Consequences

### Positive
- Instant session revocation on logout from any page (header or footer).
- Zero external SaaS dependencies or recurring costs; works completely offline/self-hosted.
- Simple reusable `requireEditor` and `verifyCsrfOrigin` helpers shared across Units `002`, `003`, and `004`.

### Negative
- Requires a lightweight SQLite lookup on authenticated requests and periodic cleanup of expired `editor_sessions` rows.
- Future features like password-reset emails or MFA will be implemented explicitly if later requested.

### Risks
- **Brute-force login attempts**: Mitigated via scoped IP rate limiting (`10 attempts / 15 min`) and dummy `bcryptjs` verification for unknown emails.
- **Misconfigured HTTPS cookie flag on VPS**: Mitigated via `COOKIE_SECURE` environment override alongside `NODE_ENV=production`.

## Related

- **Stories**: `001-editor-login-and-session`, `002-auth-guard-and-rate-limiting`
- **Standards**: [tech-stack.md](file:///Users/vladimirvechiu/Antigravity/LetzBeWell/memory-bank/standards/tech-stack.md)
- **Previous ADRs**: None
