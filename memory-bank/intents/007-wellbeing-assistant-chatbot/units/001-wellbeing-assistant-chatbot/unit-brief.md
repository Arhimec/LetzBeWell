---
unit: 001-wellbeing-assistant-chatbot
intent: 007-wellbeing-assistant-chatbot
unit_type: full-stack
default_bolt_type: simple-construction-bolt
phase: inception
status: complete
created: 2026-12-14T20:35:00.000Z
updated: 2026-12-14T20:35:00.000Z
---

# Unit Brief: Wellbeing Assistant Chatbot (`001-wellbeing-assistant-chatbot`)

## Purpose

Deliver an interactive, grounded LetzBeWell Assistant at `/chat` ("Ask Us") powered by Google Gemini AI (`GEMINI_API_KEY`) with automatic built-in grounded fallback, live SQLite site context, everyday wellbeing prompts, and strict Luxembourg crisis-safety guardrails.

## Scope

### In Scope
- `src/modules/chat-assistant/` module (entities, crisis safety guardrail, Zod schemas, SQLite live knowledge loader, Gemini REST client, deterministic grounded fallback responder, orchestrating `ChatAssistantService`)
- `getGeminiConfig()` in `src/lib/env.ts` and `.env.example` documentation (`GEMINI_API_KEY`, `GEMINI_MODEL`)
- Rate-limited, CSRF-protected `POST /api/chat` and `GET /api/chat` routes
- Dedicated `/chat` server page (`src/app/chat/page.tsx`) and responsive warm-palette UI (`src/components/chat/ChatPageClient.tsx`)
- Navigation integration (`RESERVED_SLUGS`, `navigation.ts` "Ask Us", `SiteFooter.tsx`)
- Unit, security, and integration tests covering crisis guardrails, Gemini integration/fallback, rate limiting, and `/chat` UI rendering

### Out of Scope
- Persisting visitor chat transcripts to SQLite (conversations stay privacy-first in browser memory only)
- Clinical/medical diagnosis or user accounts for visitors

---

## Story Summary

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| `001-grounded-gemini-chat-api-and-safety` | Build grounded Gemini + fallback chat backend, live SQLite context, and crisis safety guardrail | Must | Planned |
| `002-ask-us-chat-page-and-navigation` | Create responsive /chat ("Ask Us") page UI and integrate into top menu bar and footer | Must | Planned |
