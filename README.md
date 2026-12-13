# BuildReceipt

**live link - https://buildreceipt-delta.vercel.app**

> **Proof of work for AI coding sessions.** Paste any public [NewTv.Dev](https://newtv.dev) broadcast link and get a clean, shareable, secret-redacted one-page receipt—plus a downloadable `1200×630` PNG card.

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Vitest](https://img.shields.io/badge/Tests-27%2F27_passing-6E9F18?logo=vitest&logoColor=white)
![NewTv.Dev](https://img.shields.io/badge/Built_on-NewTv.Dev-161614)

Built for the **NewTv.Dev Agent Online Hackathon** (`AGEN-Y866`) · Team **Kshitij Patil** · [Watch the full public build session →](https://newtv.dev/w/rf09b57719d7b57f686c2)

---

## Why BuildReceipt?

Live coding-agent broadcasts are great while they run, but raw trajectories with hundreds of steps are hard to skim or share after the fact. **BuildReceipt** turns a public NewTv.Dev run into a compact, receipt-styled proof-of-work summary anyone can read in 10 seconds—with verifiable counts, real failures and fixes, and zero leaked secrets.

```text
┌──────────────────────────────────────────────────────────┐
│  BUILD RECEIPT // NEWTV.DEV              VERIFIED DONE   │
│----------------------------------------------------------│
│  Build a Stripe webhook verifier CLI with Vitest tests.  │
│  Agent: Claude Code   Project: webhook-relay             │
│----------------------------------------------------------│
│  DURATION   STEPS   COMMANDS   FILES   PASS   FAIL       │
│  18m 42s    14      5          3       2      1          │
│----------------------------------------------------------│
│  HARDEST PROBLEM SOLVED                                  │
│  STEP #11 FAIL -> STEP #13 PASS  (src/server.ts)         │
│  Resolved Buffer/string TypeScript mismatch in raw body. │
└──────────────────────────────────────────────────────────┘
```

## Features

- **Paste any public NewTv.Dev URL or ID** — supports `newtv.dev/w/<id>`, `newtv.dev/#/watch/<id>`, `api.newtv.dev/v1/runs/<id>/trajectory`, and bare run IDs. Any private view key (`#/watch/<id>/<key>`) is automatically stripped and never forwarded.
- **One-sentence headline** — summarizes what was built using Gemini (`gemini-4-hydrogen` via `@google/genai`) with a deterministic template fallback so receipts always render even without an API key or during outages.
- **Session Ledger stats** — total duration, total steps, commands run, unique files edited, and tests passed/failed.
- **Hardest Problem Solved** — pairs failing test/command steps with the next passing verification step, showing step numbers and files edited in between.
- **Milestone Timeline** — downsampled chronological sequence of start, user turns, decisions, failures, fixes, and completion.
- **Key Prompts** — extracts the 3 to 5 most important user prompts, shortened cleanly.
- **Defense-in-depth Secret Redaction** — strips API keys, tokens, JWTs, private keys, URL credentials, password assignments, and emails *before* stats, display, or AI summarization.
- **Shareable URL & PNG Card Export** — every receipt lives at `/r/<id>` with OpenGraph/Twitter meta tags and a dynamic `1200×630` PNG card via `/api/og?id=<id>&download=1` (`next/og` `ImageResponse`).
- **Clear Error States** — friendly receipt-styled messages (never stack traces) for invalid links, private/missing sessions (`404`), API failures, and empty sessions (`0` steps).
- **Zero Auth, Zero Database** — computed on demand from the public NewTv.Dev API, plus 3 built-in sample fixtures (`fixture-fail-fix`, `fixture-clean`, `fixture-long`).

---

## How It Works

```mermaid
flowchart LR
  A["NewTv.Dev URL or ID"] --> B["extractRunId()"]
  B --> C["fetchSession() (/v1/runs/:id/trajectory)"]
  C --> D["redactSession()"]
  D --> E["computeSessionStats()"]
  E --> F["summarizeSession() (Gemini or Fallback)"]
  F --> G["/r/[id] Receipt Page"]
  F --> H["/api/og 1200×630 PNG Card"]
```

---

## Quick Start

### Prerequisites

- **Node.js 22+** (or 18+ with `@types/node` matching your runtime)
- **npm**

### Run Locally

```bash
git clone https://github.com/<YOUR_USERNAME>/buildreceipt.git
cd buildreceipt
npm install
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), paste a public NewTv.Dev link, or click **Try an example**.

### Optional: Enable Gemini Summaries

Create a `.env.local` file in the project root (already gitignored):

```bash
GEMINI_API_KEY=your_gemini_api_key
```

Without `GEMINI_API_KEY` (or if the Gemini call fails/times out), BuildReceipt automatically falls back to deterministic template summaries.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Next.js dev server |
| `npm test` | Run the full Vitest suite (27 tests across 8 files) |
| `npm run lint` | Run ESLint |
| `npm run build` | Build the production Next.js bundle |
| `npx tsc --noEmit` | Run strict TypeScript typechecking |

---

## Deploy on Vercel

1. Push this repo to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new) (no extra build config needed).
3. *(Optional)* Add `GEMINI_API_KEY` under **Settings → Environment Variables**.
4. Deploy and open `/r/fixture-fail-fix` or paste any public NewTv.Dev link.

---

## Project Structure

```text
app/
  api/og/route.tsx          # Dynamic 1200×630 PNG card + download=1 attachment
  r/[id]/page.tsx           # Dynamic receipt page, OpenGraph metadata, error cards
  page.tsx                  # Home page with URL lookup form and 3 sample receipts
  layout.tsx                # Root metadata & base OpenGraph tags
  globals.css               # Receipt paper styling, edges, focus rings
components/
  ReceiptLookupForm.tsx     # Accessible client lookup form & validation
  ReceiptActions.tsx        # Copy share link, Download PNG, Watch on NewTv.Dev
lib/
  runId.ts                  # Pure, fixture-free URL/ID extractor
  fetchSession.ts           # Public API client, normalizer, typed SessionError
  redact.ts                 # Secret & email scrubber
  stats.ts                  # Duration, counts, failure-to-fix pairs, milestones
  summarize.ts              # Gemini (gemini-4-hydrogen) + deterministic fallback
  receipt.ts                # End-to-end receipt pipeline
fixtures/
  fail-fix.json             # 14 steps with 2 failures fixed
  clean.json                # 8 steps, clean passing run
  long.json                 # 160 steps across 54 minutes
docs/
  DATA.md                   # Verified NewTv.Dev public trajectory schema
tests/                      # Vitest unit & integration tests (27/27 passing)
```

---

## Testing Coverage

All **8 test files / 27 tests** pass locally:

- `tests/fetchSession.test.ts` — URL parsing, private key stripping, normalization, 404/API/empty errors
- `tests/stats.test.ts` — duration formatting, counts, failure-to-fix pairing, downsampled milestones & prompts
- `tests/redact.test.ts` — deliberately leaky fixtures with API keys, JWTs, Bearer tokens, URL passwords, and emails
- `tests/summarize.test.ts` — Gemini mock + redaction, missing key fallback, API error & bad JSON fallback
- `tests/receipt.test.ts` — end-to-end redacted receipt assembly & typed errors
- `tests/og.test.ts` — real `1200×630` PNG output verification (PNG magic bytes + `Content-Disposition`)
- `tests/errorStates.test.ts` — rendered HTML checks ensuring clear error messages and no stack traces
- `tests/smoke.test.ts` — verifies `docs/DATA.md` endpoint specification

---

## Limits

- **Public sessions only**: Private NewTv.Dev runs return `404` from `/v1/runs/:id/trajectory` and cannot be read.
- **Best-effort redaction**: NewTv.Dev scrubs secrets on broadcast and BuildReceipt scrubs again before display, though unusually formatted credentials in public runs could still slip through.
- **Broadcaster-dependent counts**: Step counts, edited files, and test pass/fail totals reflect what the broadcasting agent emitted.
- **No persistence layer**: Receipts are generated live on demand from `api.newtv.dev` without a database.
- **Read-only**: BuildReceipt only reads public trajectories and never modifies NewTv.Dev runs.

---

## Links

- **Build broadcast (NewTv.Dev):** https://newtv.dev/w/rf09b57719d7b57f686c2
- **Data schema notes:** [docs/DATA.md](./docs/DATA.md)
- **Live demo:** *(add your Vercel URL after deploying)*
