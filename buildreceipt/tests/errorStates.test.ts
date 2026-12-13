import { describe, it, expect, vi, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import ReceiptPage from '@/app/r/[id]/page'

describe('Stage 8 error states on /r/[id]', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders a clear message for an invalid link without a stack trace', async () => {
    const html = renderToStaticMarkup(
      await ReceiptPage({ params: Promise.resolve({ id: 'invalid-session-link' }) })
    )
    expect(html).toContain('Invalid Session Link')
    expect(html).not.toMatch(/\bat\s+\S+\s+\(/)
    expect(html).not.toContain('SessionError:')
  })

  it('renders a clear message when the session is private or missing (404)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ error: 'Not found' }), { status: 404 }))
    )
    const html = renderToStaticMarkup(
      await ReceiptPage({ params: Promise.resolve({ id: 'r00000000000000000000' }) })
    )
    expect(html).toContain('Session Private or Not Found')
    expect(html).not.toContain('Error:')
  })

  it('renders a clear message on API failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('ECONNREFUSED 127.0.0.1:443')
      })
    )
    const html = renderToStaticMarkup(
      await ReceiptPage({ params: Promise.resolve({ id: 'r23b3d50ff066fbaaed48' }) })
    )
    expect(html).toContain('NewTv.Dev Temporarily Unavailable')
    expect(html).not.toContain('ECONNREFUSED')
  })

  it('renders a clear message on an empty session', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              id: 'r11111111111111111111',
              goal: 'Started session',
              steps: [],
            }),
            { status: 200 }
          )
      )
    )
    const html = renderToStaticMarkup(
      await ReceiptPage({ params: Promise.resolve({ id: 'r11111111111111111111' }) })
    )
    expect(html).toContain('No Steps Recorded Yet')
  })
})
