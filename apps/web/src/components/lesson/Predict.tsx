import { useId, useState } from 'react'

interface Props {
  question: string
  answer: number
  unit: string
  explain: string
  /** Within this percentage counts as close. */
  tolerancePct?: number
}

/** "Predict, then reveal": commit to a guess before the viz shows the answer. */
export function Predict({ question, answer, unit, explain, tolerancePct = 25 }: Props) {
  const id = useId()
  const [guess, setGuess] = useState('')
  const [revealed, setRevealed] = useState(false)
  const g = Number(guess)
  const valid = guess.trim() !== '' && Number.isFinite(g)
  const ratio = valid && answer !== 0 && g !== 0 ? g / answer : null
  const offPct = valid && answer !== 0 ? Math.abs(g - answer) / Math.abs(answer) * 100 : null
  const close = offPct !== null && offPct <= tolerancePct

  return (
    <div className="not-prose my-6 rounded-xl border border-fuchsia-500/40 bg-fuchsia-500/[0.04] p-4">
      <p className="text-xs font-semibold tracking-wide text-fuchsia-300 uppercase">Predict first</p>
      <label htmlFor={id} className="mt-1 block text-slate-100">
        {question}
      </label>
      <form
        className="mt-3 flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) setRevealed(true)
        }}
      >
        <input
          id={id}
          inputMode="decimal"
          value={guess}
          onChange={(e) => {
            setGuess(e.target.value)
            setRevealed(false)
          }}
          placeholder="Your guess"
          className="w-36 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-base text-slate-100"
        />
        <span className="text-sm text-slate-400">{unit}</span>
        <button type="submit" disabled={!valid} className="rounded-md bg-fuchsia-500 px-3 py-2 text-sm font-semibold text-slate-950 disabled:opacity-40">
          Reveal
        </button>
      </form>
      {revealed && (
        <div className="mt-3 text-sm text-slate-200" aria-live="polite">
          <p>
            <span className="font-mono text-base text-slate-50">
              {answer.toLocaleString('en-US')} {unit}
            </span>{' '}
            <span className={close ? 'text-emerald-400' : 'text-amber-400'}>
              {close
                ? `Close: within ${offPct!.toFixed(0)}%.`
                : ratio && ratio > 0
                  ? `You were ${ratio >= 1 ? `${ratio.toFixed(1)}x too high` : `${(1 / ratio).toFixed(1)}x too low`}.`
                  : `Off by ${offPct?.toFixed(0)}%.`}
            </span>
          </p>
          <p className="mt-1 text-slate-300">{explain}</p>
        </div>
      )}
    </div>
  )
}
