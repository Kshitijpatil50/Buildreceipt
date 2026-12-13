import type { NormalizedSession, Step } from '@/lib/fetchSession'

export interface FailureFixPair {
  failStep: number
  fixStep: number
  failType: Step['type']
  failText: string
  failOutput?: string
  fixText: string
  editedFiles: string[]
  durationMs: number
}

export interface MilestoneItem {
  stepIndex: number
  t: number
  kind: 'start' | 'prompt' | 'decision' | 'failure' | 'fix' | 'ship'
  text: string
}

export interface SessionCounts {
  totalSteps: number
  commandsRun: number
  filesEdited: number
  editedFiles: string[]
  testsPassed: number
  testsFailed: number
  checksPassed: number
  checksFailed: number
}

export interface SessionStats {
  durationMs: number
  durationFormatted: string
  counts: SessionCounts
  failureFixPairs: FailureFixPair[]
  milestones: MilestoneItem[]
  keyPrompts: string[]
}

/**
 * Computes session duration in milliseconds from timestamps, falling back to
 * the last recorded step offset when endedAt is absent or invalid.
 */
export function computeDurationMs(session: NormalizedSession): number {
  const start = Date.parse(session.startedAt)
  const end = session.endedAt ? Date.parse(session.endedAt) : Number.NaN
  if (Number.isFinite(start) && Number.isFinite(end) && end >= start) {
    return end - start
  }
  let maxT = 0
  for (const step of session.steps) {
    if (step.t > maxT) maxT = step.t
  }
  return maxT
}

/**
 * Formats a duration in milliseconds into a compact human-readable label.
 */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0s'
  const totalSeconds = Math.round(ms / 1000)
  if (totalSeconds < 60) return `${totalSeconds}s`
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`
  }
  return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`
}

/**
 * Computes step, command, unique edited file, and test/check pass/fail counts.
 */
export function computeCounts(steps: Step[]): SessionCounts {
  const fileSet = new Set<string>()
  let commandsRun = 0
  let testsPassed = 0
  let testsFailed = 0
  let checksPassed = 0
  let checksFailed = 0

  for (const step of steps) {
    if (step.type === 'command' || Boolean(step.command)) {
      commandsRun += 1
    }
    for (const file of step.files) {
      if (file.path && file.path !== '(a hidden file)') {
        fileSet.add(file.path)
      }
    }
    if (step.type === 'test') {
      if (step.ok === true) testsPassed += 1
      else if (step.ok === false) testsFailed += 1
    }
    if (step.ok === true) checksPassed += 1
    else if (step.ok === false) checksFailed += 1
  }

  const editedFiles = [...fileSet]
  return {
    totalSteps: steps.length,
    commandsRun,
    filesEdited: editedFiles.length,
    editedFiles,
    testsPassed,
    testsFailed,
    checksPassed,
    checksFailed,
  }
}

/**
 * Pairs failing test/command/error steps with the next passing verification
 * step and collects any files edited in between.
 */
export function findFailureFixPairs(steps: Step[]): FailureFixPair[] {
  const pairs: FailureFixPair[] = []
  let pendingFail: Step | null = null
  let touchedBetween = new Set<string>()

  for (const step of steps) {
    const isFailure = step.ok === false || step.type === 'error'
    const isPassingVerification =
      step.ok === true &&
      (pendingFail?.type === 'test'
        ? step.type === 'test'
        : step.type === 'test' || step.type === 'command')

    if (isFailure) {
      // Keep the earliest failure in a consecutive failure streak unless the
      // new failure is an explicit test failure replacing a generic error.
      if (!pendingFail || (pendingFail.type !== 'test' && step.type === 'test')) {
        pendingFail = step
        touchedBetween = new Set<string>()
      }
      continue
    }

    if (pendingFail) {
      for (const f of step.files) {
        if (f.path && f.path !== '(a hidden file)') touchedBetween.add(f.path)
      }
      if (isPassingVerification) {
        pairs.push({
          failStep: pendingFail.index,
          fixStep: step.index,
          failType: pendingFail.type,
          failText: pendingFail.text || pendingFail.command || 'Failed check',
          ...(pendingFail.output ? { failOutput: pendingFail.output } : {}),
          fixText: step.text || step.command || 'Check passed',
          editedFiles: [...touchedBetween],
          durationMs: Math.max(0, step.t - pendingFail.t),
        })
        pendingFail = null
        touchedBetween = new Set<string>()
      }
    }
  }

  return pairs
}

function truncateText(text: string, max = 140): string {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (normalized.length <= max) return normalized
  return `${normalized.slice(0, max - 1).trimEnd()}…`
}

/**
 * Extracts a concise timeline of build milestones from a session.
 */
export function extractMilestones(session: NormalizedSession, maxItems = 10): MilestoneItem[] {
  const items: MilestoneItem[] = [
    {
      stepIndex: 0,
      t: 0,
      kind: 'start',
      text: truncateText(session.goal, 120),
    },
  ]

  const pairs = findFailureFixPairs(session.steps)
  const failSteps = new Set(pairs.map((p) => p.failStep))
  const fixSteps = new Set(pairs.map((p) => p.fixStep))

  for (const step of session.steps) {
    if (step.type === 'milestone') {
      const cleaned = step.text.replace(/^Next:\s*/i, '')
      if (cleaned) {
        items.push({
          stepIndex: step.index,
          t: step.t,
          kind: 'prompt',
          text: truncateText(cleaned, 120),
        })
      }
    } else if (step.type === 'decision' && step.text && !/Shared a playbook/i.test(step.text)) {
      items.push({
        stepIndex: step.index,
        t: step.t,
        kind: 'decision',
        text: truncateText(step.text, 120),
      })
    } else if (failSteps.has(step.index)) {
      items.push({
        stepIndex: step.index,
        t: step.t,
        kind: 'failure',
        text: truncateText(step.text || step.command || 'Check failed', 120),
      })
    } else if (fixSteps.has(step.index)) {
      items.push({
        stepIndex: step.index,
        t: step.t,
        kind: 'fix',
        text: truncateText(step.text || step.command || 'Check passed', 120),
      })
    }
  }

  const lastStep = session.steps.at(-1)
  if (lastStep) {
    const endLabel =
      session.status === 'done'
        ? 'Completed session'
        : session.live
          ? 'Live session in progress'
          : `Session ${session.status}`
    items.push({
      stepIndex: lastStep.index,
      t: computeDurationMs(session),
      kind: 'ship',
      text: endLabel,
    })
  }

  if (items.length <= maxItems) return items

  // Preserve start, end, and failure/fix highlights when downsampling long sessions.
  const head = items[0]
  const tail = items[items.length - 1]
  const middle = items.slice(1, -1)
  const priority = middle.filter((m) => m.kind === 'failure' || m.kind === 'fix' || m.kind === 'prompt')
  const pool = priority.length >= maxItems - 2 ? priority : middle
  const sampled: MilestoneItem[] = []
  const slots = maxItems - 2
  for (let i = 0; i < slots; i++) {
    const idx = Math.min(pool.length - 1, Math.floor((i * pool.length) / slots))
    const candidate = pool[idx]
    if (!sampled.includes(candidate)) sampled.push(candidate)
  }
  return [head, ...sampled, tail]
}

/**
 * Extracts the 3 to 5 most important user prompts, shortened for display.
 */
export function extractKeyPrompts(session: NormalizedSession, max = 5): string[] {
  const rawPrompts: string[] = [session.goal]
  for (const step of session.steps) {
    if (step.type === 'milestone' && /^Next:\s*/i.test(step.text)) {
      const prompt = step.text.replace(/^Next:\s*/i, '').trim()
      if (prompt) rawPrompts.push(prompt)
    }
  }

  const seen = new Set<string>()
  const unique: string[] = []
  for (const prompt of rawPrompts) {
    const shortened = truncateText(prompt, 130)
    const key = shortened.toLowerCase()
    if (shortened && !seen.has(key)) {
      seen.add(key)
      unique.push(shortened)
    }
  }

  if (unique.length <= max) return unique
  // Always keep the opening prompt and spread the remaining picks across the session.
  const picked = [unique[0]]
  const rest = unique.slice(1)
  const slots = max - 1
  for (let i = 0; i < slots; i++) {
    const idx = Math.min(rest.length - 1, Math.floor((i * rest.length) / slots))
    if (!picked.includes(rest[idx])) picked.push(rest[idx])
  }
  return picked
}

export function computeSessionStats(session: NormalizedSession): SessionStats {
  const durationMs = computeDurationMs(session)
  return {
    durationMs,
    durationFormatted: formatDuration(durationMs),
    counts: computeCounts(session.steps),
    failureFixPairs: findFailureFixPairs(session.steps),
    milestones: extractMilestones(session),
    keyPrompts: extractKeyPrompts(session),
  }
}
