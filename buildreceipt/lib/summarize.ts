import { GoogleGenAI } from '@google/genai'
import type { NormalizedSession } from '@/lib/fetchSession'
import { redactText } from '@/lib/redact'
import type { FailureFixPair, SessionStats } from '@/lib/stats'

export interface HardestProblemSummary {
  title: string
  explanation: string
  failStep: number
  fixStep: number
  editedFiles: string[]
}

export interface ReceiptSummary {
  headline: string
  hardestProblem: HardestProblemSummary | null
  source: 'gemini' | 'fallback'
}

export interface SummarizeOptions {
  apiKey?: string
  timeoutMs?: number
  generateJson?: (prompt: string, apiKey: string) => Promise<string | null>
}

function firstMeaningfulLine(text?: string, max = 140): string {
  if (!text) return ''
  const line =
    text
      .split('\n')
      .map((l) => l.trim())
      .find(Boolean) ?? ''
  if (line.length <= max) return line
  return `${line.slice(0, max - 1).trimEnd()}…`
}

function ensureOneSentence(text: string, max = 160): string {
  const cleaned = redactText(text).replace(/\s+/g, ' ').trim()
  if (!cleaned) return 'Completed an agent coding session.'
  const truncated = cleaned.length > max ? `${cleaned.slice(0, max - 1).trimEnd()}…` : cleaned
  return /[.!?…]$/.test(truncated) ? truncated : `${truncated}.`
}

export function pickHardestPair(pairs: FailureFixPair[]): FailureFixPair | null {
  if (!pairs.length) return null
  return [...pairs].sort((a, b) => {
    const aScore = (a.failType === 'test' ? 10_000 : 0) + a.editedFiles.length * 1000 + a.durationMs
    const bScore = (b.failType === 'test' ? 10_000 : 0) + b.editedFiles.length * 1000 + b.durationMs
    return bScore - aScore
  })[0]
}

/**
 * Generates a deterministic summary when GEMINI_API_KEY is absent or Gemini fails.
 */
export function buildFallbackSummary(
  session: NormalizedSession,
  stats: SessionStats
): ReceiptSummary {
  const headline = ensureOneSentence(session.goal)
  const hardest = pickHardestPair(stats.failureFixPairs)

  if (!hardest) {
    return {
      headline,
      hardestProblem: null,
      source: 'fallback',
    }
  }

  const detail = firstMeaningfulLine(hardest.failOutput, 110)
  const filesNote = hardest.editedFiles.length
    ? ` after updating ${hardest.editedFiles.slice(0, 3).join(', ')}`
    : ''
  const explanation = ensureOneSentence(
    `Failed "${hardest.failText}" at step ${hardest.failStep}${detail ? ` (${detail})` : ''}; resolved by step ${hardest.fixStep}${filesNote}`,
    240
  )

  return {
    headline,
    hardestProblem: {
      title: redactText(hardest.failText),
      explanation,
      failStep: hardest.failStep,
      fixStep: hardest.fixStep,
      editedFiles: hardest.editedFiles,
    },
    source: 'fallback',
  }
}

async function defaultGenerateJson(prompt: string, apiKey: string, timeoutMs: number): Promise<string | null> {
  const client = new GoogleGenAI({ apiKey, httpOptions: { timeout: timeoutMs } })
  const interaction = await client.interactions.create({
    model: 'gemini-4-hydrogen',
    input: prompt,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          headline: { type: 'string' },
          hardestProblemExplanation: { type: 'string' },
        },
        required: ['headline'],
      },
    },
  })
  const outputs = (interaction as { outputs?: Array<{ type?: string; text?: string }> }).outputs
  if (Array.isArray(outputs)) {
    const textPart = [...outputs].reverse().find((o) => typeof o?.text === 'string' && o.text.trim())
    if (textPart?.text) return textPart.text
  }
  return null
}

/**
 * Summarizes what was built and the hardest problem solved using Gemini,
 * gracefully falling back to deterministic templates if unavailable.
 */
export async function summarizeSession(
  session: NormalizedSession,
  stats: SessionStats,
  options?: SummarizeOptions
): Promise<ReceiptSummary> {
  const fallback = buildFallbackSummary(session, stats)
  const apiKey = options?.apiKey ?? process.env.GEMINI_API_KEY
  if (!apiKey) {
    return fallback
  }

  const hardest = pickHardestPair(stats.failureFixPairs)
  const prompt = [
    'Summarize this coding agent session concisely in JSON.',
    `Goal: ${session.goal}`,
    `Project: ${session.project ?? 'unknown'}`,
    `Agent: ${session.agent.name} (${session.agent.model ?? session.agent.family})`,
    `Stats: ${stats.durationFormatted}, ${stats.counts.totalSteps} steps, ${stats.counts.filesEdited} files edited, ${stats.counts.testsPassed} tests passed, ${stats.counts.testsFailed} failed.`,
    session.answer ? `Final answer: ${session.answer.slice(0, 600)}` : '',
    hardest
      ? `Hardest failure-to-fix: Step ${hardest.failStep} (${hardest.failText}: ${firstMeaningfulLine(hardest.failOutput, 180)}) fixed by Step ${hardest.fixStep} after editing ${hardest.editedFiles.join(', ') || 'code'}.`
      : 'No failure-to-fix pair occurred.',
    'Return {"headline": "one crisp sentence describing what was built", "hardestProblemExplanation": "one or two sentences explaining the failure and fix, or empty string if none"}.',
  ]
    .filter(Boolean)
    .join('\n')

  try {
    const raw = options?.generateJson
      ? await options.generateJson(prompt, apiKey)
      : await defaultGenerateJson(prompt, apiKey, options?.timeoutMs ?? 8000)

    if (!raw) return fallback
    const parsed = JSON.parse(raw) as { headline?: unknown; hardestProblemExplanation?: unknown }
    const headline =
      typeof parsed.headline === 'string' && parsed.headline.trim()
        ? ensureOneSentence(parsed.headline, 180)
        : fallback.headline

    if (!fallback.hardestProblem) {
      return { headline, hardestProblem: null, source: 'gemini' }
    }

    const explanation =
      typeof parsed.hardestProblemExplanation === 'string' && parsed.hardestProblemExplanation.trim()
        ? ensureOneSentence(parsed.hardestProblemExplanation, 280)
        : fallback.hardestProblem.explanation

    return {
      headline,
      hardestProblem: {
        ...fallback.hardestProblem,
        explanation,
      },
      source: 'gemini',
    }
  } catch {
    return fallback
  }
}
