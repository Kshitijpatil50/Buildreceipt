import type { NormalizedSession, Step } from '@/lib/fetchSession'

const SECRET_PATTERNS: RegExp[] = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
  /\b(?:sk|pk|rk)[-_](?:live|test|proj|ant|or)?[-_]?[A-Za-z0-9_-]{12,}/g,
  /\bntv_[0-9a-f]{20,}/g,
  /\bmem_[0-9a-f]{40}\b/g,
  /\bgh[pousr]_[A-Za-z0-9]{16,}/g,
  /\bgithub_pat_[A-Za-z0-9_]{16,}/g,
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/g,
  /\bAIza[0-9A-Za-z_-]{20,}/g,
  /\bglpat-[A-Za-z0-9_-]{16,}/g,
  /\bnpm_[A-Za-z0-9]{20,}/g,
  /\bhf_[A-Za-z0-9]{20,}/g,
  /\bwhsec_[A-Za-z0-9+/=]{16,}/g,
  /\bsb_(?:secret|publishable)_[A-Za-z0-9_-]{16,}/g,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g,
  /\b(?=[A-Za-z0-9+_-]*\d)(?=[A-Za-z0-9+_-]*[g-zG-Z])[A-Za-z0-9+_-]{40,}={0,2}/g,
]

const URL_CREDENTIALS_RE = /(\b[a-z][a-z0-9+.-]*:\/\/)[^\s/:@]+:[^\s/@]+@/gi
const ASSIGNMENT_RE =
  /((?:api[_-]?key|secret|token|password|passwd|pwd|auth|authorization|bearer|credential|private[_-]?key|access[_-]?key|client[_-]?secret|gemini_api_key)[A-Za-z0-9_]*["']?\s*[:=]\s*["']?(?:Bearer\s+)?)([^\s"',;}{]{4,})/gi
const BEARER_RE = /(\bBearer\s+)[A-Za-z0-9._~+/-]{10,}=*/gi
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g

/**
 * Strips credentials, API keys, tokens, emails, and passwords from text.
 */
export function redactText(value: string): string {
  if (!value) return value
  let out = value
  out = out.replace(URL_CREDENTIALS_RE, '$1[redacted]@')
  out = out.replace(ASSIGNMENT_RE, '$1[redacted]')
  out = out.replace(BEARER_RE, '$1[redacted]')
  for (const pattern of SECRET_PATTERNS) {
    out = out.replace(pattern, '[redacted]')
  }
  out = out.replace(EMAIL_RE, '[redacted-email]')
  return out
}

function redactStep(step: Step): Step {
  return {
    ...step,
    text: redactText(step.text),
    ...(step.command !== undefined ? { command: redactText(step.command) } : {}),
    ...(step.output !== undefined ? { output: redactText(step.output) } : {}),
    ...(step.url !== undefined ? { url: redactText(step.url) } : {}),
    ...(step.title !== undefined ? { title: redactText(step.title) } : {}),
    files: step.files.map((file) => ({
      ...file,
      path: redactText(file.path),
      ...(file.diff !== undefined ? { diff: redactText(file.diff) } : {}),
    })),
  }
}

/**
 * Returns a redacted copy of a NormalizedSession safe for public rendering.
 */
export function redactSession(session: NormalizedSession): NormalizedSession {
  return {
    ...session,
    goal: redactText(session.goal),
    answer: session.answer !== null ? redactText(session.answer) : null,
    steps: session.steps.map(redactStep),
  }
}
