'use client'

import { useState } from 'react'

interface ReceiptActionsProps {
  id: string
  sourceUrl: string
  isFixture?: boolean
}

export function ReceiptActions({ id, sourceUrl, isFixture }: ReceiptActionsProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    const shareUrl = `${window.location.origin}/r/${encodeURIComponent(id)}`
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={handleCopy}
        className="min-h-11 cursor-pointer rounded-sm bg-stone-900 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-stone-50 transition hover:bg-stone-800"
      >
        {copied ? 'Copied Link ✓' : 'Copy Share Link'}
      </button>

      <a
        href={`/api/og?id=${encodeURIComponent(id)}&download=1`}
        download={`buildreceipt-${id}.png`}
        className="inline-flex min-h-11 items-center rounded-sm border-2 border-stone-800 bg-white px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-stone-900 transition hover:bg-stone-100"
      >
        Download PNG Card
      </a>

      {!isFixture ? (
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded-sm border border-stone-400 px-3.5 py-2 font-mono text-xs font-medium uppercase tracking-wider text-stone-700 transition hover:border-stone-700 hover:text-stone-900"
        >
          Watch on NewTv.Dev ↗
        </a>
      ) : null}

      <span className="sr-only" aria-live="polite">
        {copied ? 'Share link copied to clipboard.' : ''}
      </span>
    </div>
  )
}
