# Nexus — AI-Powered Investigation Workbench

A frontend investigation platform for exploring complex entity relationships, transaction patterns, and AI-generated risk analysis. Built to demonstrate enterprise-grade UX for data-heavy, agentic AI workflows.

> No backend. No database. No auth. Just a polished, fully interactive frontend.

---

## Live Demo

🔗 **[nexus-alphatango911.vercel.app](https://nexus-alphatango911.vercel.app)**

---

## What It Does

Real-world financial investigation data is messy — inconsistent formats, duplicate entities, missing fields, ambiguous relationships. Nexus takes that raw data and turns it into an actionable investigation interface.

| Page | What it shows |
|---|---|
| **Investigation Inbox** | All cases ranked by AI risk score, filterable by priority and status |
| **Case Detail** | Interactive entity relationship graph, transaction timeline, analyst notes |
| **Entity 360** | Full entity profile with transaction volume charts and risk trend |
| **AI Analysis Panel** | Streaming AI explanation of why a case or entity is suspicious |

---

## Tech Stack

| Tool | Role |
|---|---|
| React + Vite | Frontend framework and build tool |
| TypeScript | Type safety across all data models |
| Tailwind CSS | Utility-first styling |
| shadcn/ui patterns | Component design system |
| React Flow | Interactive entity relationship graphs |
| Recharts | Transaction volume and risk trend charts |
| Claude API | Streaming AI analysis via Anthropic |

---

## Key Features

- **Intentionally messy data** — 20 entities with duplicate records, missing fields, mixed date formats, and typos that mirror real-world data quality issues
- **60 transactions** across 5 investigative clusters: layering, structuring, crypto, round-tripping, and late-night wire patterns
- **12 investigation cases** ranging from a $1 test transaction in production to a $3M round-trip scheme
- **Streaming AI panel** — Claude analyzes each case in real time, word by word
- **Evidence citations** — the AI's claims cite transaction IDs; clicking a citation highlights the row in the transaction table, so every conclusion is one click from its evidence
- **Analyst decision capture (the accountability handshake)** — every analysis ends with a required Agree / Disagree / Needs-info decision; disagreements require a reason, and the decision is timestamped and written into the case notes. AI recommends; the human commits — and the judgment becomes part of the record
- **Micro-interactions with restraint** — staggered list entrances, evidence-highlight rings, decision confirmations; all motion respects `prefers-reduced-motion`
- **Accessible by intent, not accident** — case rows are keyboard-operable with visible focus states; the AI panel is a proper dialog (focus moves in on open, returns to the trigger on close, Escape closes); filter/sort changes and streaming state are announced via live regions; citation clicks move real focus to the evidence row so screen-reader position follows the highlight
- **Fully navigable** — every entity links to its 360 profile, every case links to its detail view, related cases cross-link

---

## Running Locally

```bash
# Clone the repo
git clone https://github.com/alphaTango911/nexus.git
cd nexus

# Install dependencies
npm install

# Optional: add your Anthropic API key for live AI (works without it in demo mode)
echo "VITE_ANTHROPIC_API_KEY=your_key_here" > .env

# Start the dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

> **No API key needed** — the AI panel runs in demo mode with simulated streaming responses if `VITE_ANTHROPIC_API_KEY` is not set.

> **Security note:** browser-direct API calls (`anthropic-dangerous-direct-browser-access`) are a deliberate demo shortcut — a `VITE_`-prefixed key ships to the client bundle. The production path is a thin serverless proxy that keeps the key server-side. Demo mode is the default for exactly this reason.

---

## Project Structure

```
src/
├── data/
│   ├── cases.ts          # 12 investigation cases
│   ├── entities.ts       # 20 entities (intentionally messy)
│   └── transactions.ts   # 60 transactions across 5 risk clusters
├── pages/
│   ├── InvestigationInbox.tsx
│   ├── InvestigationDetail.tsx
│   └── Entity360.tsx
├── components/
│   ├── Sidebar.tsx
│   └── AIExplainPanel.tsx
└── hooks/
    └── useClaudeStream.ts  # Streaming hook for Claude API
```

---

## Design Decisions

**Why no backend?** The goal was to demonstrate frontend engineering depth — data modelling in TypeScript, complex UI patterns, and AI integration — without infrastructure overhead.

**Why messy data?** Real investigation data has duplicate entities, missing KYC fields, and inconsistent formats. The dataset was designed to reflect this, making the UI's ability to handle edge cases visible.

**Why streaming?** Showing AI reasoning word-by-word rather than all at once makes the human-AI collaboration feel natural. Analysts can start reading while the model is still thinking.

---

## Limitations & Production Path

This is a frontend exploration, deliberately scoped. Serving a real institution would require, in priority order:

1. **Server-side API access** — a thin proxy so no key ever reaches the browser
2. **Auth + RBAC** — analyst / reviewer / admin roles; investigation UIs are permission-heavy by nature
3. **Server-side decision persistence** — the accountability handshake (evidence citations + logged analyst decisions) now exists in the UI; production needs it persisted server-side as an immutable record rather than in-memory per session
4. **Immutable audit trail** — every view, edit, and AI interaction recorded for regulatory defensibility
5. **Calibrated confidence** — risk scores here are fixtures; production scores must be validated so that "80" is right ~80% of the time, or numbers shouldn't be shown at all
6. **Full ARIA table semantics + focus trap** — rows are operable and announced, but the grids don't yet expose `role="table"/row/columnheader"` structure, and the dialog manages focus without a hard trap loop; both are on the production path

## License

MIT