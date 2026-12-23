import { useState } from 'react'
import { CONCEPT } from '@/lib/colors'

/**
 * "How to read a shape": a [2, 3] weight matrix you can click, next to a [5, 3] embedding table you
 * can look up. Uses the PyTorch / Hugging Face convention, [out, in]: one row per output number,
 * one column per input number (nn.Linear stores weight as (out_features, in_features)).
 * The embedding is a lookup (pick a row); every other matrix is a multiply.
 */
const X = [1, 2, -1]
const W = [
  [0.5, 1, 2],
  [-1, 0.25, 1],
]
const TOKENS = ['the', 'sky', 'is', 'blue', 'why']
const E = [
  [0.1, -0.4, 0.7],
  [0.9, 0.2, -0.3],
  [-0.5, 0.6, 0.1],
  [0.3, 0.8, 0.4],
  [-0.2, -0.7, 0.5],
]
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0$/, ''))

export function ShapeReader() {
  const [out, setOut] = useState<number | null>(0)
  const [row, setRow] = useState(1)
  const y = W.map((r) => r.reduce((a, w, j) => a + w * X[j]!, 0))

  const cell = 'flex h-9 w-12 items-center justify-center rounded font-mono text-xs sm:h-10 sm:w-14 sm:text-sm'
  return (
    <div className="not-prose my-6 grid gap-4 lg:grid-cols-2">
      {/* Multiply */}
      <figure className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <figcaption className="mb-3 text-sm text-slate-300">
          A weight matrix of shape <span className="font-mono text-slate-100">[2, 3]</span>, written <b>[out, in]</b> like PyTorch and Hugging Face store it: <b>2 rows = 2 numbers out</b>, <b>3 columns = 3 numbers in</b>, 2 x 3 = 6 weights. Click an output number to see where it comes from.
        </figcaption>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] tracking-wide text-slate-500 uppercase">in (3), one per column</span>
            <div className="flex gap-1">
              {X.map((v, i) => (
                <div key={i} className={cell} style={{ background: `${CONCEPT.activations}22`, color: CONCEPT.activations }}>
                  {fmt(v)}
                </div>
              ))}
            </div>
            <span className="mt-1 text-[10px] tracking-wide text-slate-500 uppercase">W [2, 3]</span>
            {W.map((r, i) => (
              <div key={i} className="flex gap-1">
                {r.map((v, j) => (
                  <div
                    key={j}
                    className={`${cell} transition-colors`}
                    style={{
                      background: out === i ? `${CONCEPT.weights}44` : `${CONCEPT.weights}14`,
                      color: out === i ? '#e2e8f0' : CONCEPT.weights,
                      outline: out === i ? `1px solid ${CONCEPT.weights}` : undefined,
                    }}
                  >
                    {fmt(v)}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <span className="pb-3 text-slate-500">&rarr;</span>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] tracking-wide text-slate-500 uppercase">out (2)</span>
            {y.map((v, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setOut(i)}
                aria-pressed={out === i}
                className={`${cell} border transition-colors ${out === i ? 'border-amber-400 text-amber-200' : 'border-slate-700 text-slate-200 hover:border-slate-500'}`}
              >
                {fmt(v)}
              </button>
            ))}
          </div>
        </div>
        {out !== null && (
          <p className="mt-3 font-mono text-xs text-slate-300 sm:text-sm">
            out[{out}] = {X.map((xi, j) => `${fmt(W[out]![j]!)} x ${fmt(xi)}`).join(' + ')} = <span className="text-amber-200">{fmt(y[out]!)}</span>
          </p>
        )}
        <p className="mt-2 text-xs text-slate-400">
          Each output is one row dotted with the input, which is exactly a neuron from the neural-network lesson. Llama&rsquo;s k_proj is [1,024, 4,096]: 1,024 outputs, 4,096 inputs. Some
          textbooks and the Megatron paper write the same matrix the other way round, [in, out]; this site always uses [out, in], matching the files you will open.
        </p>
      </figure>

      {/* Lookup */}
      <figure className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <figcaption className="mb-3 text-sm text-slate-300">
          An embedding table of shape <span className="font-mono text-slate-100">[5, 3]</span>: <b>5 rows = 5 tokens in the vocabulary</b>, <b>3 numbers per token</b>. Click a
          token: its row is copied out. Nothing is multiplied.
        </figcaption>
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] tracking-wide text-slate-500 uppercase">token (ID)</span>
            {TOKENS.map((t, i) => (
              <button
                key={t}
                type="button"
                onClick={() => setRow(i)}
                aria-pressed={row === i}
                className={`flex h-9 items-center justify-between gap-2 rounded border px-2 font-mono text-xs sm:h-10 ${
                  row === i ? 'border-cyan-400 text-cyan-200' : 'border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                <span>{t}</span>
                <span className="text-slate-500">{i}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] tracking-wide text-slate-500 uppercase">table [5, 3]</span>
            {E.map((r, i) => (
              <div key={i} className="flex gap-1">
                {r.map((v, j) => (
                  <div
                    key={j}
                    className={`${cell} transition-colors`}
                    style={{
                      background: row === i ? `${CONCEPT.weights}44` : `${CONCEPT.weights}10`,
                      color: row === i ? '#e2e8f0' : `${CONCEPT.weights}aa`,
                    }}
                  >
                    {fmt(v)}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] tracking-wide text-slate-500 uppercase">vector (3)</span>
            {E[row]!.map((v, j) => (
              <div key={j} className={cell} style={{ background: `${CONCEPT.activations}22`, color: CONCEPT.activations }}>
                {fmt(v)}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Mistral 7B&rsquo;s embed_tokens is [32,000, 4,096]: 32,000 tokens, 4,096 numbers each. Llama 3.1 8B&rsquo;s is [128,256, 4,096]. The 4,096 numbers that come out are
          the input to the first matrix the token meets.
        </p>
      </figure>
    </div>
  )
}
