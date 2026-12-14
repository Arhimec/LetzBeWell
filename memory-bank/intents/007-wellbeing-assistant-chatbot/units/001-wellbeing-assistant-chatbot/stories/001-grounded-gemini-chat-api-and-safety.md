---
id: 001-grounded-gemini-chat-api-and-safety
unit: 001-wellbeing-assistant-chatbot
intent: 007-wellbeing-assistant-chatbot
status: complete
priority: must
created: 2026-12-14T20:35:00.000Z
assigned_bolt: 013-wellbeing-assistant-chatbot
implemented: true
---

# Story: 001-grounded-gemini-chat-api-and-safety

## User Story

**As a** public visitor seeking LetzBeWell programs, upcoming events, resources, or a gentle mindfulness exercise  
**I want** an intelligent, safe assistant API grounded in LetzBeWell's live data  
**So that** I receive accurate, helpful answers immediately whether or not Gemini is configured, and clear crisis helplines if I'm in urgent distress  

## Acceptance Criteria

- [ ] **Given** `POST /api/chat` receives a crisis/self-harm message, **When** processed, **Then** the server intercepts it before calling any external LLM and returns `mode: 'safety'` with Luxembourg helplines (`45 45 45`, `116 111`, `112`)
- [ ] **Given** `GEMINI_API_KEY` is unset (or Gemini fails), **When** a visitor asks about kids programs, upcoming events, resources, projects, or breathing exercises, **Then** `POST /api/chat` returns `200` (`mode: 'builtin'`) with real grounded items from SQLite and clickable internal links
- [ ] **Given** `GEMINI_API_KEY` is set and Gemini responds, **When** a visitor sends a message, **Then** `POST /api/chat` passes live site context + conversation history to Gemini using `x-goog-api-key` header and returns `mode: 'gemini'`
- [ ] **Given** invalid payloads or excessive requests from one IP, **When** sent to `POST /api/chat`, **Then** the API returns `400` or `429` with `Retry-After`
