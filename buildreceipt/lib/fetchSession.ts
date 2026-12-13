import failFixFixture from '@/fixtures/fail-fix.json'
import cleanFixture from '@/fixtures/clean.json'
import longFixture from '@/fixtures/long.json'
import { extractRunId } from '@/lib/runId'

export { extractRunId }

export type StepType =
  | 'action'
  | 'observation'
  | 'command'
  | 'edit'
  | 'test'
  | 'decision'
  | 'milestone'
  | 'note'
  | 'text'
  | 'error'

export interface FileChange {
  path: string
  change?: 'created' | 'edited' | 'deleted'
  diff?: string
}

export interface Step {
  index: number
  t: number
  type: StepType
  text: string
  command?: string
  output?: string
  ok?: boolean
  exitCode?: number
  files: FileChange[]
  url?: string
  title?: string
  hidden?: boolean
}

export interface NormalizedSession {
  id: string
  sourceUrl: string
  goal: string
  status: string
  kind: string
  project: string | null
  tags: string[]
  agent: {
    name: string
    model: string | null
    family: string
  }
  answer: string | null
  startedAt: string
  endedAt: string | null
  live: boolean
  stepCount: number
  steps: Step[]
  isFixture?: boolean
}

export type SessionErrorCode =
  | 'INVALID_LINK'
  | 'NOT_FOUND_OR_PRIVATE'
  | 'API_ERROR'
  | 'EMPTY_SESSION'

export class SessionError extends Error {
  readonly code: SessionErrorCode

  constructor(code: SessionErrorCode, message: string) {
    super(message)
    this.name = 'SessionError'
    this.code = code
  }
}

export const FIXTURE_IDS = ['fixture-fail-fix', 'fixture-clean', 'fixture-long'] as const
export type FixtureId = (typeof FIXTURE_IDS)[number]

const FIXTURES: Record<string, unknown> = {
  'fixture-fail-fix': failFixFixture,
  'fixture-clean': cleanFixture,
  'fixture-long': longFixture,
}

const KNOWN_STEP_TYPES = new Set<StepType>([
  'action',
  'observation',
  'command',
  'edit',
  'test',
  'decision',
  'milestone',
  'note',
  'text',
  'error',
])

function normalizeStepType(raw: unknown): StepType {
  const value = String(raw ?? '').toLowerCase() as StepType
  return KNOWN_STEP_TYPES.has(value) ? value : 'action'
}

function normalizeFiles(rawFiles: unknown): FileChange[] {
  if (!Array.isArray(rawFiles)) return []
  return rawFiles
    .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === 'object' && typeof (f as Record<string, unknown>).path === 'string'))
    .map((f) => {
      const change = f.change === 'created' || f.change === 'edited' || f.change === 'deleted' ? f.change : undefined
      return {
        path: String(f.path),
        ...(change ? { change } : {}),
        ...(typeof f.diff === 'string' ? { diff: f.diff } : {}),
      }
    })
}

/**
 * Normalizes a raw NewTv.Dev trajectory (or run) JSON payload into NormalizedSession.
 */
export function normalizeTrajectory(raw: unknown, isFixture = false): NormalizedSession {
  if (!raw || typeof raw !== 'object') {
    throw new SessionError('API_ERROR', 'Received an unexpected response format from NewTv.Dev.')
  }

  const doc = raw as Record<string, unknown>
  const id = typeof doc.id === 'string' && doc.id ? doc.id : ''
  if (!id) {
    throw new SessionError('API_ERROR', 'Session response did not include a valid run ID.')
  }

  const rawSteps = Array.isArray(doc.steps) ? doc.steps : []
  const steps: Step[] = rawSteps
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
    .map((s, idx) => {
      const inputObj = s.input && typeof s.input === 'object' ? (s.input as Record<string, unknown>) : undefined
      const command = typeof inputObj?.command === 'string' ? inputObj.command : undefined
      const exitCode =
        typeof s.exit_code === 'number'
          ? s.exit_code
          : typeof s.exitCode === 'number'
            ? s.exitCode
            : undefined

      return {
        index: idx + 1,
        t: typeof s.t === 'number' && Number.isFinite(s.t) ? Math.max(0, s.t) : 0,
        type: normalizeStepType(s.type),
        text: typeof s.text === 'string' ? s.text : '',
        ...(command ? { command } : {}),
        ...(typeof s.output === 'string' ? { output: s.output } : {}),
        ...(typeof s.ok === 'boolean' ? { ok: s.ok } : {}),
        ...(exitCode !== undefined ? { exitCode } : {}),
        files: normalizeFiles(s.files),
        ...(typeof s.url === 'string' ? { url: s.url } : {}),
        ...(typeof s.title === 'string' ? { title: s.title } : {}),
        ...(s.hidden === true ? { hidden: true } : {}),
      }
    })

  const agentRaw = doc.agent && typeof doc.agent === 'object' ? (doc.agent as Record<string, unknown>) : {}
  const goal =
    typeof doc.goal === 'string' && doc.goal.trim()
      ? doc.goal
      : typeof doc.task === 'string' && doc.task.trim()
        ? doc.task
        : 'Untitled session'

  const tags = Array.isArray(doc.tags) ? doc.tags.filter((t): t is string => typeof t === 'string') : []

  return {
    id,
    sourceUrl: `https://newtv.dev/w/${id}`,
    goal,
    status: typeof doc.status === 'string' ? doc.status : 'done',
    kind: typeof doc.kind === 'string' ? doc.kind : 'code',
    project: typeof doc.project === 'string' ? doc.project : null,
    tags,
    agent: {
      name: typeof agentRaw.name === 'string' && agentRaw.name ? agentRaw.name : 'Agent',
      model: typeof agentRaw.model === 'string' ? agentRaw.model : null,
      family: typeof agentRaw.family === 'string' && agentRaw.family ? agentRaw.family : 'other',
    },
    answer: typeof doc.answer === 'string' ? doc.answer : null,
    startedAt: typeof doc.startedAt === 'string' ? doc.startedAt : new Date(0).toISOString(),
    endedAt: typeof doc.endedAt === 'string' ? doc.endedAt : null,
    live: doc.live === true,
    stepCount: typeof doc.stepCount === 'number' ? doc.stepCount : steps.length,
    steps,
    ...(isFixture ? { isFixture: true } : {}),
  }
}

export async function fetchSession(
  idOrUrl: string,
  options?: { fetchImpl?: typeof fetch; allowEmpty?: boolean }
): Promise<NormalizedSession> {
  const id = extractRunId(idOrUrl)
  if (!id) {
    throw new SessionError(
      'INVALID_LINK',
      'Paste a valid NewTv.Dev session link (e.g. https://newtv.dev/w/r...) or run ID.'
    )
  }

  if (id in FIXTURES) {
    const session = normalizeTrajectory(FIXTURES[id], true)
    if (!options?.allowEmpty && session.steps.length === 0) {
      throw new SessionError('EMPTY_SESSION', 'This session does not have any recorded steps yet.')
    }
    return session
  }

  const doFetch = options?.fetchImpl ?? fetch
  let res: Response
  try {
    res = await doFetch(`https://api.newtv.dev/v1/runs/${encodeURIComponent(id)}/trajectory`, {
      headers: {
        'X-NewTV-Protocol': '1',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    })
  } catch {
    throw new SessionError(
      'API_ERROR',
      'Could not reach NewTv.Dev right now. Check your connection and try again.'
    )
  }

  if (res.status === 404) {
    throw new SessionError(
      'NOT_FOUND_OR_PRIVATE',
      'This session is private or could not be found on NewTv.Dev.'
    )
  }

  if (!res.ok) {
    throw new SessionError(
      'API_ERROR',
      `NewTv.Dev returned an unexpected status (${res.status}). Please try again later.`
    )
  }

  let json: unknown
  try {
    json = await res.json()
  } catch {
    throw new SessionError('API_ERROR', 'NewTv.Dev returned invalid JSON for this session.')
  }

  const session = normalizeTrajectory(json, false)
  if (!options?.allowEmpty && session.steps.length === 0) {
    throw new SessionError(
      'EMPTY_SESSION',
      'This session was found, but it has no recorded steps yet.'
    )
  }

  return session
}
