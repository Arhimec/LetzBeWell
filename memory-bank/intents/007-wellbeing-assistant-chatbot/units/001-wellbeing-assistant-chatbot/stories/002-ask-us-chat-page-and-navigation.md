---
id: 002-ask-us-chat-page-and-navigation
unit: 001-wellbeing-assistant-chatbot
intent: 007-wellbeing-assistant-chatbot
status: complete
priority: must
created: 2026-12-14T20:35:00.000Z
assigned_bolt: 013-wellbeing-assistant-chatbot
implemented: true
---

# Story: 002-ask-us-chat-page-and-navigation

## User Story

**As a** public visitor on desktop or mobile  
**I want** an inviting, easy-to-use **"Ask Us"** (`/chat`) page linked right in the top menu bar  
**So that** I can chat with the LetzBeWell Assistant, click suggested topics, and jump straight to recommended programs, events, or resources  

## Acceptance Criteria

- [ ] **Given** the top menu bar and footer, **When** rendered, **Then** top-level items are `Home | About ▾ | What We Do ▾ | Resources | Ask Us | Contact` (+ custom pages), `'chat'` is reserved in `RESERVED_SLUGS`, and footer links to `/chat`
- [ ] **Given** a visitor visits `/chat`, **When** loaded, **Then** they see a warm welcome card, non-clinical disclaimer + Luxembourg helplines banner, starter prompt chips, interactive chat thread (`aria-live="polite"`), clickable recommended page links, and a **New Chat** reset control
- [ ] **Given** mobile viewports down to `320px`, **When** using `/chat`, **Then** there is zero horizontal overflow and all buttons/inputs meet `>= 44px` touch targets
