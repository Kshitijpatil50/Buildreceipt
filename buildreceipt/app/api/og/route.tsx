import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'
import { SessionError } from '@/lib/fetchSession'
import { buildReceipt } from '@/lib/receipt'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')?.trim() ?? ''
  const download = searchParams.get('download') === '1'

  try {
    const receipt = await buildReceipt(id)
    const { session, stats, summary } = receipt
    const { counts } = stats
    const safeFileId = session.id.replace(/[^a-zA-Z0-9_-]/g, '')

    const headers: Record<string, string> = {
      'Cache-Control': session.live ? 'no-store' : 'public, max-age=300',
    }
    if (download) {
      headers['Content-Disposition'] = `attachment; filename="buildreceipt-${safeFileId}.png"`
    }

    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            backgroundColor: '#e9e5dc',
            padding: '36px',
            fontFamily: 'sans-serif',
            color: '#161614',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              flex: 1,
              backgroundColor: '#fcfaf5',
              border: '2px solid #161614',
              padding: '36px 42px',
            }}
          >
            {/* Top Bar */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '2px dashed #a8a29e',
                paddingBottom: '16px',
              }}
            >
              <div style={{ display: 'flex', fontSize: 18, fontWeight: 700, letterSpacing: 3, color: '#57534e' }}>
                BUILD RECEIPT // NEWTV.DEV
              </div>
              <div
                style={{
                  display: 'flex',
                  border: '2px solid #161614',
                  padding: '4px 12px',
                  fontSize: 16,
                  fontWeight: 700,
                }}
              >
                {session.live ? 'LIVE SESSION' : 'VERIFIED BUILD'}
              </div>
            </div>

            {/* Headline & Agent */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '18px' }}>
              <div style={{ display: 'flex', fontSize: 38, fontWeight: 800, lineHeight: 1.2, color: '#0c0a09' }}>
                {summary.headline}
              </div>
              <div style={{ display: 'flex', gap: '24px', fontSize: 20, color: '#44403c' }}>
                <span>Agent: {session.agent.name}</span>
                <span>Project: {session.project ?? 'workspace'}</span>
                <span>ID: {session.id}</span>
              </div>
            </div>

            {/* Stats Row */}
            <div
              style={{
                display: 'flex',
                gap: '16px',
                marginTop: '22px',
                borderTop: '2px dashed #a8a29e',
                borderBottom: '2px dashed #a8a29e',
                padding: '20px 0',
              }}
            >
              {[
                ['DURATION', stats.durationFormatted],
                ['STEPS', String(counts.totalSteps)],
                ['COMMANDS', String(counts.commandsRun)],
                ['FILES', String(counts.filesEdited)],
                ['TESTS PASS', String(counts.testsPassed)],
                ['TESTS FAIL', String(counts.testsFailed)],
              ].map(([label, val]) => (
                <div
                  key={label}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    backgroundColor: '#f5f5f4',
                    border: '1px solid #d6d3d1',
                    padding: '12px 14px',
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#57534e', letterSpacing: 1 }}>
                    {label}
                  </span>
                  <span style={{ fontSize: 28, fontWeight: 800, marginTop: '4px', color: '#161614' }}>
                    {val}
                  </span>
                </div>
              ))}
            </div>

            {/* Hardest Problem */}
            <div style={{ display: 'flex', flexDirection: 'column', marginTop: '16px', gap: '6px' }}>
              <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: 2, color: '#57534e' }}>
                HARDEST PROBLEM SOLVED
              </span>
              <span style={{ fontSize: 20, color: '#1c1917', lineHeight: 1.35 }}>
                {summary.hardestProblem
                  ? `Step #${summary.hardestProblem.failStep} -> #${summary.hardestProblem.fixStep}: ${summary.hardestProblem.explanation}`
                  : 'Clean build — 0 failing checks encountered.'}
              </span>
            </div>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        headers,
      }
    )
  } catch (err) {
    const status =
      err instanceof SessionError && (err.code === 'INVALID_LINK' || err.code === 'NOT_FOUND_OR_PRIVATE')
        ? 404
        : 500
    const message = err instanceof SessionError ? err.message : 'Unable to generate BuildReceipt card.'

    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: '#e9e5dc',
            padding: '48px',
            color: '#161614',
            fontFamily: 'sans-serif',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#fcfaf5',
              border: '2px solid #161614',
              padding: '40px 48px',
              maxWidth: '900px',
            }}
          >
            <div style={{ display: 'flex', fontSize: 20, fontWeight: 700, letterSpacing: 2, color: '#57534e' }}>
              BUILD RECEIPT // UNAVAILABLE
            </div>
            <div style={{ display: 'flex', fontSize: 34, fontWeight: 800, marginTop: '18px' }}>
              {message}
            </div>
          </div>
        </div>
      ),
      { width: 1200, height: 630, status }
    )
  }
}
