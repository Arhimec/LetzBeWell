# Data Stack

## Overview

Self-hosted relational persistence using SQLite in WAL mode with Drizzle ORM for type-safe SQL queries, schema migrations, and atomic transactions on a single Linux VPS.

## Database

**SQLite (WAL mode)**

Ideal for a single-VPS nonprofit web platform:
- Zero separate database daemon to monitor or tune; minimal memory overhead (< 100 MB).
- Supports `PRAGMA journal_mode = WAL`, `PRAGMA foreign_keys = ON`, and `PRAGMA busy_timeout = 5000` for high read concurrency and reliable write locking.
- Supports atomic conditional updates (`UPDATE events SET seats_reserved = seats_reserved + ? WHERE id = ? AND seats_reserved + ? <= max_capacity`) inside immediate transactions, guaranteeing `0%` event overbooking.
- Effortless backups (atomic SQLite backup / volume snapshot alongside uploaded media).

## ORM / Database Client

**Drizzle ORM** (with `better-sqlite3` or `node:sqlite` driver)

- TypeScript-first schema definitions with zero heavy native query engine binaries.
- Generates clean, version-controlled SQL migrations (`drizzle-kit`).
- Transparent SQL control for atomic capacity updates, transactional section reordering, and fast relational queries.

## Decision Relationships

- Pairs directly with TypeScript (`tech-stack.md`) and `zod` for end-to-end type safety from database rows to API responses.
- Eliminates Docker-only local dev dependencies so integration and concurrency tests run instantaneously on any developer machine or CI runner.
