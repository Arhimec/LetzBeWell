# Tech Stack

## Overview

A self-hosted, low-ops full-stack TypeScript web application built with Next.js (App Router), Tailwind CSS, and SQLite/Drizzle ORM, designed to run cleanly on a single organization-owned Linux VPS with zero mandatory third-party SaaS dependencies.

## Languages

**TypeScript** (`strict: true`)

Provides end-to-end type safety across database schemas, REST API handlers, Zod validation schemas, and React components, preventing integration bugs between backend domain modules and the visual CMS UI.

## Framework

**Next.js (App Router, `output: 'standalone'`) + Tailwind CSS**

Unifies frontend SSR/routing and backend API route handlers in a single deployable server process:
- Fast server-rendered pages and strong SEO for LetzBeWell's public nonprofit site (LCP < 2.0s on mobile).
- Compiled/purged production Tailwind CSS (< 100 KB gzipped) matching the prototype's *"Warm Radiant Optimism"* design tokens directly.
- Zero cross-origin complexity between API endpoints and UI.

## Authentication

**Custom Lightweight Session Authentication (`bcryptjs` + DB-backed `HttpOnly` Cookie Sessions)**

Matches the single-role (`Editor`) requirement with zero external auth SaaS vendor lock-in:
- Passwords hashed with `bcryptjs` (cost factor 12) or Argon2id.
- Random cryptographically secure session tokens stored hashed (`SHA-256`) in SQLite with `HttpOnly`, `SameSite=Lax`, and `Secure` (in production HTTPS) cookies.
- CLI/seed bootstrap script creates the initial Editor account from environment variables.

## Supporting Core Libraries

- **Input Validation**: `zod`
- **HTML Sanitization**: `sanitize-html` (strict allowlist against stored XSS in CMS blocks & educational articles)
- **Transactional Email**: `nodemailer` (configurable SMTP via environment variables)
- **Logging**: `pino` (structured JSON logs)

## Infrastructure & Deployment

**Single Linux VPS (Docker Compose + Caddy auto-HTTPS, plus direct Node/systemd support)**

- Runs comfortably within ≤ 2 vCPU / 2 GB RAM.
- Mounts persistent volumes for the SQLite database file (`DATA_DIR`) and uploaded media files (`UPLOAD_DIR`) outside executable application paths.
- Backups are simple file-level snapshots of `DATA_DIR` and `UPLOAD_DIR`.

## Package Manager

**`npm`**

Pre-installed locally (`npm 11+`, `node 25+`) and universally available on Linux VPS environments without extra package manager bootstrapping.

## Decision Relationships

- TypeScript + Next.js App Router + Drizzle ORM share a single type-safe toolchain and single VPS container/process.
- Custom DB-backed session auth removes third-party auth fees/lock-in and keeps all user data self-hosted on the organization's VPS.
