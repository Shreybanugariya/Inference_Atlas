import { useEffect, useState, type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'

export interface Step {
  caption: string
}

interface Props<S extends Step> {
  steps: S[]
  /** Renders the visual for the current step. `reduced` is true when the user prefers less motion. */
  children: (step: S, index: number, reduced: boolean) => ReactNode
  label: string
  intervalMs?: number
}

const SPEEDS = [0.5, 1, 2] as const

/**
 * Generic step-through player. Steps are data, so any visualization can be scrubbed,
 * replayed, and tested. Keyboard: Space play/pause, Left/Right step, Home reset.
 */
export function StepPlayer<S extends Step>({ steps, children, label, intervalMs = 2200 }: Props<S>) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1)
  const reduced = Boolean(useReducedMotion())
  const last = steps.length - 1
  const safeIndex = Math.min(index, last)
  const step = steps[safeIndex]

  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => {
      if (safeIndex >= last) setPlaying(false)
      else setIndex(safeIndex + 1)
    }, intervalMs / speed)
    return () => clearTimeout(t)
  }, [playing, safeIndex, last, intervalMs, speed])

  if (!step) return null

  const go = (i: number) => setIndex(Math.max(0, Math.min(last, i)))
  const togglePlay = () => {
    if (safeIndex >= last) {
      setIndex(0)
      setPlaying(true)
    } else setPlaying((p) => !p)
  }

  return (
    <section
      aria-label={label}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
        if (e.key === ' ') {
          e.preventDefault()
          togglePlay()
        } else if (e.key === 'ArrowRight') go(safeIndex + 1)
        else if (e.key === 'ArrowLeft') go(safeIndex - 1)
        else if (e.key === 'Home') go(0)
      }}
      className="not-prose my-6 rounded-xl border border-slate-800 bg-slate-950/70 outline-none focus-visible:ring-2 focus-visible:ring-sky-500/60"
    >
      <div className="p-3 sm:p-5">{children(step, safeIndex, reduced)}</div>
      <div className="border-t border-slate-800 px-3 py-3 sm:px-5">
        <p className="min-h-[3rem] text-sm leading-relaxed text-slate-200" aria-live="polite">
          <span className="mr-2 font-mono text-xs text-slate-500">
            {safeIndex + 1}/{steps.length}
          </span>
          {step.caption}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <CtrlButton onClick={() => { setPlaying(false); go(0) }} label="Reset">&#x21BA;</CtrlButton>
          <CtrlButton onClick={() => go(safeIndex - 1)} label="Previous step" disabled={safeIndex === 0}>&#x2039;</CtrlButton>
          <CtrlButton onClick={togglePlay} label={playing ? 'Pause' : 'Play'} wide>
            {playing ? 'Pause' : safeIndex >= last ? 'Replay' : 'Play'}
          </CtrlButton>
          <CtrlButton onClick={() => go(safeIndex + 1)} label="Next step" disabled={safeIndex === last}>&#x203A;</CtrlButton>
          <input
            type="range"
            min={0}
            max={last}
            value={safeIndex}
            onChange={(e) => { setPlaying(false); go(Number(e.target.value)) }}
            aria-label="Scrub steps"
            className="min-w-24 flex-1 accent-sky-400"
          />
          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value) as (typeof SPEEDS)[number])}
            aria-label="Playback speed"
            className="rounded-md border border-slate-700 bg-slate-900 px-1.5 py-1 text-xs text-slate-200"
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  )
}

function CtrlButton({ children, onClick, label, disabled, wide }: { children: ReactNode; onClick: () => void; label: string; disabled?: boolean; wide?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      disabled={disabled}
      className={`h-8 rounded-md border border-slate-700 bg-slate-900 text-sm text-slate-100 hover:bg-slate-800 disabled:opacity-40 ${wide ? 'px-3' : 'w-8'}`}
    >
      {children}
    </button>
  )
}
