# Employee Portal AI — Prototype

Interactive prototype of an **Employee Benefits AI Chatbot** for the French EB market (mutuelle / complementary health). All content is in **English**; market context reflects **France**.

## Features

- **Multi-page navigation** — Home, My Coverage, Claims, Services (React Router)
- **Contract verification** — plan cards, benefit schedule, dependents, glossary
- **Claims hub** — filterable list, detail view, 3-step submission wizard
- **Services catalog** — category tabs, recommendations, access modals
- **AI Benefits Assistant** — mock RAG with citations and guardrails
- **Accessible UX** — skip link, semantic landmarks, ARIA, focus rings, keyboard support

## Quick Start

```bash
cd employee-portal-ai
npm install
npm run dev
```

Open http://localhost:5173

## Demo Employee

**Tom Cruise** — Global Health Plus + Wellness Pack, Paris

Try asking:
- "Show me my current plan and benefits"
- "What services do you recommend for me?"
- "What is the status of my claims?"
- "Am I covered for a private hospital room?"
- "How do I submit a dental claim?"

## Reference Data

Dummy data lives in `../reference-data/` and is imported at build time. See [reference-data/README.md](../reference-data/README.md).

## Architecture

```
reference-data/          ← Synthetic EB data (JSON + markdown)
employee-portal-ai/
  src/
    lib/chatEngine.ts    ← Mock intent + RAG (no LLM required)
    components/          ← Portal UI + Chatbot widget
```

When Enterprise AI Studio connects, replace `chatEngine.ts` with an API adapter — prompts, data schema, and UX remain unchanged.
