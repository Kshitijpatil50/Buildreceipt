# BuildReceipt

**BuildReceipt** turns any public [NewTv.Dev](https://newtv.dev) coding-agent session into a shareable, one-page receipt proving how a project was built.

## What It Does

Paste a public NewTv.Dev session link (`https://newtv.dev/w/<id>`, `https://newtv.dev/#/watch/<id>`, or a run ID) and get:

- **One-sentence headline** summarizing what was built (via Gemini `gemini-4-hydrogen` when `GEMINI_API_KEY` is configured, with a deterministic template fallback).
- **Session Ledger stats**: total duration, step count, commands run, unique files edited, and tests passed/failed.
- **Hardest Problem Solved**: pairs failing test/command steps with the subsequent passing verification step, highlighting step numbers and modified files.
- **Milestone Timeline**: chronological sequence of start, prompt turns, decisions, failures, fixes, and completion.
- **Key Prompts**: the 3 to 5 most important user prompts, shortened.
- **Secret Redaction**: strips API keys, tokens, JWTs, URL credentials, passwords, and emails before display or summarization.
- **Shareable URL & PNG Card**: `/r/<id>` route with OpenGraph previews and a downloadable `1200×630` PNG card via `/api/og?id=<id>&download=1`.

## Running Locally

```bash
npm install
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and paste a public NewTv.Dev link or click **Try an example**.

### Optional Environment Variable

Create `.env.local` (gitignored) to enable AI-written summaries via the Gemini API (`@google/genai`):

```bash
GEMINI_API_KEY=your_key_here
```

If `GEMINI_API_KEY` is unset or the Gemini API call fails, BuildReceipt automatically falls back to deterministic template summaries so pages always render.

## Architecture

- `docs/DATA.md` — Verified NewTv.Dev public trajectory schema and URL-to-ID mapping.
- `lib/fetchSession.ts` & `lib/runId.ts` — Fetches `/v1/runs/:id/trajectory`, strips any private keys from pasted URLs, loads `fixtures/`, and maps failures to typed `SessionError` codes.
- `lib/redact.ts` — Scrubs secrets and emails from session fields before stats or summarization.
- `lib/stats.ts` — Pure functions for duration, step/command/file/test counts, failure-to-fix pairing, milestones, and key prompts.
- `lib/summarize.ts` — Gemini Interactions API (`gemini-4-hydrogen`) summary with deterministic fallback.
- `app/page.tsx` & `app/r/[id]/page.tsx` — Home lookup form, sample receipts, receipt page, and user-friendly error cards.
- `app/api/og/route.tsx` — Dynamic PNG card generation with `next/og` `ImageResponse`.

## Limits

- **Public sessions only**: Private NewTv.Dev sessions return `404` from `/v1/runs/:id/trajectory` and are not accessible (any private view key in `#/watch/<id>/<key>` is stripped).
- **Best-effort redaction**: NewTv.Dev scrubs secrets before broadcast and BuildReceipt scrubs again before display, though unusually formatted credentials could still appear if present in a public broadcast.
- **Step data depends on broadcaster**: Counts (especially test pass/fail and files edited) reflect the steps emitted by the broadcasting agent's hook/MCP client.
- **No database**: Receipts are computed on demand directly from `api.newtv.dev` (plus 3 built-in sample fixtures under `fixtures/`).
