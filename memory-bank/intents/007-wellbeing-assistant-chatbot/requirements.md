---
intent: 007-wellbeing-assistant-chatbot
phase: inception
status: complete
created: 2026-12-14T20:35:00.000Z
updated: 2026-12-14T20:35:00.000Z
---

# Requirements: LetzBeWell "Ask Us" Wellbeing Assistant Chatbot Page

## Intent Overview

Add a dedicated **"Ask Us"** (`/chat`) interactive chatbot page to LetzBeWell's top menu bar (`Home | About ▾ | What We Do ▾ | Resources | Ask Us | Contact`), powered by **Google Gemini AI** (`GEMINI_API_KEY` on Cloud Run) grounded in LetzBeWell's live SQLite content (Programs, Events with live seats, Projects, Resources, About & Team) with an automatic **built-in grounded fallback** whenever no API key is configured or Gemini is unreachable. The assistant helps visitors discover offerings, provides gentle everyday mindfulness/breathing prompts, and enforces a strict server-side non-clinical & Luxembourg crisis helpline safety guardrail.

## Functional Requirements

### FR-1: Grounded Gemini AI + Built-In Fallback Chat Backend (`/api/chat`)
- **Description**: Provide a rate-limited, CSRF-checked `POST /api/chat` endpoint and `GET /api/chat` metadata endpoint backed by a modular `chat-assistant` service.
- **Acceptance Criteria**:
  - Loads live LetzBeWell Programs, upcoming Events (with real remaining seats), Projects, Resources, and About/Team summaries from SQLite so answers stay accurate as Editors update the site.
  - When `GEMINI_API_KEY` is configured on the server, calls Gemini (`gemini-2.5-flash` by default via `x-goog-api-key` header, 12s timeout) with grounded system instructions and conversation history (up to 12 turns).
  - When `GEMINI_API_KEY` is absent or Gemini errors/times out, seamlessly falls back to a deterministic grounded responder that still recommends real live Programs, Events, Resources, Projects, and gentle breathing/grounding exercises.
  - Enforces IP rate limiting (`429 + Retry-After`), strict Zod input validation (`400` on empty/oversized messages), and never exposes API keys to the client.
- **Priority**: Must

### FR-2: Non-Clinical & Luxembourg Crisis Safety Guardrail
- **Description**: Protect visitors with deterministic server-side crisis detection and clear non-clinical boundaries.
- **Acceptance Criteria**:
  - Messages expressing acute distress, self-harm, or emergency danger are intercepted server-side before any LLM call and receive a warm, supportive message featuring **Luxembourg crisis helplines** (**SOS Détresse** `45 45 45`, **Kanner-Jugendtelefon (KJT)** `116 111`, **Emergency Services** `112`).
  - The `/chat` page clearly states that the assistant offers educational guidance and everyday wellbeing prompts—not medical or clinical therapy.
- **Priority**: Must

### FR-3: Dedicated "Ask Us" (`/chat`) Page & Navigation Integration
- **Description**: Build an accessible, warm-design-system chat interface at `/chat` and integrate it into navigation and reserved slugs.
- **Acceptance Criteria**:
  - Top menu bar displays **`Home | About ▾ | What We Do ▾ | Resources | Ask Us | Contact`** (+ any custom CMS pages); footer *Get Involved* includes **Ask Us**.
  - `'chat'` is added to `RESERVED_SLUGS` so CMS pages cannot collide with `/chat`.
  - `/chat` renders starter prompt chips, live message thread (`aria-live="polite"`), clickable recommended page links beneath assistant replies, contextual follow-up chips, typing indicator, **New Chat** reset, and responsive `>= 44px` touch controls with zero horizontal overflow down to `320px`.
- **Priority**: Must
