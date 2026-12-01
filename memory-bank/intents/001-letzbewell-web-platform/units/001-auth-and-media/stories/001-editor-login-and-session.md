---
id: 001-editor-login-and-session
unit: 001-auth-and-media
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:34:00.000Z
assigned_bolt: 001-auth-and-media
implemented: true
---

# Story: 001-editor-login-and-session

## User Story

**As an** Editor  
**I want** to sign in with my email and password and stay signed in across page refreshes until I log out  
**So that** I can safely manage website pages and content without needing a website administrator  

## Acceptance Criteria

- [ ] **Given** a valid Editor account exists, **When** I POST valid email and password to the login endpoint, **Then** the server verifies the password hash (Argon2id/bcrypt cost ≥ 12), creates a server-side session, sets an `HttpOnly`, `SameSite=Lax` (`Secure` in HTTPS) cookie, and returns the Editor profile without password hash
- [ ] **Given** invalid email or password, **When** I submit login, **Then** the server returns HTTP `401` with a generic error message (`Invalid email or password`) without revealing whether the email exists
- [ ] **Given** I have an active session cookie, **When** I call the session status endpoint after reloading the browser, **Then** the server returns authenticated Editor metadata
- [ ] **Given** I am signed in, **When** I POST to the logout endpoint, **Then** the server deletes/invalidates the session record and clears the session cookie
- [ ] **Given** a fresh VPS installation, **When** an operator runs the initial Editor bootstrap/seed CLI command with env credentials, **Then** an initial `Editor` account is created idempotently with zero plaintext credentials embedded in client bundles

## Technical Notes

- Single role (`Editor`) only — no separate `Admin` role or multi-tier RBAC.
- Session tokens stored hashed in the database (`token_hash`) with configurable expiry (e.g., 7 days).

## Dependencies

### Requires
- None (foundational story)

### Enables
- `002-auth-guard-and-rate-limiting`
- All Editor write/delete endpoints across units `002`–`005`

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Expired session cookie | Treated as unauthenticated (`401` on protected routes, `authenticated: false` on status) |
| Duplicate bootstrap run for same email | Idempotent no-op or clean update without duplicate DB rows |
| Extra whitespace or mixed case in email | Trimmed and lowercased before lookup |

## Out of Scope

- Public visitor accounts or social OAuth login
- Separate Admin role management
