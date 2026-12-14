---
intent: 007-wellbeing-assistant-chatbot
phase: inception
status: units-defined
created: 2026-12-14T20:35:00Z
updated: 2026-12-14T20:35:00Z
---

# Units: LetzBeWell "Ask Us" Chatbot (`007-wellbeing-assistant-chatbot`)

## Overview

Single cohesive full-stack unit delivering the grounded Gemini + built-in fallback chat service, safety guardrail, `/api/chat` API route, dedicated `/chat` page UI, and top navigation integration.

## Requirement-to-Unit Mapping

- **FR-1** (Grounded Gemini AI + Built-In Fallback Backend) → `001-wellbeing-assistant-chatbot`
- **FR-2** (Non-Clinical & Luxembourg Crisis Safety Guardrail) → `001-wellbeing-assistant-chatbot`
- **FR-3** (Dedicated "Ask Us" `/chat` Page & Navigation Integration) → `001-wellbeing-assistant-chatbot`

---

## Units List

| Unit | Type | Default Bolt Type | Assigned FRs | Stories | Priority |
|------|------|-------------------|--------------|---------|----------|
| `001-wellbeing-assistant-chatbot` | full-stack | `simple-construction-bolt` | FR-1, FR-2, FR-3 | 2 | Must |
