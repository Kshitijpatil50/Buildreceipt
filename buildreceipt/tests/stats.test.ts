import { describe, it, expect } from 'vitest'
import { fetchSession } from '@/lib/fetchSession'
import {
  computeCounts,
  computeDurationMs,
  computeSessionStats,
  extractKeyPrompts,
  extractMilestones,
  findFailureFixPairs,
  formatDuration,
} from '@/lib/stats'

describe('lib/stats', () => {
  it('computes duration and formatting across fixtures', async () => {
    const failFix = await fetchSession('fixture-fail-fix')
    expect(computeDurationMs(failFix)).toBe(1_122_000)
    expect(formatDuration(1_122_000)).toBe('18m 42s')

    const clean = await fetchSession('fixture-clean')
    expect(computeDurationMs(clean)).toBe(435_000)
    expect(formatDuration(435_000)).toBe('7m 15s')

    const longRun = await fetchSession('fixture-long')
    expect(computeDurationMs(longRun)).toBe(3_240_000)
    expect(formatDuration(3_240_000)).toBe('54m')
    expect(formatDuration(3_660_000)).toBe('1h 1m')
    expect(formatDuration(0)).toBe('0s')
  })

  it('computes step, command, file, and test pass/fail counts', async () => {
    const failFix = await fetchSession('fixture-fail-fix')
    const counts = computeCounts(failFix.steps)
    expect(counts.totalSteps).toBe(14)
    expect(counts.commandsRun).toBe(5)
    expect(counts.filesEdited).toBe(3)
    expect(counts.editedFiles).toEqual(['src/verify.ts', 'test/verify.test.ts', 'src/server.ts'])
    expect(counts.testsPassed).toBe(2)
    expect(counts.testsFailed).toBe(1)
    expect(counts.checksPassed).toBe(3)
    expect(counts.checksFailed).toBe(2)

    const clean = await fetchSession('fixture-clean')
    const cleanCounts = computeCounts(clean.steps)
    expect(cleanCounts.testsPassed).toBe(2)
    expect(cleanCounts.testsFailed).toBe(0)
    expect(cleanCounts.filesEdited).toBe(2)
  })

  it('extracts failure-to-fix pairs with step numbers and edited files', async () => {
    const failFix = await fetchSession('fixture-fail-fix')
    const pairs = findFailureFixPairs(failFix.steps)
    expect(pairs).toHaveLength(2)
    expect(pairs[0]).toMatchObject({
      failStep: 5,
      fixStep: 8,
      editedFiles: ['src/verify.ts'],
    })
    expect(pairs[1]).toMatchObject({
      failStep: 11,
      fixStep: 13,
      editedFiles: ['src/server.ts'],
    })

    const clean = await fetchSession('fixture-clean')
    expect(findFailureFixPairs(clean.steps)).toHaveLength(0)

    const longRun = await fetchSession('fixture-long')
    const longPairs = findFailureFixPairs(longRun.steps)
    expect(longPairs).toHaveLength(2)
    expect(longPairs[0].failStep).toBe(43)
    expect(longPairs[0].fixStep).toBe(47)
    expect(longPairs[1].failStep).toBe(105)
    expect(longPairs[1].fixStep).toBe(109)
  })

  it('extracts bounded milestones and shortened key prompts', async () => {
    const longRun = await fetchSession('fixture-long')
    const milestones = extractMilestones(longRun, 10)
    expect(milestones.length).toBeLessThanOrEqual(10)
    expect(milestones[0].kind).toBe('start')
    expect(milestones.at(-1)?.kind).toBe('ship')

    const prompts = extractKeyPrompts(longRun, 5)
    expect(prompts).toHaveLength(5)
    expect(prompts[0]).toContain('Build a real-time event gateway')

    const fullStats = computeSessionStats(longRun)
    expect(fullStats.counts.totalSteps).toBe(160)
    expect(fullStats.counts.filesEdited).toBe(12)
  })
})
