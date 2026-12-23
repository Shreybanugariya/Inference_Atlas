import { useEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { getModel } from '@/data/models'
import { getHardware } from '@/data/hardware'
import { EFFORT_TOKENS, EXAMPLE_PRICES, requestCost, runLoop, type Effort } from '@/engines/generation-loop'
import { formatBytes } from '@/engines/memory-math'
import { CONCEPT } from '@/lib/colors'
import { RangeKnob, SelectKnob } from '@/components/lesson/Knob'

const MODEL = getModel('llama-3.1-8b')
const HW = getHardware('h100-sxm')
const n = (x: number) => Math.round(x).toLocaleString('en-US')
const logScale = (min: number, max: number) => ({
  toValue: (pos: number) => {
    const v = 10 ** pos
    const mag = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1)
    return Math.min(max, Math.max(min, Math.round(v / mag) * mag))
  },
  toPos: (v: number) => Math.log10(v),
})
const secs = (ms: number) => (ms < 10 ? `${ms.toFixed(2)} ms` : ms < 1000 ? `${ms.toFixed(0)} ms` : `${(ms / 1000).toFixed(ms < 10_000 ? 2 : 1)} s`)
const COLORS = { input: CONCEPT.tokens, reasoning: CONCEPT.memoryTraffic, answer: CONCEPT.kvCache }
const ANSWER_TEXT =
  'The sky looks blue because air molecules scatter short (blue) wavelengths of sunlight much more strongly than long (red) ones, so blue light reaches your eyes from every direction of the sky. '

/** Animation: prefill gets a fixed slice so it is visible; decode time is shown in proportion. */
const PREFILL_ANIM_MS = 900
const DECODE_ANIM_MS = 5200

export function GenerationLoopLab() {
  const [inputTokens, setInput] = useState(2_000)
  const [effort, setEffort] = useState<Effort>('medium')
  const [answerTokens, setAnswer] = useState(500)
  const [maxOut, setMaxOut] = useState(32_000)
  const [ctx, setCtx] = useState(131_072)
  // ms into the animation for the settings it was started with; null = show the final state
  const [anim, setAnim] = useState<{ t: number; key: string } | null>(null)
  const raf = useRef<number | null>(null)
  const reduced = useReducedMotion()

  const r = useMemo(
    () => runLoop(MODEL, HW, { inputTokens, reasoningTokens: EFFORT_TOKENS[effort], answerTokens, maxOutputTokens: maxOut, contextWindow: ctx }),
    [inputTokens, effort, answerTokens, maxOut, ctx],
  )
  const key = `${inputTokens}|${effort}|${answerTokens}|${maxOut}|${ctx}`
  // Changing any setting ends a running animation: its frames belong to the old settings.
  const animT = anim && anim.key === key ? anim.t : null
  const cost = requestCost(r, inputTokens, EXAMPLE_PRICES.inputPerM, EXAMPLE_PRICES.outputPerM)

  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current)
  }, [])
  const stop = () => {
    if (raf.current) cancelAnimationFrame(raf.current)
    raf.current = null
    setAnim(null)
  }
  const play = () => {
    if (reduced) return stop()
    if (raf.current) cancelAnimationFrame(raf.current)
    const start = performance.now()
    const tick = (now: number) => {
      const t = now - start
      if (t >= PREFILL_ANIM_MS + DECODE_ANIM_MS) {
        raf.current = null
        setAnim(null)
        return
      }
      setAnim({ t, key })
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }

  // Where are we? Convert animation time into model time and token counts.
  let inputDone = inputTokens
  let generated = r.outputTokens
  let modelMs = r.totalMs
  let phase: 'prefill' | 'reasoning' | 'answer' | 'done' = 'done'
  if (animT !== null) {
    if (animT < PREFILL_ANIM_MS) {
      inputDone = Math.round((animT / PREFILL_ANIM_MS) * inputTokens)
      generated = 0
      modelMs = (animT / PREFILL_ANIM_MS) * r.prefillMs
      phase = 'prefill'
    } else {
      const f = (animT - PREFILL_ANIM_MS) / DECODE_ANIM_MS
      modelMs = r.prefillMs + f * (r.totalMs - r.prefillMs)
      let lo = 0
      let hi = r.tokenTimesMs.length
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (r.tokenTimesMs[mid]! <= modelMs) lo = mid + 1
        else hi = mid
      }
      generated = lo
      phase = generated < r.reasoning ? 'reasoning' : 'answer'
    }
  }
  const reasoningNow = Math.min(generated, r.reasoning)
  const answerNow = Math.max(0, generated - r.reasoning)

  // Bar scale: this request, including room up to the cap if the request would use it.
  const scale = Math.max(inputTokens + r.outputTokens, 1)
  const w = (tokens: number) => `${(tokens / scale) * 100}%`
  const ctxUse = (inputDone + generated) / ctx

  const stopText = {
    'end-token': `Finished normally: the model emitted its end token after ${n(r.answer)} answer tokens.`,
    'max-tokens': r.emptyAnswer
      ? `Hit the output cap of ${n(maxOut)} tokens while still reasoning. You are billed for ${n(r.outputTokens)} output tokens and see no answer at all.`
      : `Hit the output cap of ${n(maxOut)} tokens mid-answer: the reply is cut off after ${n(r.answer)} of ${n(answerTokens)} tokens.`,
    'context-full': `Ran out of context window: input plus generated tokens reached ${n(ctx)}. The reply is cut off.`,
    'input-too-long': `The input alone (${n(inputTokens)} tokens) does not fit in a ${n(ctx)}-token context window. The request is rejected before any GPU work.`,
  }[r.stop]

  return (
    <div className="not-prose my-6 rounded-xl border border-slate-800 bg-slate-900/50 p-3 sm:p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <RangeKnob label="Input tokens (system + history + message)" value={inputTokens} min={2} max={5.1} step={0.01} scale={logScale(100, 120_000)} onChange={setInput} format={n} />
        <SelectKnob
          label="Reasoning effort (illustrative token counts)"
          value={effort}
          onChange={(v) => setEffort(v as Effort)}
          options={(Object.keys(EFFORT_TOKENS) as Effort[]).map((e) => ({ value: e, label: `${e}: ${n(EFFORT_TOKENS[e])} reasoning tokens` }))}
        />
        <RangeKnob label="Answer length if not cut off" value={answerTokens} min={1.7} max={3.9} step={0.01} scale={logScale(50, 8_000)} onChange={setAnswer} format={n} />
        <RangeKnob label="Output cap (max_tokens / max_output_tokens)" value={maxOut} min={2.7} max={5} step={0.01} scale={logScale(500, 100_000)} onChange={setMaxOut} format={n} />
        <SelectKnob
          label="Context window"
          value={String(ctx)}
          onChange={(v) => setCtx(Number(v))}
          options={[8_192, 32_768, 131_072].map((c) => ({ value: String(c), label: `${n(c)} tokens` }))}
        />
        <div className="flex items-end gap-2">
          <button type="button" onClick={play} className="rounded-lg bg-amber-400 px-3 py-1.5 text-sm font-medium text-slate-950 hover:bg-amber-300">
            {animT === null ? 'Play the request' : 'Restart'}
          </button>
          {animT !== null && (
            <button type="button" onClick={stop} className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm text-slate-200">
              Skip to end
            </button>
          )}
        </div>
      </div>

      {/* the sequence */}
      <div className="mt-5">
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-400">
          <span>The sequence the model holds in context, left to right</span>
          <span className="font-mono">
            {n(inputDone + generated)} tokens{animT !== null && ` | model time ${secs(modelMs)}`}
          </span>
        </div>
        <div className="relative flex h-10 overflow-hidden rounded border border-slate-700 bg-slate-950/60" role="img" aria-label="Input, reasoning and answer tokens">
          <div className="h-full" style={{ width: w(inputDone), background: COLORS.input }} />
          {inputDone < inputTokens && <div className="h-full" style={{ width: w(inputTokens - inputDone) }} />}
          <div
            className="h-full"
            style={{
              width: w(reasoningNow),
              background: `repeating-linear-gradient(135deg, ${COLORS.reasoning}, ${COLORS.reasoning} 6px, ${COLORS.reasoning}99 6px, ${COLORS.reasoning}99 12px)`,
            }}
          />
          <div className="h-full" style={{ width: w(answerNow), background: COLORS.answer }} />
          {inputTokens + maxOut < scale && <div className="absolute inset-y-0 w-0.5 bg-rose-400" style={{ left: w(inputTokens + maxOut) }} title="output cap" />}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS.input }} /> input: {n(inputTokens)} (one prefill pass)
          </span>
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS.reasoning }} /> reasoning: {n(r.reasoning)} (decode, hidden from you)
          </span>
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS.answer }} /> answer: {n(r.answer)} (decode, streamed to you)
          </span>
        </div>
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-[11px] text-slate-500">
            <span>Context window used</span>
            <span className="font-mono">
              {(ctxUse * 100).toFixed(ctxUse < 0.1 ? 1 : 0)}% of {n(ctx)}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full" style={{ width: `${Math.min(ctxUse, 1) * 100}%`, background: ctxUse >= 1 ? CONCEPT.danger : CONCEPT.overhead }} />
          </div>
        </div>
      </div>

      {/* what the user sees */}
      <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950/50 p-3">
        <div className="text-[10px] tracking-wide text-slate-500 uppercase">What you see in the chat window</div>
        <div className="mt-1 min-h-[3rem] text-sm text-slate-200">
          {phase === 'prefill' && <span className="text-slate-400">Waiting... (the server is reading your {n(inputTokens)} input tokens)</span>}
          {phase === 'reasoning' && (
            <span className="text-violet-300">
              Thinking... <span className="font-mono text-xs text-slate-400">({n(reasoningNow)} hidden tokens so far, each one billed)</span>
            </span>
          )}
          {(phase === 'answer' || phase === 'done') &&
            (r.answer === 0 ? (
              <span className="text-rose-300">(no answer)</span>
            ) : (
              <span>
                {(ANSWER_TEXT + ANSWER_TEXT).slice(0, Math.max(1, Math.round((answerNow / Math.max(r.answer, 1)) * 360)))}
                {r.stop !== 'end-token' && phase === 'done' && <span className="text-rose-300"> [cut off]</span>}
                {phase === 'answer' && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-emerald-300 align-middle" />}
              </span>
            ))}
        </div>
      </div>

      {/* results */}
      <div className="mt-4 grid grid-cols-2 gap-2 text-sm lg:grid-cols-3">
        {[
          ['First token you see', r.firstVisibleMs === null ? 'never' : secs(r.firstVisibleMs), r.reasoning > 0 ? 'after all reasoning' : 'straight out of prefill'],
          ['Whole response', secs(r.totalMs), `${n(r.outputTokens)} decode steps`],
          ['Output tokens billed', n(r.outputTokens), `${n(r.reasoning)} hidden + ${n(r.answer)} visible`],
          ['KV cache at the end', formatBytes(r.kvBytesEnd), `${n(r.finalLength)} tokens x 128 KiB`],
          ['Cost at example prices', `$${cost.toFixed(4)}`, `$${EXAMPLE_PRICES.inputPerM} in / $${EXAMPLE_PRICES.outputPerM} out per M`],
          ['Time per output token', secs(r.outputTokens > 1 ? (r.totalMs - r.prefillMs) / (r.outputTokens - 1) : 0), 'grows as the context grows'],
        ].map(([k, v, sub]) => (
          <div key={k} className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
            <div className="text-[10px] tracking-wide text-slate-500 uppercase">{k}</div>
            <div className="mt-0.5 font-mono text-slate-50">{v}</div>
            <div className="text-[11px] text-slate-400">{sub}</div>
          </div>
        ))}
      </div>
      <p className={`mt-3 text-sm ${r.stop === 'end-token' ? 'text-slate-300' : 'text-rose-300'}`}>{stopText}</p>
      <p className="mt-2 text-[11px] text-slate-500">
        Timing: Llama 3.1 8B in BF16 on one {HW.name}, one request alone, ideal efficiency (closed providers do not publish model sizes or hardware). The animation slows prefill down so
        you can see it; in reality it takes {secs(r.prefillMs)}. Reasoning counts and prices are illustrative.
      </p>
    </div>
  )
}
