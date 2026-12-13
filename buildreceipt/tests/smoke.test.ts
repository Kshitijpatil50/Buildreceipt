import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

describe('stage 1 scaffold', () => {
  it('includes docs/DATA.md', () => {
    const doc = readFileSync(path.resolve(process.cwd(), 'docs/DATA.md'), 'utf8')
    expect(doc).toContain('/v1/runs/:id/trajectory')
  })
})
