import { useState } from 'react'
import { Link } from 'react-router'
import { getHardware } from '@/data/hardware'
import { getModel } from '@/data/models'
import { STAGES, simulateRequest, type Stage } from '@/engines/request-lifecycle'
import { formatBytes } from '@/engines/memory-math'
import { CONCEPT } from '@/lib/colors'
import { RangeKnob } from '@/components/lesson/Knob'
import { StepPlayer } from '@/components/lesson/StepPlayer'

const fmt = (ms: number) => (ms < 1 ? `${ms.toFixed(2)} ms` : ms < 1000 ? `${ms.toFixed(1)} ms` : `${(ms / 1000).toFixed(2)} s`)

function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-200">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="h-4 w-4 accent-sky-400" />
      {label}
    </label>
  )
}

export function RequestFlow() {
  const [promptTokens, setPrompt] = useState(6000)
  const [cachedTokens, setCached] = useState(4000)
  const [outputTokens, setOut] = useState(300)
  const [queueMs, setQueue] = useState(50)
  const [prefixCaching, setPrefix] = useState(true)
  const [disaggregated, setDisagg] = useState(true)
  const [spec, setSpec] = useState(true)
  const [acceptRate, setAccept] = useState(0.7)
  const [ttftSlo, setTtftSlo] = useState(200)
  const [tpotSlo, setTpotSlo] = useState(30)
  const model = getModel('llama-3.1-8b')
  const hw = getHardware('h100-sxm')
  const r = simulateRequest({
    model,
    hw,
    promptTokens,
    cachedTokens: Math.min(cachedTokens, promptTokens),
    outputTokens,
    queueMs,
    prefixCaching,
    disaggregated,
    speculative: { enabled: spec, draftTokens: 4, acceptRate, draftCostFraction: 0.1 },
    slo: { ttftMs: ttftSlo, tpotMs: tpotSlo },
  })

  const stages = STAGES.filter((s) => s.id !== 'transfer' || disaggregated)
  const detail: Record<Stage, string> = {
    api: `${promptTokens.toLocaleString('en-US')} prompt tokens queued. Waits ${fmt(queueMs)} for a free slot.`,
    router: prefixCaching ? `Cache hit: the first ${Math.min(cachedTokens, promptTokens).toLocaleString('en-US')} tokens are already cached on this replica.` : 'No cache hit (caching off or evicted): the whole prompt must be prefilled.',
    prefill: `Prefills ${r.prefillTokens.toLocaleString('en-US')} tokens in ${fmt(r.prefillMs)}. First token out at ${fmt(r.ttftMs)} (TTFT).`,
    transfer: `Copies ${formatBytes(r.kvTransferBytes)} of KV cache over NVLink in ${fmt(r.transferMs)}.`,
    decode: spec
      ? `Each big-model pass takes ${fmt(r.targetStepMs)} and yields ${r.tokensPerStep.toFixed(2)} tokens on average with speculative decoding: ${fmt(r.tpotMs)} per token.`
      : `One token per ${fmt(r.tpotMs)} pass. ${(outputTokens - 1).toLocaleString('en-US')} more tokens take ${fmt(r.decodeMs)}.`,
    stream: `Answer complete after ${fmt(r.endToEndMs)}. You started reading at ${fmt(r.ttftMs)}.`,
    goodput: r.good ? `Met both targets (TTFT ${fmt(r.ttftMs)} <= ${ttftSlo} ms, TPOT ${fmt(r.tpotMs)} <= ${tpotSlo} ms): counts toward goodput.` : `Missed ${!r.meetsTtft ? `the TTFT target (${fmt(r.ttftMs)} > ${ttftSlo} ms)` : ''}${!r.meetsTtft && !r.meetsTpot ? ' and ' : ''}${!r.meetsTpot ? `the TPOT target (${fmt(r.tpotMs)} > ${tpotSlo} ms)` : ''}: served, but does not count toward goodput.`,
  }
  const steps = stages.map((s) => ({ caption: `${s.title}: ${detail[s.id]}`, stage: s.id }))
  const segs = [
    { label: 'queue', ms: r.queueMs, color: CONCEPT.overhead },
    { label: 'prefill', ms: r.prefillMs, color: CONCEPT.compute },
    { label: 'KV transfer', ms: r.transferMs, color: CONCEPT.kvCache },
    { label: 'decode', ms: r.decodeMs, color: CONCEPT.memoryTraffic },
  ].filter((s) => s.ms > 0)
  const total = segs.reduce((a, s) => a + s.ms, 0)

  return (
    <div>
      <div className="not-prose grid gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Toggle on={prefixCaching} set={setPrefix} label="Prefix caching + KV-aware routing" />
          <Toggle on={disaggregated} set={setDisagg} label="Disaggregated prefill / decode" />
          <Toggle on={spec} set={setSpec} label="Speculative decoding (4 draft tokens)" />
        </div>
        <RangeKnob label="Prompt (system + 12 turns + question)" value={promptTokens} min={500} max={32000} step={500} onChange={setPrompt} format={(v) => `${v.toLocaleString('en-US')} tokens`} />
        <RangeKnob label="Already cached prefix" value={cachedTokens} min={0} max={32000} step={500} onChange={setCached} format={(v) => `${Math.min(v, promptTokens).toLocaleString('en-US')} tokens`} />
        <RangeKnob label="Answer length" value={outputTokens} min={20} max={4000} step={20} onChange={setOut} format={(v) => `${v.toLocaleString('en-US')} tokens`} />
        <RangeKnob label="Queue wait (busy server)" value={queueMs} min={0} max={1000} step={10} onChange={setQueue} format={(v) => `${v} ms`} />
        {spec && <RangeKnob label="Draft acceptance rate" value={acceptRate} min={0.3} max={0.95} step={0.05} onChange={setAccept} format={(v) => `${Math.round(v * 100)}%`} />}
        <RangeKnob label="TTFT target (SLO)" value={ttftSlo} min={50} max={2000} step={50} onChange={setTtftSlo} format={(v) => `${v} ms`} />
        <RangeKnob label="TPOT target (SLO)" value={tpotSlo} min={2} max={100} step={1} onChange={setTpotSlo} format={(v) => `${v} ms`} />
      </div>

      <StepPlayer key={`${prefixCaching}-${disaggregated}-${spec}`} steps={steps} label="A request through the serving stack" intervalMs={3000}>
        {(step) => (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <ol className="flex flex-col gap-1.5">
              {stages.map((s, i) => {
                const at = stages.findIndex((x) => x.id === step.stage)
                const state = i < at ? 'done' : i === at ? 'now' : 'todo'
                return (
                  <li
                    key={s.id}
                    className={`rounded-lg border px-3 py-2 ${state === 'now' ? 'border-sky-400/70 bg-sky-400/[0.07]' : s.id === 'goodput' ? 'border-dashed border-slate-700' : 'border-slate-800'} ${state === 'todo' ? 'opacity-55' : ''}`}
                  >
                    <p className="text-sm font-medium text-slate-100">{s.title}</p>
                    {state === 'now' && <p className="mt-1 text-xs leading-relaxed text-slate-300">{s.what}</p>}
                    <p className="mt-1 flex flex-wrap gap-1">
                      {s.concepts.map((c) => (
                        <Link key={c.anchor + c.label} to={`/inference/primer#${c.anchor}`} className="rounded bg-slate-800 px-1.5 py-0.5 text-[10.5px] text-slate-300 hover:text-sky-300">
                          {c.label}
                        </Link>
                      ))}
                    </p>
                  </li>
                )
              })}
            </ol>
            <div className="flex flex-col gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Where the time goes</p>
                <div className="mt-2 flex h-6 overflow-hidden rounded-md bg-slate-800">
                  {segs.map((s) => (
                    <div key={s.label} title={`${s.label}: ${fmt(s.ms)}`} style={{ width: `${Math.max(1, (s.ms / total) * 100)}%`, background: s.color }} />
                  ))}
                </div>
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
                  {segs.map((s) => (
                    <li key={s.label} className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
                      {s.label} <span className="font-mono">{fmt(s.ms)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                {[
                  ['TTFT', fmt(r.ttftMs), r.meetsTtft],
                  ['TPOT', fmt(r.tpotMs), r.meetsTpot],
                  ['Tokens/s (this user)', Math.round(1000 / r.tpotMs).toLocaleString('en-US'), null],
                  ['End to end', fmt(r.endToEndMs), null],
                ].map(([k, v, ok]) => (
                  <div key={String(k)} className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2">
                    <dt className="text-[11px] text-slate-500">{k}</dt>
                    <dd className={`font-mono text-base ${ok === null ? 'text-slate-100' : ok ? 'text-emerald-300' : 'text-red-300'}`}>{v}</dd>
                  </div>
                ))}
              </dl>
              <p className={`rounded-lg px-3 py-2 text-sm ${r.good ? 'bg-emerald-500/10 text-emerald-200' : 'bg-red-500/10 text-red-200'}`}>
                {r.good ? 'Counts toward goodput: both latency targets met.' : 'Does not count toward goodput: a latency target was missed.'}
              </p>
            </div>
          </div>
        )}
      </StepPlayer>
    </div>
  )
}
