const FIXTURE_SET = new Set(['fixture-fail-fix', 'fixture-clean', 'fixture-long'])
const RUN_ID_RE = /^r[a-z0-9]{10,40}$/i

/**
 * Extracts a NewTv.Dev run ID (or built-in fixture ID) from a watch URL,
 * API trajectory URL, or bare ID. Any private key segment is stripped.
 */
export function extractRunId(rawInput: string): string | null {
  const input = String(rawInput ?? '').trim()
  if (!input) return null

  if (FIXTURE_SET.has(input)) return input
  if (RUN_ID_RE.test(input)) return input.toLowerCase()

  try {
    const url = new URL(input.startsWith('http') ? input : `https://${input}`)
    const host = url.hostname.toLowerCase()
    if (!host.endsWith('newtv.dev') && host !== 'localhost') return null

    const hashMatch = url.hash.match(/^#\/watch\/([a-z0-9-]+)/i)
    if (hashMatch) {
      const candidate = hashMatch[1]
      if (FIXTURE_SET.has(candidate)) return candidate
      if (RUN_ID_RE.test(candidate)) return candidate.toLowerCase()
    }

    const shortMatch = url.pathname.match(/^\/w\/([a-z0-9-]+)\/?$/i)
    if (shortMatch) {
      const candidate = shortMatch[1]
      if (FIXTURE_SET.has(candidate)) return candidate
      if (RUN_ID_RE.test(candidate)) return candidate.toLowerCase()
    }

    const apiMatch = url.pathname.match(/^\/(?:v1|api)\/runs\/([a-z0-9-]+)(?:\/trajectory(?:\.md)?)?\/?$/i)
    if (apiMatch) {
      const candidate = apiMatch[1]
      if (FIXTURE_SET.has(candidate)) return candidate
      if (RUN_ID_RE.test(candidate)) return candidate.toLowerCase()
    }

    const receiptMatch = url.pathname.match(/^\/r\/([a-z0-9-]+)\/?$/i)
    if (receiptMatch) {
      const candidate = receiptMatch[1]
      if (FIXTURE_SET.has(candidate)) return candidate
      if (RUN_ID_RE.test(candidate)) return candidate.toLowerCase()
    }
  } catch {
    return null
  }

  return null
}
