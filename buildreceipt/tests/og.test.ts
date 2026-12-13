import { describe, it, expect } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from '@/app/api/og/route'

describe('GET /api/og', () => {
  it('renders a valid PNG card for a fixture session and supports download=1', async () => {
    const req = new NextRequest('http://localhost:3000/api/og?id=fixture-fail-fix&download=1')
    const res = await GET(req)

    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('image/png')
    expect(res.headers.get('content-disposition')).toContain('buildreceipt-fixture-fail-fix.png')

    const buf = new Uint8Array(await res.arrayBuffer())
    // PNG magic bytes: 89 50 4E 47
    expect(buf[0]).toBe(0x89)
    expect(buf[1]).toBe(0x50)
    expect(buf[2]).toBe(0x4e)
    expect(buf[3]).toBe(0x47)
  })

  it('returns 404 PNG card for invalid session IDs without throwing', async () => {
    const req = new NextRequest('http://localhost:3000/api/og?id=not-valid')
    const res = await GET(req)

    expect(res.status).toBe(404)
    expect(res.headers.get('content-type')).toContain('image/png')
  })
})
