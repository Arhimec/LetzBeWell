---
stage: test
bolt: 013-wellbeing-assistant-chatbot
created: 2026-12-14T20:41:00Z
---

## Test Walkthrough: LetzBeWell "Ask Us" Wellbeing Assistant Chatbot

### Test Execution Summary

- **TypeScript (`npm run typecheck`)**: Passed (`0` errors)
- **ESLint (`npm run lint`)**: Passed (`0` errors)
- **Automated Test Suite (`npm run test:coverage`)**: Passed — **84 / 84 tests** across **23 test files** (`90.99%` overall statement/line coverage, `96.81%` function coverage; `chat-service.ts` `100%`, `safety.ts` `100%`, `gemini-client.ts` `99.01%`)
- **Production Build (`npm run build`)**: Passed (`38` routes including `/chat` and `/api/chat`)

### New & Updated Test Coverage

- ✅ `tests/unit/chat-assistant-domain.test.ts`:
  - Verified deterministic crisis guardrail intercepts self-harm/distress BEFORE any external LLM call and includes Luxembourg helplines (`45 45 45`, `116 111`, `112`).
  - Verified built-in grounded responder matches plural & singular visitor queries against live Programs, Events (with real remaining seats), Resources, and calming mindfulness exercises (also caught and fixed plural word-boundary regexes during testing).
  - Verified Gemini REST client sends `x-goog-api-key` header with grounded live site context, returns `mode: 'gemini'` on `200`, and falls back seamlessly to `mode: 'builtin'` on upstream errors.
  - Verified `ChatPageClient` SSR markup includes welcome text, live counts, `aria-live="polite"`, and Luxembourg helplines.
- ✅ `tests/integration/chat-api.test.ts`:
  - Verified `GET /api/chat` provider status & starter prompts, `POST /api/chat` `400` validation on empty messages, live SQLite-grounded `200` responses, crisis safety response, and `429 + Retry-After` IP rate limiting.
- ✅ `tests/unit/ui-shell-and-cms-renderer.test.ts` & `tests/unit/page-cms-domain.test.ts`:
  - Verified `'chat'` (`Ask Us`) appears in top-level navigation and is protected in `RESERVED_SLUGS`.
