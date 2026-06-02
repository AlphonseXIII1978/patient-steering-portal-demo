# Reference Data — French Employee Benefits (English)

Synthetic **operational** reference data for the **Employee Portal AI Chatbot** prototype and future RAG pipeline.  
Market context: **France** (mutuelle / complementary health on top of Assurance Maladie).

Consumed by the portal via imports in `employee-portal-ai/src/lib/data.ts` and related modules.

## Scale

| Domain | Files | Purpose |
|--------|------:|---------|
| `faq/items/` | **100+** | Individual FAQ records (+ `_index.json`, `_lookup.json`) |
| `claims/records/` | **100** | Claim records (+ employee aggregate) |
| `coverage/benefits/` | **100** | Benefit codes & BRSS limits per product |
| `providers/network/` | **100** | Network / tiers payant providers |
| `enrollment/scenarios/` | **100** | Dependent & life-event enrollment rules |
| `preauthorization/rules/` | **100** | Hospital pre-auth requirements |
| `international/countries/` | **100** | Travel emergency rules by destination |
| `wellness/programs/` | **100** | Wellness & preventive program entries |
| `voluntary/scenarios/` | **100** | Top-Up Flexi voluntary benefit scenarios |
| `documents/templates/` | **100** | Claims & enrollment document requirements |
| `chat-operational/scenario-bundles/` | **54** | One bundle per chat scenario (+ `_all.json`) |

**Total: ~1,100+ files** (including indexes, manifests, legacy aggregates, policies).

Regenerate operational file sets:

```bash
node reference-data/scripts/generate-operational-data.mjs
```

Rebuild chat scenarios, bundles, FAQ items, and Excel export:

```bash
cd chat-prompt-library
.venv/bin/python scripts/rebuild-chat-prompt-library.py
```

## Chat Scenarios (54 — v4.0)

Defined in `faq/chat-scenarios.json`. Each scenario has a bundle in `chat-operational/scenario-bundles/` linking FAQ, benefits, claims, providers, and related operational files.

| Primary pillar | Count | ID ranges | Purpose |
|----------------|------:|-----------|---------|
| **App Navigation** | 17 | NAV-001–017 | Portal manual — pages, AI assistant, tiles, language, Contact, Profile, Plan detail, Wellness Mileage, Action required |
| **Insurance & Claims** | 25 | FAQ-001–012, SCN-013–015, INS-016–025 | Coverage, claims, Top-Up |
| **Health Market** | 12 | MKT-001–012 | French EB market practice & benchmarks |

Portal navigation ground truth: `chat-operational/portal-navigation/portal-manual-en.json` (v4.0).

Excel prompt library: see project root `README.md` → `EB_Solutions_Chat_Prompts_54_Scenarios_v4.0.xlsx` (archive: `EB_Solutions_Chat_Prompts_49_Scenarios_v3.0_archive_2026-05-26.xlsx`).

**FWA (fraud/waste/abuse) topics are out of scope** — see `chat-operational/guardrails/fwa-blocklist-en.json`.

### Widget types

Scenarios map to structured chat widgets (e.g. `coverage_highlight`, `claims_board`, `workflow_timeline`, `plan_summary`, `recommendation_cards`, `topup_teaser`). Full mapping is in the Excel prompt library and each scenario bundle.

## Chat-Operational Sources

| Path | Role |
|------|------|
| `chat-operational/scenario-bundles/` | Per-scenario RAG bundle (data paths, widget, citations) |
| `chat-operational/portal-navigation/portal-manual-en.json` | Portal usage manual (v4.0 — 9 routes, Wellness Mileage, Action required) |
| `chat-operational/health-market/france-eb-market-practices-en.json` | Market benchmarks |
| `chat-operational/guardrails/fwa-blocklist-en.json` | FWA keyword blocklist & refusal policy |

## Legacy / Aggregate Files

| Path | Role |
|------|------|
| `faq/employee-faq.json` | Canonical 12 FAQs (source for FAQ-001–012) |
| `faq/items/_lookup.json` | Fast FAQ lookup for chat engine |
| `claims/claims-status-mock.json` | Demo employee claims aggregate (portal claims list + home notifications) |
| `claims/claims-guide.json` | Claim types, workflow steps, status definitions |
| `claims/employees/EMP-2024-10482-claims.json` | Tom Cruise claim bundle |
| `employees/sample-employees.json` | Demo profiles, contracts, utilization (Wellness Mileage inputs) |
| `services/wellness-services.json` | Service catalog + eligibility (recommendations, Services page) |
| `products/product-catalog.json` | Product names, features, premiums (Coverage + plan detail pages) |
| `products/top-up-flexi-options.json` | Voluntary Top-Up catalog |
| `coverage/coverage-schedules.json` | Benefit schedules by product |
| `metadata/operational-manifest.json` | Master index & scenario → RAG path mapping (v3.0) |
| `metadata/schema.json` | Document types, chunk units, response policy |
| `policies/*.md` | Policy wording for RAG (Essentiel Santé, Global Health Plus) |

## Default Demo Employee

- **Tom Cruise** (`EMP-2024-10482`)
- Plan: **Global Health Plus** (`FR-EHP-002`) + **Wellness Pack** (`FR-WEL-001`)
- Location: Paris, France
- Utilization profile: mental health sessions, gym subsidy, wellness screening dates (feeds **Wellness Mileage** on Home)

### Demo claims (`claims/claims-status-mock.json`)

| Claim ID | Type | Status | Portal use |
|----------|------|--------|------------|
| `CLM-2026-004521` | Optical | Approved / Paid | Recent activity, KPIs |
| `CLM-2026-005892` | Mental Health | In Review | Active claims KPI |
| `CLM-2026-001234` | Dental | **Pending Documents** | Home **Action required** notification, Claims filter, service recommendation |

Pending documents on `CLM-2026-001234`:

- CPAM décompte (when available from ameli.fr)
- Pre-treatment devis for prosthetics over €500

Portal function `getHomeNotifications()` surfaces `Pending Documents` claims on the home dashboard; deep link format: `/claims?id=CLM-2026-001234`.

## Portal Data Flow (summary)

```
sample-employees.json     → employee, contracts, utilizationProfile
claims-status-mock.json   → claims list, home notifications, KPIs
wellness-services.json    → services, recommendations, Services page
product-catalog.json      → plan names, features, plan detail pages
coverage-schedules.json   → benefit accordion on Coverage / plan detail
top-up-flexi-options.json → Top-Up Flexi page
employee-faq.json +       → chatEngine mock responses
chat-scenarios.json
```

Advisor and branch details for the Contact page are defined in `employee-portal-ai/src/lib/contactAdvisor.ts` (prototype constants, not JSON corpus).

## RAG Notes

- Each JSON file is a **single retrievable unit** with `country`, `language`, and domain-specific IDs.
- FAQ-001–012 preserve full policy-accurate answers from `employee-faq.json`.
- Use `_index.json` per folder for catalog ingestion; use `scenario-bundles/` for multi-hop retrieval per chat widget.
- `metadata/operational-manifest.json` maps each scenario ID to recommended retrieval paths.

## Important

All data is **fictional** and for prototype/demo purposes only. Not a legal insurance contract.
