---
stage: implement
bolt: 013-wellbeing-assistant-chatbot
created: 2026-12-14T20:38:00Z
---

## Implementation Walkthrough: LetzBeWell "Ask Us" Wellbeing Assistant Chatbot

### Summary

Created a dedicated **"Ask Us"** (`/chat`) interactive chatbot page integrated into the top menu bar (`Home | About ▾ | What We Do ▾ | Resources | Ask Us | Contact`) and footer, powered by Google Gemini AI (`GEMINI_API_KEY`) grounded in live LetzBeWell SQLite data with automatic built-in grounded fallback, everyday mindfulness prompts, IP rate limiting, and a deterministic Luxembourg crisis helpline safety guardrail.

### Files Created & Modified

- ✅ `src/lib/env.ts` & `.env.example`: Added `getGeminiConfig()` reading optional `GEMINI_API_KEY` and `GEMINI_MODEL` (`gemini-2.5-flash` default) and documented the variables.
- ✅ `src/modules/page-cms/domain/slug.ts`: Added `chat` to `RESERVED_SLUGS` to prevent CMS page route collisions.
- ✅ `src/modules/auth-media/domain/repositories.ts` & `src/modules/auth-media/infrastructure/memory-rate-limiter.ts`: Added `chat` rate-limit scope (`25` requests per `10` minutes per IP).
- ✅ `src/modules/chat-assistant/domain/entities.ts` & `src/modules/chat-assistant/domain/safety.ts`: Defined client-safe chat entities, starter prompts, Luxembourg crisis helplines, and deterministic pre-LLM crisis detection guardrail.
- ✅ `src/modules/chat-assistant/application/schemas.ts`, `knowledge-loader.ts`, `fallback-responder.ts`, `gemini-client.ts`, `chat-service.ts`, & `src/modules/chat-assistant/index.ts`: Implemented live SQLite knowledge grounding, Gemini REST client (`x-goog-api-key` header + 12s timeout), deterministic grounded fallback with mindfulness exercises and recommended page links, and orchestrating service.
- ✅ `src/app/api/chat/route.ts`: Added public `GET` status endpoint and CSRF-verified, IP rate-limited `POST` chat endpoint.
- ✅ `src/app/chat/page.tsx` & `src/components/chat/ChatPageClient.tsx`: Built the warm-design-system `/chat` page with safe inline formatting, starter & follow-up chips, clickable recommended page cards, `aria-live="polite"` transcript, **New Chat** reset, and non-clinical safety + Luxembourg helplines notice.
- ✅ `src/components/shell/navigation.ts` & `src/components/shell/SiteFooter.tsx`: Added **Ask Us** (`/chat`) to the top menu bar and footer navigation.
