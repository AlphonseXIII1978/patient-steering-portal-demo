# Project 8 — Patient Steering Portal

EB Health Benefits member portal focused on **care navigation** (Sanitas-style journey), not insurance-first UX. Built from Project 6 patterns without modifying Project 6.

## Structure

```
Project_8_patient_steering/
├── reference-data/              # Copied from Project_6 (domain corpus; patient content TBD)
├── patient-steering-portal/   # React + Vite app (new routes & pages)
├── assets/                      # Reference slides (Sanitas journey)
└── start-portal.sh
```

## Quick start

```bash
./start-portal.sh
# or from this folder (Project_8_patient_steering):
npm run start
# or
cd patient-steering-portal && npm install && npm run start
```

If you see `ENOENT ... package.json`, you are in the wrong directory — use the repo root above or `patient-steering-portal/`.

Open **http://localhost:5175** (port **5175** avoids conflict with Project 8 original on **5174** and Project 6 on **5173**).

| Project | Package name | Dev port | Preview port |
|---------|--------------|----------|--------------|
| Project 6 | `employee-portal-ai` | 5173 | 4173 |
| Project 8 (original) | `patient-steering-portal` | 5174 | 4174 |
| Project 8-2 (this repo) | `patient-steering-portal` | **5175** | **4175** |

Locale storage key: `eb-patient-steering-locale` (separate from Project 6’s `eb-portal-locale`).

## Copy manifest (from Project 6)

Read-only source: `/Users/takumi/Desktop/My_Cursor/Project_6`. Nothing in Project 6 was modified.

| Copied | Notes |
|--------|--------|
| `reference-data/` | Full tree — products, claims, faq, policies, chat-operational, etc. |
| `patient-steering-portal/` base | `package.json` (renamed), Vite/TS/ESLint, `index.html`, `public/`, `App.css`, `index.css` |
| `src/context/PortalContext.tsx` | i18n + future chat hooks |
| `src/lib/i18n/` | `translate`, `localeHelpers`, `types` — **new** slim `translations.ts` (not 54-scenario copy) |
| `src/components/ui/PageHeader.tsx` | Shared page chrome |
| **Excluded** | Old pages, Chatbot, `chatEngine`, ProfileContext, dashboard tiles, `node_modules`, `dist`, `scripts/` |

## Customer journey (target)

Inspired by Sanitas 2026 slides in `assets/`:

1. **Symptom checker** → 2. **Diagnosis & specialty recommendation** → 3. **Appointment booking** (Doctolib-style steering to preferred providers)  
Post-visit: follow-up / authorization / claims remain **secondary** (Account & future modules).

## Conversational platform (AI-first, mobile-first)

**Single-column layout** + **guided care flow** in the assistant sheet. The chat does **not** accumulate a long history: only the **current turn** (one assistant card + optional last user line) is shown, with a fixed **3-step progress strip** (Symptom check → Recommendation → Booking).

The assistant follows **Sanitas order**: (1) symptom check → (2) care recommendation → (3) booking. Opening chat always starts at **welcome / step 1** — stored triage does not skip symptoms. The progress strip is **clickable**; steps 2–3 unlock only after the previous step. Logic: `src/lib/careJourneyFlow.ts`.

### Assistant — three-category hub

The assistant opens on a **three-category hub** (the app itself stays patient-steering-first; insurance lives in lower layers but the chat covers all three):

1. **App navigation & care steering** — symptom check, 24h teleconsult, specialist booking, follow-up & pre-authorizations, map, appointments. Surfaces a **follow-up nudge** when actions are pending.
2. **My contract & insurance** — plan summary, coverage Q&A, claims, pre-auth, top-up (benefits engine, `src/lib/benefitsChatEngine.ts`).
3. **Health system questions** — sector 1/2 fees, médecin traitant pathway, teleconsultation rules, ER vs GP, EHIC, 100% Santé, generics, screenings (`src/lib/healthMarketEngine.ts` + `reference-data/faq/health-market-faq.json`).

Free text is routed by `classifyAssistantIntent` (`src/lib/chatOrchestrator.ts`): navigation verbs → journey actions, contract words → benefits engine, system words → health market engine. While inside a category submenu, free text stays in that category first.

| Piece | Location |
|-------|----------|
| Guided flow + 3-category hub | `src/lib/careJourneyFlow.ts` (`assistant_hub`, `hub_navigation`, `hub_insurance`, `hub_market`) |
| Intent classifier + ancillary topics | `src/lib/chatOrchestrator.ts` (`classifyAssistantIntent`, `matchAncillaryTopic`) |
| Health market engine | `src/lib/healthMarketEngine.ts` |
| State | `ConversationContext` — `flowPhase`, single `assistantTurn`, `pendingFollowUps` in session |
| UI | `JourneyProgressStrip`, `AssistantSheet`, `ScreenContextBanner` |

Journey data persists in `eb-patient-journey-v1`; chat message history is no longer stored.

## Route design

**Primary nav:** Home · Appointments · **Assistant** (center) · Digital health · More  
**Secondary (under More):** coverage, services, claims, top-up, contact, profile — neutral menu labels, not “insurance-first”.

| Route | Page | Journey / role | Nav (desktop) | Nav (mobile bottom) |
|-------|------|----------------|---------------|---------------------|
| `/` | Home | Appointment-focused hub; journey strip; primary CTAs | Home | Home |
| `/symptom-checker` | Symptom checker | Step 1 — symptom intake | — | — (Home / Digital health / More) |
| `/care-recommendation` | Care recommendation | Step 2 — triage & specialty (skeleton) | — (linked from journey strip) | — |
| `/appointments` | Appointments | List / cancel / **reschedule** (inline slot picker, same provider & specialty) | Appointments | Appointments |
| `/appointments/book` | Book appointment | Step 3 — intent search, channels, preferred centres (skeleton) | — (CTA from Home / Appointments) | — |
| `/teleconsult` | 24h teleconsultation | **Separate product** — immediate GP/nurse access (Sanitas split) | — (Home product card / Digital health) | — |
| `/follow-up` | Follow-up & authorizations | **Post-visit cycle** — reminders, pre-auth prompts, claim & follow-up booking | — (Home nudge / Appointments / More) | — |
| `/digital-health` | Digital health | Blua-style hub linking journey steps (skeleton) | Digital health | Digital health |
| `/more` | More hub | **Secondary layer** — plan, services, claims, profile (grouped) | More | More |
| `/coverage` | My Coverage | Benefits schedule (from P6) | — (via More) | — |
| `/claims` | Claims | Reimbursements (from P6) | — | — |
| `/services` | Services | Wellness & telehealth catalog (from P6) | — | — |
| `/top-up` | Top-Up Flexi | Voluntary add-ons (from P6) | — | — |
| `/contact` | Contact | Advisor & branch (from P6) | — | — |
| `/profile` | Profile | Member profile (from P6) | — | — |
| `/plans/:slug` | Plan detail | Plan wording (from P6) | — | — |
| `/account` | — | Redirects to `/more` | — | — |

### Planned routes (not in skeleton)

| Route | Purpose |
|-------|---------|
| `/appointments/:id` | Appointment detail, calendar export, modify/cancel |

## Demo member

**Tom Cruise** (`EMP-2024-10482`) — Paris, Global Health Plus + Wellness Pack (fictional; same demo as Project 6).

## Implemented features

| Feature | Location |
|---------|----------|
| Symptom checker wizard (4 steps) + mock triage | `/symptom-checker`, `src/lib/triageEngine.ts` |
| Care recommendation | `/care-recommendation`, `CareJourneyContext` |
| Booking wizard (intent → search → providers → confirm) | `/appointments/book` |
| Appointments list + cancel + **reschedule** (Sanitas parity) | `/appointments`, `getRescheduleSlots` in `src/lib/bookingSearch.ts` |
| **24h teleconsultation (separate product, Sanitas split)** | `/teleconsult`, `CareJourneyContext` teleconsult session |
| **Post-visit follow-up & pre-authorization prompts** | `/follow-up`, `src/lib/followUpEngine.ts`, `reference-data/care/authorization-rules.json` |
| Patient / provider reference data | `reference-data/patients/`, `providers/`, `care/` |
| Care assistant (**12** scenarios, not P6’s 54) | Ask AI — `faq/patient-steering-scenarios.json` |

### New reference data

| Path | Purpose |
|------|---------|
| `patients/member-profiles.json` | Tom Cruise + dependents |
| `providers/preferred-network.json` | Centres, slots, EB Preferred |
| `care/symptom-triage-rules.json` | Mock triage |
| `appointments/member-appointments.json` | Seed appointments |
| `faq/patient-steering-scenarios.json` | CARE-001–006, BOOK-001–004, COV-001–002 |

## What’s next

- WhatsApp-style follow-up channel  
- Map view for provider search  
- Deeper coverage/claims under Account

## Project 6 safety

Do not edit `/Users/takumi/Desktop/My_Cursor/Project_6`. All implementation stays under this directory.
