import { motion, useReducedMotion } from 'motion/react'
import { MODELS, getModel } from '@/data/models'
import { BYTES_PER_PARAM, DTYPE_LABEL, formatBytes, planMemory, totalParams, type Dtype } from '@/engines/memory-math'
import { CONCEPT } from '@/lib/colors'
import { Calculator } from '@/components/lesson/Calculator'
import { RangeKnob, SelectKnob, pow2Scale } from '@/components/lesson/Knob'
import { resetWorkbench, updateWorkbench, useWorkbench } from '@/lib/workbench'

const DTYPES: Dtype[] = ['fp32', 'bf16', 'fp8', 'int4']
const dtypeOptions = DTYPES.map((d) => ({ value: d, label: `${DTYPE_LABEL[d]} (${BYTES_PER_PARAM[d]} B)` }))
const kvOptions = dtypeOptions.filter((o) => o.value === 'bf16' || o.value === 'fp8')

export function MemoryPlanner() {
  // Shared "your setup": what you pick here is still selected in the next lesson.
  const wb = useWorkbench()
  const { modelId, weightDtype, kvDtype, batch, gpuMemoryGB, overheadGB } = wb
  const setModelId = (v: string) => updateWorkbench({ modelId: v })
  const setWeightDtype = (v: Dtype) => updateWorkbench({ weightDtype: v })
  const setKvDtype = (v: Dtype) => updateWorkbench({ kvDtype: v })
  const setContext = (v: number) => updateWorkbench({ contextTokens: v })
  const setBatch = (v: number) => updateWorkbench({ batch: v })
  const setGpu = (v: number) => updateWorkbench({ gpuMemoryGB: v })
  const setOverhead = (v: number) => updateWorkbench({ overheadGB: v })
  const reduced = useReducedMotion()

  const model = getModel(modelId)
  // Clamp a context carried over from a model with a longer window.
  const contextTokens = Math.min(wb.contextTokens, model.maxContext)
  const plan = planMemory({ model, weightDtype, kvDtype, contextTokens, batch, gpuMemoryGB, overheadGB })
  const scaleMax = Math.max(gpuMemoryGB, plan.usedGB)
  const pct = (gb: number) => `${(gb / scaleMax) * 100}%`

  const segments = [
    { key: 'Weights', gb: plan.weightsGB, color: CONCEPT.weights },
    { key: 'KV cache', gb: plan.kvGB, color: CONCEPT.kvCache },
    { key: 'Overhead', gb: plan.overheadGB, color: CONCEPT.overhead },
  ]

  return (
    <div className="not-prose my-6 rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>Your setup is saved and carries into later lessons.</span>
        <button type="button" onClick={resetWorkbench} className="underline-offset-2 hover:text-slate-300 hover:underline">
          Reset to defaults
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SelectKnob label="Model" value={modelId} onChange={setModelId} options={MODELS.map((m) => ({ value: m.id, label: m.name }))} />
        <SelectKnob label="Weight precision" value={weightDtype} onChange={setWeightDtype} options={dtypeOptions} />
        <SelectKnob label="KV cache precision" value={kvDtype} onChange={setKvDtype} options={kvOptions} />
        <RangeKnob label="GPU memory (total)" value={gpuMemoryGB} min={8} max={640} step={8} onChange={setGpu} format={(v) => `${v} GB`} />
        <RangeKnob
          label="Context per sequence"
          value={contextTokens}
          min={9}
          max={Math.log2(model.maxContext)}
          step={1}
          onChange={setContext}
          scale={pow2Scale}
          format={(v) => `${v.toLocaleString('en-US')} tokens`}
        />
        <RangeKnob label="Concurrent sequences (batch)" value={batch} min={0} max={8} onChange={setBatch} scale={pow2Scale} format={String} />
        <RangeKnob label="Runtime overhead (illustrative)" value={overheadGB} min={0} max={10} step={0.5} onChange={setOverhead} format={(v) => `${v} GB`} />
      </div>

      <div className="mt-6">
        <div className="mb-1 flex justify-between text-xs text-slate-400">
          <span>0 GB</span>
          <span>{gpuMemoryGB} GB of GPU memory</span>
        </div>
        <div className="relative h-10 overflow-hidden rounded-lg bg-slate-800/80" role="img" aria-label={`Memory use: ${plan.usedGB.toFixed(1)} of ${gpuMemoryGB} GB`}>
          <div className="flex h-full">
            {segments.map((s) => (
              <motion.div
                key={s.key}
                className="h-full"
                style={{ background: s.color }}
                initial={false}
                animate={{ width: pct(s.gb) }}
                transition={{ duration: reduced ? 0 : 0.35 }}
              />
            ))}
          </div>
          {!plan.fits && (
            <div className="absolute top-0 bottom-0 border-l-2 border-dashed border-red-400" style={{ left: pct(gpuMemoryGB) }}>
              <span className="absolute top-1 left-1 rounded bg-red-500/90 px-1 text-[10px] font-semibold text-white">GPU limit</span>
            </div>
          )}
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
          {segments.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
              {s.key}: <span className="font-mono">{s.gb.toFixed(2)} GB</span>
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-800 ring-1 ring-slate-600" />
            Free: <span className="font-mono">{Math.max(0, plan.freeGB).toFixed(2)} GB</span>
          </li>
        </ul>
      </div>

      <div
        className={`mt-4 rounded-lg border px-3 py-2 text-sm ${
          plan.fits ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-100' : 'border-red-500/50 bg-red-500/10 text-red-100'
        }`}
      >
        {plan.fits ? 'Fits. ' : `Does not fit: short by ${(-plan.freeGB).toFixed(2)} GB. `}
        {plan.maxConcurrentSequences > 0
          ? `After weights and overhead, the KV cache can hold ${plan.maxKvTokens.toLocaleString('en-US')} tokens: ${plan.maxConcurrentSequences.toLocaleString('en-US')} sequences of ${contextTokens.toLocaleString('en-US')} tokens.`
          : plan.maxKvTokens > 0
            ? `Only ${plan.maxKvTokens.toLocaleString('en-US')} KV tokens fit, not even one full sequence.`
            : 'The weights and overhead alone do not fit.'}
      </div>

      <div className="mt-4">
        <Calculator
          lines={[
            {
              label: 'Parameters',
              formula: 'from config.json (see walkthrough)',
              result: totalParams(model).toLocaleString('en-US'),
            },
            {
              label: 'Weights',
              formula: `${(totalParams(model) / 1e9).toFixed(2)}B x ${BYTES_PER_PARAM[weightDtype]} B`,
              result: `${plan.weightsGB.toFixed(2)} GB`,
            },
            {
              label: 'KV per token',
              formula: `2 x ${model.numLayers} layers x ${model.numKvHeads} kv_heads x ${model.headDim} head_dim x ${BYTES_PER_PARAM[kvDtype]} B`,
              result: formatBytes(plan.kvBytesPerToken),
            },
            {
              label: 'KV cache',
              formula: `${formatBytes(plan.kvBytesPerToken)} x ${contextTokens.toLocaleString('en-US')} tokens x ${batch} seq`,
              result: `${plan.kvGB.toFixed(2)} GB`,
            },
            {
              label: 'Total',
              formula: 'weights + KV cache + overhead',
              result: `${plan.usedGB.toFixed(2)} GB`,
              emphasis: true,
            },
          ]}
        />
      </div>
    </div>
  )
}
