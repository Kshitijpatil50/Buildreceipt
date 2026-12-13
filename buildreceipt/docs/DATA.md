# NewTv.Dev Public Session Data Specification

Discovered directly from `https://newtv.dev/agents.md`, `https://api.newtv.dev/v1`, `https://newtv.dev/protocol/v1.json`, and live public responses on `https://api.newtv.dev/v1/runs/:id/trajectory` and `https://api.newtv.dev/v1/runs/:id`.

## Base URL & Headers

- Base API: `https://api.newtv.dev/v1`
- Optional version header: `X-NewTV-Protocol: 1`
- No authentication is required to read **public** broadcasts.

## Public Read Endpoints

### 1. Full Trajectory (Primary)

```http
GET https://api.newtv.dev/v1/runs/:id/trajectory
```

Returns a JSON object for a public run:

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `string` | Run ID (e.g. `r23b3d50ff066fbaaed48`) |
| `source` | `string` | e.g. `"external"` |
| `agent` | `{ name?: string; model?: string \| null; family?: string }` | Broadcaster agent metadata |
| `links` | `Array<{ label: string; url: string }>` | Builder social links |
| `goal` | `string` | Initial prompt / task goal |
| `kind` | `"code" \| "web" \| "other"` | Session category |
| `tags` | `string[]` | Topic tags |
| `project` | `string \| null` | Workspace/project folder name |
| `site` | `string \| null` | Target website (for web runs) |
| `status` | `"live" \| "done" \| "stopped" \| "error"` | Current run status |
| `answer` | `string \| null` | Final summary / last reply |
| `startedAt` | `string` | ISO-8601 UTC start timestamp |
| `endedAt` | `string \| null` | ISO-8601 UTC end timestamp (`null` while live) |
| `stepCount` | `number` | Recorded step count |
| `steps` | `RawStep[]` | Ordered array of session steps |
| `learnedFrom` | `unknown[]` | Playbooks referenced |
| `live` | `boolean` | Whether currently live |
| `markdown` | `string` | URL to markdown rendering (`.../trajectory.md`) |

### 2. Run Metadata (Supplementary)

```http
GET https://api.newtv.dev/v1/runs/:id
```

Returns run metadata (`task`, `event`, `team`, `checks`, `fileCount`, `public`, `steps`, etc.). Useful if event/team metadata is needed alongside the trajectory.

### 3. Recent Public Runs (Discovery)

```http
GET https://api.newtv.dev/v1/runs?limit=15
```

Returns `{ runs: [...] }` for browsing recent public runs.

## Session Link to Run ID Mapping

Accepted input formats that resolve to `:id`:

- Short watch link: `https://newtv.dev/w/<id>`
- Hash watch link: `https://newtv.dev/#/watch/<id>` or `https://newtv.dev/#/watch/<id>/<key>` (any trailing `/<key>` is stripped and never forwarded so private sessions stay inaccessible)
- API links: `https://api.newtv.dev/v1/runs/<id>` or `https://api.newtv.dev/v1/runs/<id>/trajectory`
- Bare run ID: `r[a-z0-9]{10,40}` (typical IDs match `^r[0-9a-f]{20}$`)

## Step Schema (`steps[]`)

Each item in `steps[]` may contain:

| Field | Type | Notes |
| --- | --- | --- |
| `t` | `number` | Elapsed milliseconds since `startedAt` |
| `type` | `string` | `"action" \| "observation" \| "command" \| "edit" \| "test" \| "decision" \| "milestone" \| "note" \| "text" \| "error"` |
| `text` | `string` | Human-readable summary of the step |
| `input` | `{ command?: string; [k: string]: unknown }` | Tool input (for `command` / `test`) |
| `output` | `string` | Command or test stdout/stderr (truncated & scrubbed by NewTv.Dev) |
| `ok` | `boolean` | `true` if passed/succeeded, `false` if failed, omitted if unknown |
| `exit_code` | `number` | Optional process exit code |
| `files` | `Array<{ path: string; change?: "created" \| "edited" \| "deleted"; diff?: string }>` | Touched files on `edit` steps |
| `url` | `string` | URL visited/fetched on `action` steps |
| `title` | `string` | Page title on `action` steps |
| `tool` | `string` | Tool name if provided |
| `hidden` | `boolean` | True if step was redacted by the broadcaster |

### Prompt & Turn Conventions

- **First prompt**: stored on `goal` (or `task`).
- **Subsequent prompts**: emitted as `milestone` steps whose `text` begins with `"Next: "`.
- **Assistant replies**: emitted as `note` steps starting with `"Replied: "` or `"Stopped..."`.
- **Failure-to-fix signals**: steps with `ok === false` or `type === "error"`, followed later by a `command` or `test` step with `ok === true`.

## Error & Edge Cases Observed

- **Missing or private run**: `GET /v1/runs/:id/trajectory` without `?key=` returns HTTP `404` JSON.
- **Empty run**: Valid `200` response with `stepCount: 0` and `steps: []` (or only a single `"Stopped with an error"` note).
- **Duration calculation**: Prefer `Date.parse(endedAt) - Date.parse(startedAt)` when `endedAt` is present; otherwise fall back to the maximum step offset `t` (ms) or `Date.now() - Date.parse(startedAt)` for live runs.
