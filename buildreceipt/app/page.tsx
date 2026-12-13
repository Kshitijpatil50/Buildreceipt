import Link from 'next/link'
import { ReceiptLookupForm } from '@/components/ReceiptLookupForm'

const EXAMPLES = [
  {
    id: 'fixture-fail-fix',
    label: 'Failure → Fix Sample',
    meta: '14 steps · 2 fixes · 18m 42s',
  },
  {
    id: 'fixture-clean',
    label: 'Clean Build Sample',
    meta: '8 steps · 0 failures · 7m 15s',
  },
  {
    id: 'fixture-long',
    label: 'Long Session Sample',
    meta: '160 steps · 12 files · 54m',
  },
] as const

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 sm:py-16">
      <div className="receipt-edge-top" aria-hidden="true" />
      <article className="receipt-sheet border-x border-stone-300 px-5 py-7 sm:px-9 sm:py-10">
        <header className="border-b-2 border-dashed border-stone-400 pb-6">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-stone-600">
              BUILD RECEIPT // NEWTV.DEV
            </span>
            <span className="rounded-sm border border-stone-800 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-stone-800">
              PROOF OF WORK
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-950 sm:text-4xl">
            One-page receipts for AI coding sessions.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-stone-700">
            Paste any public <span className="font-mono text-stone-900">NewTv.Dev</span> broadcast
            link to generate a verifiable, secret-redacted build receipt with stats, milestones,
            hardest bug solved, and a downloadable PNG card.
          </p>
        </header>

        <section aria-labelledby="lookup-heading" className="py-6">
          <h2 id="lookup-heading" className="sr-only">
            Look up a NewTv.Dev session
          </h2>
          <ReceiptLookupForm />
        </section>

        <section aria-labelledby="examples-heading" className="border-t-2 border-dashed border-stone-400 pt-6">
          <h2
            id="examples-heading"
            className="font-mono text-xs font-bold uppercase tracking-widest text-stone-600"
          >
            Sample Receipts
          </h2>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {EXAMPLES.map((ex) => (
              <li key={ex.id}>
                <Link
                  href={`/r/${ex.id}`}
                  className="block rounded-sm border border-stone-300 bg-stone-50/80 p-3 transition hover:border-stone-800 hover:bg-white"
                >
                  <span className="block font-mono text-xs font-semibold text-stone-900">
                    {ex.label} →
                  </span>
                  <span className="mt-1 block font-mono text-[11px] text-stone-600">{ex.meta}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <footer className="mt-7 border-t border-dashed border-stone-300 pt-4 font-mono text-xs text-stone-600">
          Public sessions only · Secrets stripped automatically before display
        </footer>
      </article>
      <div className="receipt-edge-bottom" aria-hidden="true" />
    </main>
  )
}
