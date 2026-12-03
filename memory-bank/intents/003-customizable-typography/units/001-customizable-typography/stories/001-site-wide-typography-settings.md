---
id: 001-site-wide-typography-settings
unit: 001-customizable-typography
intent: 003-customizable-typography
status: complete
priority: must
created: 2026-12-03T19:52:00.000Z
assigned_bolt: 009-customizable-typography
implemented: true
---

# Story: 001-site-wide-typography-settings

## User Story

**As an** authenticated Editor  
**I want** a **Fonts & Colors** settings dialog to choose the site-wide heading font, body font, text size scale, heading color, and body color (or reset to defaults)  
**So that** I can adjust the typography across the entire LetzBeWell website live without developer assistance  

## Acceptance Criteria

- [ ] **Given** `src/app/layout.tsx`, **When** rendered, **Then** all 8 curated Google Fonts are self-hosted via `next/font/google` and active site typography CSS variables are injected server-side onto `<html>`
- [ ] **Given** an authenticated Editor opens **Fonts & Colors** from the Editor bar or footer, **When** they change font family, size scale, or heading/body color and click **Save Live**, **Then** `PUT /api/site-settings/typography` persists to SQLite and updates the live site immediately
- [ ] **Given** an authenticated Editor clicks **Reset to Defaults**, **When** confirmed, **Then** `DELETE /api/site-settings/typography` restores brand defaults cleanly
- [ ] **Given** an unauthenticated request to `PUT` or `DELETE /api/site-settings/typography`, **When** sent, **Then** the API returns HTTP `401` and invalid font IDs or malformed colors return HTTP `400`
