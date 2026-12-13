import { describe, it, expect } from 'vitest'
import { buildReceipt } from '@/lib/receipt'

describe('lib/receipt', () => {
  it('builds a full redacted receipt from a fixture session', async () => {
    const receipt = await buildReceipt('fixture-fail-fix', {
      summarizeOptions: { apiKey: '' },
    })

    expect(receipt.session.id).toBe('fixture-fail-fix')
    expect(receipt.sharePath).toBe('/r/fixture-fail-fix')
    expect(receipt.stats.counts.totalSteps).toBe(14)
    expect(receipt.stats.counts.testsPassed).toBe(2)
    expect(receipt.stats.counts.testsFailed).toBe(1)
    expect(receipt.summary.hardestProblem?.failStep).toBe(11)
    expect(receipt.summary.hardestProblem?.fixStep).toBe(13)
  })

  it('propagates typed SessionError for private/missing sessions', async () => {
    const mock404 = async () => new Response('Not found', { status: 404 })
    await expect(
      buildReceipt('r99999999999999999999', { fetchImpl: mock404 as typeof fetch })
    ).rejects.toMatchObject({ code: 'NOT_FOUND_OR_PRIVATE' })
  })
})
