import { describe, it, expect } from 'vitest'
import { normalizeTrajectory } from '@/lib/fetchSession'
import { redactSession, redactText } from '@/lib/redact'

describe('lib/redact', () => {
  it('strips API keys, JWTs, Bearer tokens, URL passwords, assignments, and emails', () => {
    const sample = [
      'GEMINI_API_KEY=AIzaSyDummyKeyValue1234567890abcd',
      'Authorization: Bearer my-super-secret-jwt-token-value',
      'password: "correcthorsebatterystaple"',
      'https://alice:hunter2@db.example.com/prod',
      'Contact founder@example.org for access',
      'sk-proj-abcdefghijklmnopqrstuvwxyz123456',
      'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U',
    ].join('\n')

    const cleaned = redactText(sample)
    expect(cleaned).not.toContain('AIzaSyDummyKeyValue1234567890abcd')
    expect(cleaned).not.toContain('my-super-secret-jwt-token-value')
    expect(cleaned).not.toContain('correcthorsebatterystaple')
    expect(cleaned).not.toContain('hunter2')
    expect(cleaned).not.toContain('founder@example.org')
    expect(cleaned).not.toContain('sk-proj-abcdefghijklmnopqrstuvwxyz123456')
    expect(cleaned).not.toContain('eyJhbGciOiJIUzI1NiJ9')
    expect(cleaned).toContain('[redacted]')
    expect(cleaned).toContain('[redacted-email]')
  })

  it('preserves npm scoped package names and clean code paths', () => {
    const clean = 'npm install @tailwindcss/turbopack @types/node && edit src/app/page.tsx'
    expect(redactText(clean)).toBe(clean)
  })

  it('redacts deliberately leaky sessions end-to-end', () => {
    const leaky = normalizeTrajectory({
      id: 'rleaky00000000000001',
      goal: 'Debug login for admin@acme.io with token=ghp_1234567890abcdef123456',
      answer: 'Fixed auth with key sk_test_51abcdef1234567890',
      steps: [
        {
          t: 1000,
          type: 'command',
          text: 'Test curl with Bearer token',
          input: { command: 'curl -H "Authorization: Bearer abcdef1234567890" https://user:secretpass@api.acme.io/v1' },
          output: 'Failed for dev@acme.io: invalid password=letmein123',
          ok: false,
        },
        {
          t: 2000,
          type: 'edit',
          text: 'Updated .env.local',
          files: [{ path: 'config.ts', change: 'edited', diff: '+ const k = "AIzaSyFakeGoogleKey9876543210xyz"' }],
        },
      ],
    })

    const safe = redactSession(leaky)
    expect(safe.goal).not.toContain('admin@acme.io')
    expect(safe.goal).not.toContain('ghp_1234567890abcdef123456')
    expect(safe.answer).not.toContain('sk_test_51abcdef1234567890')
    expect(safe.steps[0].command).not.toContain('abcdef1234567890')
    expect(safe.steps[0].command).not.toContain('secretpass')
    expect(safe.steps[0].output).not.toContain('dev@acme.io')
    expect(safe.steps[0].output).not.toContain('letmein123')
    expect(safe.steps[1].files[0].diff).not.toContain('AIzaSyFakeGoogleKey9876543210xyz')
  })
})
