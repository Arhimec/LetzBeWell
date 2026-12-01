---
id: 005-program-shop-and-inquiry-ui
unit: 005-letzbewell-web-platform-ui
intent: 001-letzbewell-web-platform
status: complete
priority: must
created: 2026-12-01T19:36:00.000Z
assigned_bolt: 007-letzbewell-web-platform-ui
implemented: true
---

# Story: 005-program-shop-and-inquiry-ui

## User Story

**As a** parent, community organizer, or company representative  
**I want** to browse LetzBeWell programs by beneficiary group, add interesting programs to an inquiry basket, and submit a single inquiry request  
**So that** I can shop for the right wellbeing programs and get tailored details from LetzBeWell without online checkout friction  

## Acceptance Criteria

- [ ] **Given** a visitor opens `/programs` (also linked from the Home pillars), **When** selecting `Kids`, `Parents & Caregivers`, `Workplaces`, or `Community`, **Then** programs for that group display with full description, target audience, outcomes, and an `Add to Inquiry` / `Selected ✓` toggle button
- [ ] **Given** a visitor selects 1 or more programs, **When** viewing the floating/sticky Inquiry Basket bar, **Then** they see the selected program count, can remove individual programs, and can open the Program Inquiry Form pre-populated with all selected programs
- [ ] **Given** a visitor submits the inquiry form (name, email, optional phone/organization/group size, message), **When** `POST /api/program-inquiries` succeeds, **Then** the inquiry basket clears and a confirmation state informs them an email receipt has been sent
- [ ] **Given** an authenticated Editor is on `/programs`, **When** logged in, **Then** they can Add Program, Edit Program, Delete Program (with confirmation), and open `View Inquiries` to inspect submitted visitor inquiries

## Technical Notes

- Explicitly avoid credit card or payment UI — keep button labels friendly and clear (`Add to Inquiry`, `Send Program Inquiry`).
- Persist the visitor's inquiry basket in `sessionStorage` so navigating across beneficiary tabs or pages keeps their selections intact.

## Dependencies

### Requires
- `001-design-system-and-adaptive-shell`
- `003-events-and-programs` (`004-program-catalog-crud`, `005-program-inquiry-submission`)

### Enables
- End-to-end program shopping via inquiry

## Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Visitor opens inquiry form with 0 programs selected | Prompts them to pick at least one program from the catalog |
| Visitor clicks "Inquire Now" on a single program card | Adds that program to the inquiry list and opens the inquiry form immediately |

## Out of Scope

- Online checkout, Stripe, or automated PDF quote generation
