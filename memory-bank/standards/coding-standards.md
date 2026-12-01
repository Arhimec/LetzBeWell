# Coding Standards

## Overview

Practical, strict TypeScript conventions optimized for clean domain boundaries, strong security defaults, and high-confidence automated testing across all LetzBeWell units.

## Code Formatting

**Tool**: Prettier  
**Key Settings**:
- `semi: true`
- `singleQuote: true`
- `tabWidth: 2`
- `trailingComma: 'es5'`
- `printWidth: 100`

**Enforcement**: Run via `npm run format` / CI checks before bolt completion.

## Linting

**Tool**: ESLint  
**Base Config**: `next/core-web-vitals`, `next/typescript`, `@typescript-eslint/recommended`  
**Strictness**: Strict

**Key Rules**:
- `strict: true` in `tsconfig.json` — catch null/type issues at compile time.
- `@typescript-eslint/no-explicit-any: error` — use `unknown` + Zod validation instead of `any`.
- `@typescript-eslint/no-unused-vars: error` (allow `_`-prefixed intentional ignores).
- No `dangerouslySetInnerHTML` unless fed strictly server-sanitized HTML from the centralized sanitizer utility.

## Naming Conventions

| Element | Convention | Example |
|---------|------------|---------|
| Variables & Functions | `camelCase` | `registerForEvent`, `seatsRemaining` |
| Classes, Types, Interfaces | `PascalCase` | `EventRegistration`, `PageSection` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_IMAGE_BYTES`, `SESSION_COOKIE_NAME` |
| React Components | `PascalCase` | `SectionEditorModal`, `EventCard` |
| React Hooks | `camelCase` with `use` | `useEditorSession`, `useInquiryBasket` |
| Database Tables & Columns | `snake_case` | `page_sections`, `seats_reserved` |

**File Naming**:
- React Components: `PascalCase.tsx` (e.g., `EventCard.tsx`)
- Domain modules, services, utilities: `kebab-case.ts` (e.g., `session-service.ts`, `html-sanitizer.ts`)
- Tests: co-located `*.test.ts` or `tests/**/*.test.ts`

## File Organization

**Pattern**: Domain-Modular (aligned with AI-DLC Units)

```text
src/
  app/                      # Next.js App Router pages & /api/** route handlers
  db/                       # Drizzle schema, client, migrations, seed scripts
  modules/
    auth-media/             # Unit 001: Auth, sessions, guards, rate limiter, VPS media storage
    page-cms/               # Unit 002: Pages, sections, reordering, HTML sanitization
    events-programs/        # Unit 003: Events, atomic RSVP, SMTP email, programs, inquiries, contact
    resources-showcase/     # Unit 004: Articles, files, links, pictures, projects & galleries
  components/               # Unit 005: Brand shell, dynamic CMS blocks, inline editor, feature UIs
  lib/                      # Shared error classes, logger, env config
```

## Testing Strategy

**Framework**: Vitest (unit & integration tests against isolated temp SQLite databases)  
**Coverage Target**: > 80% on domain logic & API handlers; 100% on security/capacity invariants

| Type | Tool | When to Use |
|------|------|-------------|
| Unit Tests | Vitest | Domain validation, slugifying, HTML sanitization, MIME/magic-byte checks |
| Integration Tests | Vitest + isolated SQLite DB | Auth flows, CMS CRUD/reorder, concurrent RSVP overbooking prevention, SMTP mocks |
| UI / E2E | Vitest / Playwright | Critical visitor and Editor flows |

**Conventions**:
- Structure tests with Arrange-Act-Assert (`describe` / `it`).
- Never depend on external network/SMTP in tests (inject/mock mail transport).

## Error Handling

**Pattern**: Typed domain errors (`AppError` subclasses: `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `RateLimitError`, `PayloadTooLargeError`) caught by a shared API error handler.

**API Error Response Format**:
```json
{
  "error": {
    "code": "EVENT_FULL",
    "message": "Not enough seats remaining for this event.",
    "details": {}
  }
}
```

## Logging

**Tool**: `pino`  
**Format**: Structured JSON in production; readable output in dev.

| Level | Usage |
|-------|-------|
| `error` | Unhandled exceptions, SMTP delivery failures, storage I/O failures |
| `warn` | Rate-limit triggers, rejected spoofed uploads, invalid CSRF origin |
| `info` | Auth login/logout events, page/event mutations, RSVPs & inquiries |
| `debug` | Detailed diagnostics (disabled in production) |

**Rules**:
- **Always log**: Auth events, email delivery status, unhandled errors with request path.
- **Never log**: Passwords, session cookie tokens, `SMTP_PASS`, or full raw PII payloads.
