'use client'

import { useId, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { extractRunId } from '@/lib/runId'

export function ReceiptLookupForm() {
  const router = useRouter()
  const inputId = useId()
  const hintId = useId()
  const errorId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) {
      setError('Paste a NewTv.Dev session URL or run ID first.')
      inputRef.current?.focus()
      return
    }

    const runId = extractRunId(trimmed)
    if (!runId) {
      setError('Enter a valid NewTv.Dev link (e.g. https://newtv.dev/w/r...) or run ID.')
      inputRef.current?.focus()
      return
    }

    setError(null)
    setPending(true)
    router.push(`/r/${encodeURIComponent(runId)}`)
  }

  function handleTryExample() {
    setError(null)
    setPending(true)
    router.push('/r/fixture-fail-fix')
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-2">
        <label
          htmlFor={inputId}
          className="block font-mono text-xs font-semibold uppercase tracking-widest text-stone-700"
        >
          Public NewTv.Dev session link or run ID
        </label>
        <p id={hintId} className="text-sm text-stone-600">
          Accepts <span className="font-mono text-stone-800">newtv.dev/w/...</span>,{' '}
          <span className="font-mono text-stone-800">newtv.dev/#/watch/...</span>, or a run ID.
        </p>
        <input
          ref={inputRef}
          id={inputId}
          name="session"
          type="text"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            if (error) setError(null)
          }}
          placeholder="https://newtv.dev/w/r23b3d50ff066fbaaed48"
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          aria-invalid={error ? true : undefined}
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="go"
          required
          className="w-full min-h-12 rounded-sm border-2 border-stone-800 bg-white px-3.5 py-2.5 font-mono text-base text-stone-900 placeholder:text-stone-400"
        />
        {error ? (
          <p id={errorId} role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 flex-1 cursor-pointer rounded-sm bg-stone-900 px-5 py-3 font-mono text-sm font-semibold uppercase tracking-wider text-stone-50 transition hover:bg-stone-800 disabled:opacity-60"
        >
          {pending ? 'Printing Receipt…' : 'Generate Receipt'}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={handleTryExample}
          className="min-h-12 cursor-pointer rounded-sm border-2 border-stone-800 bg-stone-100 px-4 py-3 font-mono text-sm font-semibold uppercase tracking-wider text-stone-900 transition hover:bg-stone-200 disabled:opacity-60"
        >
          Try an example
        </button>
      </div>
    </form>
  )
}
