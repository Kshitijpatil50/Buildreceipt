import { fetchSession, type NormalizedSession } from '@/lib/fetchSession'
import { redactSession } from '@/lib/redact'
import { computeSessionStats, type SessionStats } from '@/lib/stats'
import { summarizeSession, type ReceiptSummary, type SummarizeOptions } from '@/lib/summarize'

export interface ReceiptData {
  session: NormalizedSession
  stats: SessionStats
  summary: ReceiptSummary
  sharePath: string
}

/**
 * Fetches, redacts, computes stats, and summarizes a public NewTv.Dev session.
 */
export async function buildReceipt(
  idOrUrl: string,
  options?: {
    fetchImpl?: typeof fetch
    summarizeOptions?: SummarizeOptions
  }
): Promise<ReceiptData> {
  const raw = await fetchSession(idOrUrl, { fetchImpl: options?.fetchImpl })
  const session = redactSession(raw)
  const stats = computeSessionStats(session)
  const summary = await summarizeSession(session, stats, options?.summarizeOptions)

  return {
    session,
    stats,
    summary,
    sharePath: `/r/${encodeURIComponent(session.id)}`,
  }
}
