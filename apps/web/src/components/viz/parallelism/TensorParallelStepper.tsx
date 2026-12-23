import { useState } from 'react'
import { getHardware } from '@/data/hardware'
import { getModel } from '@/data/models'
import { tpLayout, tpPassCost, tpSteps, type TpStage } from '@/engines/parallelism'
import { formatBytes, totalParams } from '@/engines/memory-math'
import { CONCEPT } from '@/lib/colors'
import { Calculator } from '@/components/lesson/Calculator'
import { SelectKnob } from '@/components/lesson/Knob'
import { StepPlayer } from '@/components/lesson/StepPlayer'

const ORDER: TpStage[] = ['replicate', 'attn', 'attn-out', 'ar1', 'mlp-col', 'act', 'mlp-row', 'ar2', 'repeat']

export function TensorParallelStepper() {
  const [tp, setTp] = useState('4')
  const [mode, setMode] = useState<'decode' | 'prefill'>('prefill')
  const model = getModel('llama-3.1-70b')
  const hw = getHardware('h100-sxm')
  const n = Number(tp)
  const T = mode === 'prefill' ? 2000 : 1
  const L = tpLayout(model, n)
  const steps = tpSteps(model, n, T)
  const cost = tpPassCost(model, hw, n, T)
  const shown = Math.min(n, 4)
  const d = model.hiddenSize.toLocaleString('en-US')
  const Tlabel = T.toLocaleString('en-US')

  const rows: { stage: TpStage; label: (g: number) => string; color: string }[] = [
    { stage: 'replicate', label: () => `x [${Tlabel} x ${d}] (same on all)`, color: CONCEPT.activations },
    { stage: 'attn', label: (g) => `heads ${g * L.qHeadsPerGpu}-${(g + 1) * L.qHeadsPerGpu - 1}, KV heads x${L.kvHeadsPerGpu}`, color: CONCEPT.weights },
    { stage: 'attn-out', label: (g) => `W_o rows -> partial a_${g} [${Tlabel} x ${d}]`, color: CONCEPT.weights },
    { stage: 'ar1', label: () => `a = sum of partials (all-reduce)`, color: CONCEPT.memoryTraffic },
    { stage: 'mlp-col', label: () => `gate, up [${d} x ${L.ffPerGpu.toLocaleString('en-US')}]`, color: CONCEPT.weights },
    { stage: 'act', label: () => `SiLU(gate) x up, local`, color: CONCEPT.activations },
    { stage: 'mlp-row', label: (g) => `down_proj slice -> partial z_${g}`, color: CONCEPT.weights },
    { stage: 'ar2', label: () => `z = sum of partials (all-reduce)`, color: CONCEPT.memoryTraffic },
  ]

  return (
    <div>
      <div className="not-prose grid max-w-xl gap-4 sm:grid-cols-2">
        <SelectKnob label="GPUs (tensor-parallel size)" value={tp} onChange={setTp} options={['2', '4', '8'].map((v) => ({ value: v, label: `${v} x ${hw.name}` }))} />
        <SelectKnob
          label="Pass"
          value={mode}
          onChange={(v) => setMode(v)}
          options={[
            { value: 'prefill', label: 'Prefill: 2,000-token prompt' },
            { value: 'decode', label: 'Decode: 1 new token' },
          ]}
        />
      </div>
      <StepPlayer key={`${tp}-${mode}`} steps={steps} label="Tensor parallelism, one transformer layer" intervalMs={3200}>
        {(step) => {
          const at = ORDER.indexOf(step.stage)
          const reducing = step.stage === 'ar1' || step.stage === 'ar2'
          return (
            <div>
              <div className={`grid gap-2 ${shown === 2 ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'}`}>
                {Array.from({ length: shown }).map((_, g) => (
                  <div key={g} className="rounded-lg border border-slate-700 bg-slate-900/70 p-2">
                    <p className="mb-1.5 flex justify-between text-xs font-semibold text-slate-200">
                      <span>GPU {g}</span>
                      <span className="font-mono font-normal text-slate-500">{L.weightsGBPerGpu.toFixed(1)} GB</span>
                    </p>
                    <ol className="flex flex-col gap-1">
                      {rows.map((r) => {
                        const i = ORDER.indexOf(r.stage)
                        const state = step.stage === 'repeat' ? 'done' : i < at ? 'done' : i === at ? 'now' : 'todo'
                        return (
                          <li
                            key={r.stage}
                            className={`rounded px-1.5 py-1 font-mono text-[10.5px] leading-tight ${state === 'now' ? 'text-slate-50' : state === 'done' ? 'text-slate-400' : 'text-slate-600'}`}
                            style={{ background: state === 'now' ? `${r.color}40` : state === 'done' ? `${r.color}14` : 'transparent' }}
                          >
                            {r.label(g)}
                          </li>
                        )
                      })}
                    </ol>
                  </div>
                ))}
              </div>
              {n > shown && <p className="mt-1 text-xs text-slate-500">+ {n - shown} more GPUs doing the same with their own slices</p>}
              <div
                className="mt-3 flex items-center justify-center rounded-md py-1.5 text-xs font-medium transition-colors"
                style={{ background: reducing ? `${CONCEPT.memoryTraffic}40` : 'transparent', border: `1px solid ${CONCEPT.memoryTraffic}66`, color: reducing ? '#ede9fe' : CONCEPT.memoryTraffic }}
              >
                NVLink{reducing ? `: all-reduce of ${formatBytes(cost.bytesPerAllReduce)} running` : ` (${hw.nvlinkGBsPerDirection} GB/s each way per GPU)`}
              </div>
            </div>
          )
        }}
      </StepPlayer>
      <div className="not-prose">
        <Calculator
          lines={[
            { label: 'Weights per GPU', formula: `${(totalParams(model) / 1e9).toFixed(2)}B params / ${n} GPUs x 2 bytes`, result: `${L.weightsGBPerGpu.toFixed(2)} GB` },
            { label: 'All-reduces per pass', formula: `2 per layer x ${model.numLayers} layers`, result: String(cost.allReduces) },
            { label: 'Size of each', formula: `${Tlabel} tokens x ${d} x 2 bytes`, result: formatBytes(cost.bytesPerAllReduce) },
            { label: 'Communication', formula: `${cost.allReduces} x 2(${n}-1)/${n} x size / ${hw.nvlinkGBsPerDirection} GB/s`, result: `${cost.commMs < 0.1 ? cost.commMs.toFixed(4) : cost.commMs.toFixed(1)} ms` },
            { label: mode === 'prefill' ? 'Compute' : 'Weight reads', formula: mode === 'prefill' ? `2 x matmul params x ${Tlabel} / (${n} GPUs x dense BF16)` : `weights per GPU / ${hw.memoryBandwidthTBs} TB/s`, result: `${(mode === 'prefill' ? cost.computeMs : cost.memoryMs).toFixed(1)} ms` },
            { label: 'Communication share', formula: 'communication / total (no overlap assumed)', result: `${(cost.commShare * 100).toFixed(cost.commShare < 0.01 ? 2 : 0)}%`, emphasis: true },
          ]}
        />
      </div>
    </div>
  )
}
