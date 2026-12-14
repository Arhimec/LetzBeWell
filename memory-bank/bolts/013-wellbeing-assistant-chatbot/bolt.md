---
id: 013-wellbeing-assistant-chatbot
unit: 001-wellbeing-assistant-chatbot
intent: 007-wellbeing-assistant-chatbot
type: simple-construction-bolt
status: complete
stories:
  - 001-grounded-gemini-chat-api-and-safety
  - 002-ask-us-chat-page-and-navigation
created: 2026-12-14T20:35:00.000Z
started: 2026-12-14T20:35:00.000Z
completed: "2026-12-14T20:41:21Z"
current_stage: null
stages_completed:
  - name: plan
    completed: 2026-12-14T20:34:00.000Z
    artifact: implementation-plan.md
  - name: implement
    completed: 2026-12-14T20:38:00.000Z
    artifact: implementation-walkthrough.md
  - name: test
    completed: 2026-12-14T20:41:00.000Z
    artifact: test-walkthrough.md
requires_bolts:
  - 006-letzbewell-web-platform-ui
  - 012-grouped-what-we-do-nav
enables_bolts: []
requires_units: []
blocks: false
complexity:
  avg_complexity: 2
  avg_uncertainty: 1
  max_dependencies: 2
  testing_scope: 2
---

# Bolt: 013-wellbeing-assistant-chatbot

## Overview

Build the dedicated **"Ask Us"** (`/chat`) chatbot page powered by Google Gemini AI grounded in live LetzBeWell SQLite content (with seamless built-in grounded fallback when `GEMINI_API_KEY` is not set), everyday wellbeing/mindfulness prompts, deterministic Luxembourg crisis helpline guardrails, and top-menu integration.

## Objective

Give LetzBeWell visitors an immediate, warm, safe conversational guide to discover programs, open events, projects, resources, and quick mindfulness exercises.

## Stories Included

- [x] **001-grounded-gemini-chat-api-and-safety**: Build grounded Gemini + fallback chat backend, live SQLite context, and crisis safety guardrail (Must)
- [x] **002-ask-us-chat-page-and-navigation**: Create responsive /chat ("Ask Us") page UI and integrate into top menu bar and footer (Must)

## Bolt Type

**Type**: Simple Construction Bolt  
**Definition**: `.specsmd/aidlc/templates/construction/bolt-types/simple-construction-bolt.md`

## Stages

- ✅ **1. plan**: Complete → `implementation-plan.md`
- ✅ **2. implement**: Complete → `implementation-walkthrough.md`
- ✅ **3. test**: Complete → `test-walkthrough.md`

## Dependencies

### Requires
- `006-letzbewell-web-platform-ui` (Warm Radiant Optimism shell & design tokens)
- `012-grouped-what-we-do-nav` (Latest top navigation model)

### Enables
- Live conversational Assistant page on Cloud Run (with optional `GEMINI_API_KEY` upgrade)

## Success Criteria

- [x] Deterministic crisis safety guardrail intercepts acute distress before any LLM call with Luxembourg helplines (`45 45 45`, `116 111`, `112`)
- [x] Gemini AI calls succeed when `GEMINI_API_KEY` is configured and fall back seamlessly to live SQLite-grounded built-in responses when unset or unavailable
- [x] `/chat` ("Ask Us") page renders cleanly in the top menu bar, footer, desktop, and `320px` mobile viewports
- [x] `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` pass with zero errors
