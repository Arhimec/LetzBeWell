---
stage: plan
bolt: 013-wellbeing-assistant-chatbot
created: 2026-12-14T20:35:00Z
---

## Implementation Plan: LetzBeWell "Ask Us" Wellbeing Assistant Chatbot

### Objective

Create a dedicated **"Ask Us"** (`/chat`) chatbot page integrated into LetzBeWell's top menu bar (`Home | About ▾ | What We Do ▾ | Resources | Ask Us | Contact`), backed by a rate-limited, safety-first `/api/chat` service that uses **Google Gemini AI** (`GEMINI_API_KEY`) grounded in live SQLite site data and automatically falls back to a rich built-in grounded responder whenever no API key is configured or Gemini is unavailable.

### Deliverables

- **Environment & Reserved Route Config (`src/lib/env.ts`, `.env.example`, `src/modules/page-cms/domain/slug.ts`)**:
  - Add `getGeminiConfig()` reading optional `GEMINI_API_KEY` and `GEMINI_MODEL` (default `gemini-2.5-flash`).
  - Document `GEMINI_API_KEY` and `GEMINI_MODEL` in `.env.example`.
  - Add `'chat'` to `RESERVED_SLUGS` in `slug.ts` to protect `/chat` from CMS slug collisions.

- **Chat Assistant Module (`src/modules/chat-assistant/`)**:
  - `domain/entities.ts`: Pure types (`ChatHistoryMessage`, `ChatRecommendedLink`, `ChatReplyDTO`, `ChatReplyMode`, `SiteKnowledgeSnapshot`) and `STARTER_PROMPTS` (client-safe).
  - `domain/safety.ts`: Deterministic crisis/distress detector (`detectCrisisSupportNeeded`) returning a warm non-clinical support reply with real Luxembourg helplines (**SOS Détresse** `45 45 45`, **Kanner-Jugendtelefon / KJT** `116 111`, **Emergency Services** `112`) and `/contact` link before any LLM call.
  - `application/schemas.ts`: Zod validation (`chatRequestSchema`: `message` 1–1200 chars, optional `history` up to 12 prior turns).
  - `application/knowledge-loader.ts`: Reads live seeded/edited Programs, upcoming Events (with remaining seats), Projects, Resources, and About/Team summaries from SQLite via existing services so answers always reflect current live content.
  - `application/fallback-responder.ts`: Intelligent grounded responder answering questions about kids/caregiver/workplace/community programs, upcoming events & open seats, educational resources, projects, About/Team, contact info, and gentle everyday breathing/grounding/mindfulness exercises — returning relevant clickable internal links and contextual follow-up prompt suggestions.
  - `application/gemini-client.ts`: Clean server-side `fetch` client for Gemini `generateContent` using `x-goog-api-key` header, 12-second timeout, grounded system instructions (citing only live site facts, gentle non-clinical tone, no medical diagnoses, Luxembourg helplines awareness), with injectable fetch for unit testing.
  - `application/chat-service.ts` & `index.ts`: Orchestrates validation → safety check → live knowledge snapshot → Gemini (if configured) with graceful fallback → matched internal links & follow-up chips.

- **Public Rate-Limited API Route (`src/app/api/chat/route.ts`)**:
  - `GET /api/chat`: Returns `{ provider: 'gemini' | 'builtin', starterPrompts }` (never reveals secrets).
  - `POST /api/chat`: Verifies CSRF origin, enforces IP rate limiting (`20` requests / `10` minutes per IP via `getSharedRateLimiter()`), validates body, and returns `{ reply: ChatReplyDTO }`.

- **Dedicated "Ask Us" (`/chat`) Page & Navigation (`src/app/chat/page.tsx`, `src/components/chat/ChatPageClient.tsx`, `src/components/shell/navigation.ts`, `src/components/shell/SiteFooter.tsx`)**:
  - Add `{ key: 'chat', href: '/chat', label: 'Ask Us' }` between `Resources` and `Contact` in `navigation.ts` and add **Ask Us** under *Get Involved* in `SiteFooter.tsx`.
  - Build `src/app/chat/page.tsx` (SSR metadata + initial provider mode + live quick stats) and `ChatPageClient.tsx`:
    - Warm hero intro + clear non-clinical wellbeing notice & Luxembourg helplines bar.
    - Accessible chat transcript (`aria-live="polite"`) with user/assistant bubbles, typing animation, clickable **Recommended Pages** cards under replies, 1-click starter & follow-up prompt chips, **New Chat** reset button, and responsive composer (`>= 44px` touch targets, Enter to send, Shift+Enter newline, character counter).

### Verification Plan

- **Unit & Security Tests (`tests/unit/chat-assistant-domain.test.ts`, `tests/integration/chat-api.test.ts`)**:
  - Verify crisis safety guardrail triggers before LLM calls and includes `45 45 45`, `116 111`, and `112`.
  - Verify grounded built-in responder recommends live SQLite Programs, Events, Resources, Projects, and mindfulness exercises accurately.
  - Verify Gemini client passes `x-goog-api-key` header + grounded context, handles mocked Gemini `200` replies (`mode: 'gemini'`), and falls back gracefully to `mode: 'builtin'` on Gemini HTTP 500 / network failure.
  - Verify `POST /api/chat` input validation (`400`) and IP rate limiting (`429 + Retry-After`).
  - Update navigation & slug tests in `tests/unit/ui-shell-and-cms-renderer.test.ts` and `tests/unit/page-cms-domain.test.ts` for `/chat` ("Ask Us").
- **Full Quality Gates**: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` with zero errors.
