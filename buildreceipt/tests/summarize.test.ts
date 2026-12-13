import { describe, it, expect } from 'vitest'
import { fetchSession } from '@/lib/fetchSession'
import { computeSessionStats } from '@/lib/stats'
import { buildFallbackSummary, summarizeSession } from '@/lib/summarize'

describe('lib/summarize', () => {
  it('uses deterministic fallback when GEMINI_API_KEY is missing', async () => {
    const session = await fetchSession('fixture-fail-fix')
    const stats = computeSessionStats(session)

    const summary = await summarizeSession(session, stats, { apiKey: '' })
    expect(summary.source).toBe('fallback')
    expect(summary.headline).toContain('Stripe webhook verifier')
    expect(summary.hardestProblem).not.toBeNull()
    expect(summary.hardestProblem?.failStep).toBe(11)
    expect(summary.hardestProblem?.fixStep).toBe(13)
    expect(summary.hardestProblem?.editedFiles).toContain('src/server.ts')
  })

  it('returns null hardestProblem for clean sessions', async () => {
    const session = await fetchSession('fixture-clean')
    const stats = computeSessionStats(session)

    const summary = buildFallbackSummary(session, stats)
    expect(summary.hardestProblem).toBeNull()
    expect(summary.headline).toContain('CSV to JSON CLI converter')
  })

  it('falls back cleanly when Gemini throws or returns malformed JSON', async () => {
    const session = await fetchSession('fixture-fail-fix')
    const stats = computeSessionStats(session)

    const onError = await summarizeSession(session, stats, {
      apiKey: 'fake-key',
      generateJson: async () => {
        throw new Error('429 rate limit')
      },
    })
    expect(onError.source).toBe('fallback')
    expect(onError.hardestProblem?.failStep).toBe(11)

    const onBadJson = await summarizeSession(session, stats, {
      apiKey: 'fake-key',
      generateJson: async () => 'not valid json',
    })
    expect(onBadJson.source).toBe('fallback')
  })

  it('uses and redacts Gemini JSON output when available', async () => {
    const session = await fetchSession('fixture-fail-fix')
    const stats = computeSessionStats(session)

    const summary = await summarizeSession(session, stats, {
      apiKey: 'fake-key',
      generateJson: async () =>
        JSON.stringify({
          headline: 'Built a Stripe webhook verifier CLI with full Vitest coverage',
          hardestProblemExplanation:
            'Fixed timestamp tolerance assertion at step 5 by enforcing 300s bounds in src/verify.ts by step 8 (contact dev@acme.io)',
        }),
    })

    expect(summary.source).toBe('gemini')
    expect(summary.headline).toBe('Built a Stripe webhook verifier CLI with full Vitest coverage.')
    expect(summary.hardestProblem?.explanation).not.toContain('dev@acme.io')
    expect(summary.hardestProblem?.explanation).toContain('[redacted-email]')
  })
})
