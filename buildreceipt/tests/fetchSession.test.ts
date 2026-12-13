import { describe, it, expect } from 'vitest'
import { extractRunId, fetchSession, normalizeTrajectory, SessionError } from '@/lib/fetchSession'

describe('extractRunId', () => {
  it('extracts IDs from short, hash, API, and bare ID formats', () => {
    expect(extractRunId('https://newtv.dev/w/r23b3d50ff066fbaaed48')).toBe('r23b3d50ff066fbaaed48')
    expect(extractRunId('https://newtv.dev/#/watch/r23b3d50ff066fbaaed48')).toBe('r23b3d50ff066fbaaed48')
    expect(extractRunId('https://newtv.dev/#/watch/r23b3d50ff066fbaaed48/secretkey123')).toBe('r23b3d50ff066fbaaed48')
    expect(extractRunId('https://api.newtv.dev/v1/runs/r23b3d50ff066fbaaed48/trajectory')).toBe('r23b3d50ff066fbaaed48')
    expect(extractRunId('r23b3d50ff066fbaaed48')).toBe('r23b3d50ff066fbaaed48')
    expect(extractRunId('fixture-fail-fix')).toBe('fixture-fail-fix')
  })

  it('rejects empty or non-NewTv URLs', () => {
    expect(extractRunId('')).toBeNull()
    expect(extractRunId('https://example.com/w/r23b3d50ff066fbaaed48')).toBeNull()
    expect(extractRunId('not-a-valid-id')).toBeNull()
  })
})

describe('fetchSession', () => {
  it('loads all three fixture sessions and normalizes steps', async () => {
    const failFix = await fetchSession('fixture-fail-fix')
    expect(failFix.isFixture).toBe(true)
    expect(failFix.steps).toHaveLength(14)
    expect(failFix.steps[4].ok).toBe(false)
    expect(failFix.steps[4].index).toBe(5)

    const clean = await fetchSession('fixture-clean')
    expect(clean.steps).toHaveLength(8)
    expect(clean.agent.name).toBe('Codex')

    const longRun = await fetchSession('fixture-long')
    expect(longRun.steps).toHaveLength(160)
  })

  it('throws NOT_FOUND_OR_PRIVATE on 404', async () => {
    const mockFetch = async () => new Response(JSON.stringify({ error: 'not found' }), { status: 404 })
    await expect(fetchSession('r00000000000000000000', { fetchImpl: mockFetch as typeof fetch })).rejects.toMatchObject({
      name: 'SessionError',
      code: 'NOT_FOUND_OR_PRIVATE',
    })
  })

  it('throws API_ERROR on network failure or 500', async () => {
    const failingFetch = async () => {
      throw new Error('ECONNREFUSED')
    }
    await expect(fetchSession('r23b3d50ff066fbaaed48', { fetchImpl: failingFetch as typeof fetch })).rejects.toMatchObject({
      code: 'API_ERROR',
    })

    const serverErrFetch = async () => new Response('Server error', { status: 500 })
    await expect(fetchSession('r23b3d50ff066fbaaed48', { fetchImpl: serverErrFetch as typeof fetch })).rejects.toMatchObject({
      code: 'API_ERROR',
    })
  })

  it('throws EMPTY_SESSION when a session has zero steps', async () => {
    const emptyFetch = async () =>
      new Response(
        JSON.stringify({
          id: 'r11111111111111111111',
          goal: 'Empty run',
          steps: [],
        }),
        { status: 200 }
      )

    await expect(fetchSession('r11111111111111111111', { fetchImpl: emptyFetch as typeof fetch })).rejects.toBeInstanceOf(SessionError)
    await expect(fetchSession('r11111111111111111111', { fetchImpl: emptyFetch as typeof fetch })).rejects.toMatchObject({
      code: 'EMPTY_SESSION',
    })
  })

  it('normalizes legacy task field when goal is omitted', () => {
    const normalized = normalizeTrajectory({
      id: 'r1234567890abcdef1234',
      task: 'Legacy task goal',
      steps: [{ t: 500, type: 'command', text: 'Run ls', input: { command: 'ls' }, ok: true }],
    })
    expect(normalized.goal).toBe('Legacy task goal')
    expect(normalized.steps[0].command).toBe('ls')
    expect(normalized.steps[0].index).toBe(1)
  })
})
