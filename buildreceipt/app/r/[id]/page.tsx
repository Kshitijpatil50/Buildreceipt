import type { Metadata } from 'next'
import Link from 'next/link'
import { SessionError, type SessionErrorCode } from '@/lib/fetchSession'
import { buildReceipt } from '@/lib/receipt'
import { formatDuration } from '@/lib/stats'
import { ReceiptActions } from '@/components/ReceiptActions'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ id: string }>
}

const ERROR_COPY: Record<SessionErrorCode, { title: string; detail: string; hint: string }> = {
  INVALID_LINK: {
    title: 'Invalid Session Link',
    detail: 'That does not look like a valid NewTv.Dev broadcast link or run ID.',
    hint: 'Paste a URL like https://newtv.dev/w/r23b3d50ff066fbaaed48 or try one of the sample receipts.',
  },
  NOT_FOUND_OR_PRIVATE: {
    title: 'Session Private or Not Found',
    detail: 'This broadcast is either private or does not exist on NewTv.Dev.',
    hint: 'Only public NewTv.Dev sessions can be turned into BuildReceipts. Ask the author to publish it or share a public link.',
  },
  API_ERROR: {
    title: 'NewTv.Dev Temporarily Unavailable',
    detail: 'Could not fetch this session from api.newtv.dev right now.',
    hint: 'Wait a moment and refresh the page, or test with a sample receipt below.',
  },
  EMPTY_SESSION: {
    title: 'No Steps Recorded Yet',
    detail: 'This public session exists, but it has 0 recorded steps so far.',
    hint: 'If the session is still live, check back after the agent runs its first commands or edits.',
  },
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const decodedId = decodeURIComponent(id)
  const ogImageUrl = `/api/og?id=${encodeURIComponent(decodedId)}`

  try {
    const receipt = await buildReceipt(decodedId)
    const title = `${receipt.session.project ?? receipt.session.agent.name} — BuildReceipt`
    const description = `${receipt.summary.headline} (${receipt.stats.durationFormatted}, ${receipt.stats.counts.totalSteps} steps, ${receipt.stats.counts.filesEdited} files edited)`
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: 'article',
        images: [{ url: ogImageUrl, width: 1200, height: 630, alt: title }],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [ogImageUrl],
      },
    }
  } catch {
    return {
      title: 'Session Unavailable',
      description: 'BuildReceipt turns public NewTv.Dev coding sessions into shareable receipts.',
    }
  }
}

function formatUtcDate(iso: string): string {
  const ts = Date.parse(iso)
  if (!Number.isFinite(ts)) return 'Unknown date'
  return new Date(ts).toISOString().replace('T', ' ').slice(0, 16) + ' UTC'
}

export default async function ReceiptPage({ params }: PageProps) {
  const { id } = await params
  const decodedId = decodeURIComponent(id)

  let receipt = null
  let errorCode: SessionErrorCode | null = null

  try {
    receipt = await buildReceipt(decodedId)
  } catch (err) {
    errorCode = err instanceof SessionError ? err.code : 'API_ERROR'
  }

  if (!receipt || errorCode) {
    const info = ERROR_COPY[errorCode ?? 'API_ERROR']
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <div className="receipt-edge-top" aria-hidden="true" />
        <article className="receipt-sheet border-x border-stone-300 px-6 py-8 sm:px-9">
          <div className="flex items-center justify-between border-b-2 border-dashed border-stone-400 pb-4">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-stone-600">
              BUILD RECEIPT // ERROR
            </span>
            <span className="rounded-sm border border-red-800 bg-red-50 px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-red-800">
              {errorCode ?? 'API_ERROR'}
            </span>
          </div>

          <h1 className="mt-6 text-2xl font-bold text-stone-950">{info.title}</h1>
          <p className="mt-2 text-base text-stone-700">{info.detail}</p>
          <p className="mt-2 text-sm text-stone-600">{info.hint}</p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-sm bg-stone-900 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-stone-50 hover:bg-stone-800"
            >
              ← Paste Another Link
            </Link>
            <Link
              href="/r/fixture-fail-fix"
              className="inline-flex min-h-11 items-center rounded-sm border-2 border-stone-800 bg-white px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-stone-900 hover:bg-stone-100"
            >
              View Sample Receipt
            </Link>
          </div>
        </article>
        <div className="receipt-edge-bottom" aria-hidden="true" />
      </main>
    )
  }

  const { session, stats, summary } = receipt
  const { counts, milestones, keyPrompts } = stats
  const statusLabel = session.live
    ? 'LIVE SESSION'
    : session.status === 'done'
      ? 'VERIFIED DONE'
      : session.status.toUpperCase()

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center justify-between font-mono text-xs text-stone-700">
        <Link href="/" className="underline decoration-stone-400 underline-offset-4 hover:text-stone-950">
          ← New Receipt
        </Link>
        <span>ID: {session.id}</span>
      </nav>

      <div className="receipt-edge-top" aria-hidden="true" />
      <article className="receipt-sheet border-x border-stone-300 px-5 py-7 sm:px-9 sm:py-9">
        {/* Header */}
        <header className="border-b-2 border-dashed border-stone-400 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-stone-600">
              BUILD RECEIPT
            </span>
            <span className="rounded-sm border border-stone-900 px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-stone-900">
              {statusLabel}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold leading-snug tracking-tight text-stone-950 sm:text-[1.65rem]">
            {summary.headline}
          </h1>

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono text-xs text-stone-700 sm:grid-cols-3">
            <div>
              <dt className="text-[10px] uppercase tracking-wider text-stone-500">Agent</dt>
              <dd className="font-semibold text-stone-900">
                {session.agent.name}
                {session.agent.model ? ` · ${session.agent.model}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-wider text-stone-500">Project</dt>
              <dd className="font-semibold text-stone-900">{session.project ?? 'workspace'}</dd>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <dt className="text-[10px] uppercase tracking-wider text-stone-500">Started</dt>
              <dd className="font-semibold text-stone-900">{formatUtcDate(session.startedAt)}</dd>
            </div>
          </dl>
        </header>

        {/* Stats */}
        <section aria-labelledby="stats-heading" className="border-b-2 border-dashed border-stone-400 py-5">
          <div className="flex items-center justify-between">
            <h2 id="stats-heading" className="font-mono text-xs font-bold uppercase tracking-widest text-stone-600">
              Session Ledger
            </h2>
            <span className="font-mono text-[11px] text-stone-500">
              Summary: {summary.source === 'gemini' ? 'Gemini AI' : 'Deterministic'}
            </span>
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-3 font-mono sm:grid-cols-3">
            <div className="rounded-sm border border-stone-300 bg-stone-50 px-3 py-2.5">
              <dt className="text-[11px] uppercase tracking-wider text-stone-600">Duration</dt>
              <dd className="mt-0.5 text-lg font-bold tabular-nums text-stone-950">
                {stats.durationFormatted}
              </dd>
            </div>
            <div className="rounded-sm border border-stone-300 bg-stone-50 px-3 py-2.5">
              <dt className="text-[11px] uppercase tracking-wider text-stone-600">Steps</dt>
              <dd className="mt-0.5 text-lg font-bold tabular-nums text-stone-950">
                {counts.totalSteps}
              </dd>
            </div>
            <div className="rounded-sm border border-stone-300 bg-stone-50 px-3 py-2.5">
              <dt className="text-[11px] uppercase tracking-wider text-stone-600">Commands</dt>
              <dd className="mt-0.5 text-lg font-bold tabular-nums text-stone-950">
                {counts.commandsRun}
              </dd>
            </div>
            <div className="rounded-sm border border-stone-300 bg-stone-50 px-3 py-2.5">
              <dt className="text-[11px] uppercase tracking-wider text-stone-600">Files Edited</dt>
              <dd className="mt-0.5 text-lg font-bold tabular-nums text-stone-950">
                {counts.filesEdited}
              </dd>
            </div>
            <div className="rounded-sm border border-emerald-300 bg-emerald-50/60 px-3 py-2.5">
              <dt className="text-[11px] uppercase tracking-wider text-emerald-800">Tests Passed</dt>
              <dd className="mt-0.5 text-lg font-bold tabular-nums text-emerald-950">
                {counts.testsPassed}
              </dd>
            </div>
            <div className="rounded-sm border border-amber-300 bg-amber-50/70 px-3 py-2.5">
              <dt className="text-[11px] uppercase tracking-wider text-amber-900">Tests Failed</dt>
              <dd className="mt-0.5 text-lg font-bold tabular-nums text-amber-950">
                {counts.testsFailed}
              </dd>
            </div>
          </dl>
        </section>

        {/* Hardest Problem Solved */}
        <section aria-labelledby="hardest-heading" className="border-b-2 border-dashed border-stone-400 py-5">
          <h2 id="hardest-heading" className="font-mono text-xs font-bold uppercase tracking-widest text-stone-600">
            Hardest Problem Solved
          </h2>
          {summary.hardestProblem ? (
            <div className="mt-3 rounded-sm border-2 border-stone-800 bg-amber-50/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold text-stone-900">
                <span>
                  STEP #{summary.hardestProblem.failStep} FAIL → STEP #{summary.hardestProblem.fixStep} PASS
                </span>
                {summary.hardestProblem.editedFiles.length > 0 ? (
                  <span className="text-stone-600">
                    {summary.hardestProblem.editedFiles.slice(0, 3).join(', ')}
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-stone-800">
                {summary.hardestProblem.explanation}
              </p>
            </div>
          ) : (
            <p className="mt-2.5 font-mono text-sm text-stone-700">
              Clean build — 0 failing checks or test errors encountered.
            </p>
          )}
        </section>

        {/* Timeline of Milestones */}
        <section aria-labelledby="timeline-heading" className="border-b-2 border-dashed border-stone-400 py-5">
          <h2 id="timeline-heading" className="font-mono text-xs font-bold uppercase tracking-widest text-stone-600">
            Milestone Timeline
          </h2>
          <ol className="mt-3 space-y-2.5">
            {milestones.map((m, idx) => (
              <li
                key={`${m.stepIndex}-${m.kind}-${idx}`}
                className="flex items-baseline gap-3 text-sm"
              >
                <span className="w-16 shrink-0 font-mono text-xs tabular-nums text-stone-500">
                  +{formatDuration(m.t)}
                </span>
                <span className="w-14 shrink-0 font-mono text-[11px] font-bold uppercase text-stone-700">
                  {m.stepIndex > 0 ? `#${m.stepIndex}` : 'START'}
                </span>
                <span className="min-w-0 flex-1 text-stone-900">
                  <span className="mr-1.5 inline-block rounded-sm border border-stone-300 bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-stone-700">
                    {m.kind}
                  </span>
                  {m.text}
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Key Prompts */}
        <section aria-labelledby="prompts-heading" className="border-b-2 border-dashed border-stone-400 py-5">
          <h2 id="prompts-heading" className="font-mono text-xs font-bold uppercase tracking-widest text-stone-600">
            Key Prompts ({keyPrompts.length})
          </h2>
          <ol className="mt-3 space-y-2">
            {keyPrompts.map((prompt, idx) => (
              <li key={idx} className="flex gap-2.5 text-sm leading-relaxed text-stone-800">
                <span className="font-mono text-xs font-bold text-stone-500">0{idx + 1}.</span>
                <span>{prompt}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Files Touched */}
        {counts.editedFiles.length > 0 ? (
          <section aria-labelledby="files-heading" className="border-b-2 border-dashed border-stone-400 py-5">
            <h2 id="files-heading" className="font-mono text-xs font-bold uppercase tracking-widest text-stone-600">
              Files Edited ({counts.editedFiles})
            </h2>
            <ul className="mt-2.5 flex flex-wrap gap-1.5 font-mono text-xs">
              {counts.editedFiles.slice(0, 12).map((file) => (
                <li
                  key={file}
                  className="rounded-sm border border-stone-300 bg-stone-50 px-2 py-1 text-stone-800"
                >
                  {file}
                </li>
              ))}
              {counts.editedFiles.length > 12 ? (
                <li className="px-2 py-1 text-stone-600">
                  +{counts.editedFiles.length - 12} more
                </li>
              ) : null}
            </ul>
          </section>
        ) : null}

        {/* Actions */}
        <footer className="pt-5">
          <ReceiptActions id={session.id} sourceUrl={session.sourceUrl} isFixture={session.isFixture} />
          <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-stone-500">
            Redacted before display · Built with BuildReceipt
          </p>
        </footer>
      </article>
      <div className="receipt-edge-bottom" aria-hidden="true" />
    </main>
  )
}
