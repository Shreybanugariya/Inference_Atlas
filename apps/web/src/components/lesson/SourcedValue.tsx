import type { Sourced } from '@/data/types'

/**
 * Shows a value from src/data with its source on hover, and an "unverified" badge when
 * the value has not been checked against a primary source.
 */
export function SourcedValue({ value, fact }: { value: string; fact: Sourced }) {
  return (
    <span className="inline-flex items-center gap-1">
      <a
        href={fact.source}
        target="_blank"
        rel="noreferrer"
        title={`Source: ${fact.source}\nChecked: ${fact.verifiedOn}${fact.note ? `\n${fact.note}` : ''}`}
        className="font-mono underline decoration-slate-600 decoration-dotted underline-offset-2 hover:decoration-sky-400"
      >
        {value}
      </a>
      {!fact.verified && <UnverifiedBadge />}
    </span>
  )
}

export function UnverifiedBadge() {
  return (
    <span
      className="rounded bg-amber-500/15 px-1 text-[9px] font-semibold tracking-wide text-amber-300 uppercase"
      title="Not yet checked against a primary source"
    >
      unverified
    </span>
  )
}
