import { useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { SKY_EXAMPLE, cumulative, drawIndex, entropyBits, mulberry32, runPipeline, type SamplingSettings } from '@/engines/sampling'
import { RangeKnob } from '@/components/lesson/Knob'
import { TOKEN_COLORS } from './tokenColors'


const PRESETS: { label: string; s: SamplingSettings }[] = [
  { label: 'Plain (T = 1)', s: { temperature: 1, topK: 0, topP: 1, minP: 0 } },
  { label: 'Greedy (T = 0)', s: { temperature: 0, topK: 0, topP: 1, minP: 0 } },
  { label: 'Focused', s: { temperature: 0.7, topK: 3, topP: 1, minP: 0 } },
  { label: 'Creative', s: { temperature: 1.3, topK: 0, topP: 0.95, minP: 0 } },
]

const CUT_LABEL = { greedy: 'not the top', 'top-k': 'cut by top-k', 'top-p': 'cut by top-p', 'min-p': 'cut by min-p' } as const
const pct = (p: number) => `${(p * 100).toFixed(p > 0 && p < 0.001 ? 2 : 1)}%`
const show = (t: string) => t.replace(/^ /, '\u2423')

interface Props {
  /** Compact mode for the journey page: no min-p, fewer words. */
  compact?: boolean
}

export function SamplingLab({ compact = false }: Props) {
  const [s, setS] = useState<SamplingSettings>(PRESETS[0]!.s)
  const [seed, setSeed] = useState(42)
  const [draws, setDraws] = useState<{ r: number; idx: number }[]>([])
  const rng = useRef(mulberry32(42))
  const reduced = useReducedMotion()
  const tokens = SKY_EXAMPLE.tokens
  const res = useMemo(() => runPipeline([...SKY_EXAMPLE.logits], s), [s])
  const cum = cumulative(res.finalProbs)
  const last = draws.at(-1)

  // A new distribution starts a fresh run from the seed, so "same seed, same draws" always holds.
  const update = (patch: Partial<SamplingSettings>) => {
    setS((x) => ({ ...x, ...patch }))
    rng.current = mulberry32(seed)
    setDraws([])
  }
  const restart = (newSeed = seed) => {
    rng.current = mulberry32(newSeed)
    setDraws([])
  }
  const draw = (k: number) => {
    const out: { r: number; idx: number }[] = []
    for (let i = 0; i < k; i++) {
      const r = rng.current()
      out.push({ r, idx: drawIndex(res.finalProbs, r) })
    }
    setDraws((d) => [...d, ...out].slice(-2000))
  }
  const counts = tokens.map((_, i) => draws.filter((d) => d.idx === i).length)

  return (
    <div className="not-prose my-6 rounded-xl border border-slate-800 bg-slate-900/50 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-300">
          Next token after <span className="font-mono text-slate-100">&ldquo;{SKY_EXAMPLE.prompt} ___&rdquo;</span>
        </p>
        <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300">Illustrative numbers, not from a real model</span>
      </div>

      {/* settings */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => update(p.s)}
            className="rounded-full border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-500 hover:text-slate-100"
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className={`mt-3 grid gap-3 ${compact ? 'grid-cols-1' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
        <RangeKnob label="Temperature" value={s.temperature} min={0} max={2} step={0.05} onChange={(v) => update({ temperature: v })} format={(v) => (v === 0 ? '0 (greedy)' : v.toFixed(2))} />
        <RangeKnob label="Top-k" value={s.topK} min={0} max={10} onChange={(v) => update({ topK: v })} format={(v) => (v === 0 ? 'off' : String(v))} />
        <RangeKnob label="Top-p" value={s.topP} min={0.05} max={1} step={0.05} onChange={(v) => update({ topP: v })} format={(v) => (v >= 1 ? 'off (1.0)' : v.toFixed(2))} />
        {!compact && <RangeKnob label="Min-p" value={s.minP} min={0} max={0.5} step={0.01} onChange={(v) => update({ minP: v })} format={(v) => (v === 0 ? 'off' : v.toFixed(2))} />}
      </div>

      {/* bars */}
      <ol className="mt-4 flex flex-col gap-1">
        <li className="grid grid-cols-[5.5rem_2.5rem_1fr_3.5rem] items-center gap-2 text-[10px] tracking-wide text-slate-500 uppercase sm:grid-cols-[6.5rem_3rem_1fr_4rem]">
          <span>token</span>
          <span className="text-right">logit</span>
          <span>{compact ? 'probability' : 'probability (outline = at T = 1, nothing cut)'}</span>
          <span className="text-right">final</span>
        </li>
        {tokens.map((t, i) => {
          const why = res.cutBy[i]
          return (
            <li key={t} className="grid grid-cols-[5.5rem_2.5rem_1fr_3.5rem] items-center gap-2 sm:grid-cols-[6.5rem_3rem_1fr_4rem]">
              <span className={`truncate font-mono text-xs ${why ? 'text-slate-600 line-through' : 'text-slate-100'}`}>
                <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: TOKEN_COLORS[i] }} />
                {show(t)}
              </span>
              <span className="text-right font-mono text-xs text-slate-400">{SKY_EXAMPLE.logits[i]!.toFixed(1)}</span>
              <div className="relative h-4 rounded bg-slate-800/60">
                <div className="absolute inset-y-0 left-0 rounded border border-slate-500/60" style={{ width: `${res.rawProbs[i]! * 100}%` }} />
                <motion.div
                  className="absolute inset-y-0 left-0 rounded"
                  style={{ background: TOKEN_COLORS[i] }}
                  initial={false}
                  animate={{ width: `${res.finalProbs[i]! * 100}%` }}
                  transition={{ duration: reduced ? 0 : 0.35 }}
                />
                {why && <span className="absolute inset-y-0 right-1 flex items-center text-[10px] text-rose-300/90">{CUT_LABEL[why]}</span>}
              </div>
              <span className="text-right font-mono text-xs text-slate-200">{pct(res.finalProbs[i]!)}</span>
            </li>
          )
        })}
      </ol>
      <p className="mt-2 text-xs text-slate-400">
        {res.greedy
          ? 'Temperature 0: the engine skips the random draw and takes the highest logit every time.'
          : `${res.finalProbs.filter((p) => p > 0).length} of ${tokens.length} tokens can still be picked. Spread (entropy): ${entropyBits(res.finalProbs).toFixed(2)} bits, where 0 means certain.`}
      </p>

      {/* the 0-to-1 line */}
      <div className="mt-5">
        <div className="mb-1 flex items-baseline justify-between text-xs text-slate-400">
          <span>The probabilities laid end to end on a line from 0 to 1</span>
        </div>
        <div className="relative pt-5">
          {last && (
            <motion.div
              className="absolute top-0 -ml-1.5 h-0 w-0 border-x-[6px] border-t-[9px] border-x-transparent border-t-amber-300"
              initial={false}
              animate={{ left: `${last.r * 100}%` }}
              transition={{ duration: reduced ? 0 : 0.4 }}
              aria-hidden
            />
          )}
          <div className="flex h-8 overflow-hidden rounded border border-slate-700" role="img" aria-label="Cumulative probability line">
            {res.finalProbs.map((p, i) =>
              p > 0 ? (
                <div
                  key={i}
                  className={`flex items-center justify-center overflow-hidden border-r border-slate-950/50 text-[10px] font-medium text-slate-950 ${last?.idx === i ? 'ring-2 ring-amber-300 ring-inset' : ''}`}
                  style={{ width: `${p * 100}%`, background: TOKEN_COLORS[i] }}
                  title={`${tokens[i]}: ${(cum[i]! - p).toFixed(3)} to ${cum[i]!.toFixed(3)}`}
                >
                  {p > 0.08 ? show(tokens[i]!) : ''}
                </div>
              ) : null,
            )}
          </div>
          <div className="mt-0.5 flex justify-between font-mono text-[10px] text-slate-500">
            <span>0</span>
            <span>0.5</span>
            <span>1</span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => draw(1)} className="rounded-lg bg-amber-400 px-3 py-1.5 text-sm font-medium text-slate-950 hover:bg-amber-300">
            Draw a token
          </button>
          <button type="button" onClick={() => draw(100)} className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm text-slate-200 hover:border-slate-400">
            Draw 100
          </button>
          <button type="button" onClick={() => restart()} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-400 hover:text-slate-200">
            Restart with seed
          </button>
          <label className="flex items-center gap-1.5 text-xs text-slate-400">
            seed
            <input
              type="number"
              value={seed}
              min={0}
              onChange={(e) => {
                const v = Math.max(0, Math.floor(Number(e.target.value) || 0))
                setSeed(v)
                restart(v)
              }}
              className="w-20 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-slate-100"
            />
          </label>
        </div>

        {last ? (
          <p className="mt-2 font-mono text-xs text-slate-300 sm:text-sm">
            r = {last.r.toFixed(3)} landed in <span style={{ color: TOKEN_COLORS[last.idx] }}>&ldquo;{show(tokens[last.idx]!)}&rdquo;</span>, whose segment runs from{' '}
            {(cum[last.idx]! - res.finalProbs[last.idx]!).toFixed(3)} to {cum[last.idx]!.toFixed(3)}.
          </p>
        ) : (
          <p className="mt-2 text-xs text-slate-400">Press &ldquo;Draw a token&rdquo;: a random number r between 0 and 1 drops onto the line, and the segment it lands in is the next token.</p>
        )}

        {draws.length > 0 && (
          <div className="mt-3">
            <div className="flex flex-wrap gap-1">
              {draws.slice(-14).map((d, i) => (
                <span key={i} className="rounded px-1.5 py-0.5 font-mono text-[11px] text-slate-950" style={{ background: TOKEN_COLORS[d.idx] }}>
                  {show(tokens[d.idx]!)}
                </span>
              ))}
            </div>
            {draws.length >= 20 && (
              <table className="mt-3 w-full max-w-md text-xs">
                <thead>
                  <tr className="text-slate-500">
                    <th className="text-left font-normal">token</th>
                    <th className="text-right font-normal">picked</th>
                    <th className="text-right font-normal">share of {draws.length} draws</th>
                    <th className="text-right font-normal">probability</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {tokens.map((t, i) =>
                    res.finalProbs[i]! > 0 ? (
                      <tr key={t} className="text-slate-300">
                        <td>{show(t)}</td>
                        <td className="text-right">{counts[i]}</td>
                        <td className="text-right">{pct(counts[i]! / draws.length)}</td>
                        <td className="text-right text-slate-400">{pct(res.finalProbs[i]!)}</td>
                      </tr>
                    ) : null,
                  )}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
