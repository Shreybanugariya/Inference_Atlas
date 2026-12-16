import { useMemo } from 'react'
import { updateWorkbench, useWorkbench } from '@/lib/workbench'
import { motion } from 'motion/react'
import { MODELS, getModel } from '@/data/models'
import { formatCount, paramBreakdown, paramSteps, totalParams } from '@/engines/memory-math'
import { CONCEPT } from '@/lib/colors'
import { SelectKnob } from '@/components/lesson/Knob'
import { ShapeTag } from '@/components/lesson/ShapeTag'
import { StepPlayer } from '@/components/lesson/StepPlayer'

export function ParamWalkthrough() {
  const { modelId } = useWorkbench()
  const setModelId = (v: string) => updateWorkbench({ modelId: v })
  const model = getModel(modelId)
  const parts = useMemo(() => paramBreakdown(model), [model])
  const steps = useMemo(() => paramSteps(model), [model])
  const total = totalParams(model)

  return (
    <div>
      <div className="not-prose max-w-xs">
        <SelectKnob label="Model" value={modelId} onChange={setModelId} options={MODELS.map((m) => ({ value: m.id, label: m.name }))} />
      </div>
      <StepPlayer key={modelId} steps={steps} label={`Counting the parameters of ${model.name}`}>
        {(step, index, reduced) => {
          const activeIdx = step.partKey ? parts.findIndex((p) => p.key === step.partKey) : parts.length
          return (
            <div className="flex flex-col gap-4">
              <ol className="flex flex-col gap-2">
                {parts.map((p, i) => {
                  const state = i < activeIdx ? 'done' : i === activeIdx ? 'active' : 'todo'
                  const share = (p.count * p.repeats) / total
                  return (
                    <li
                      key={p.key}
                      className={`rounded-lg border p-2.5 transition-colors sm:p-3 ${
                        state === 'active' ? 'border-sky-400/70 bg-sky-400/5' : state === 'done' ? 'border-slate-700 bg-slate-900/60' : 'border-slate-800/70 opacity-45'
                      }`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <span className="text-sm font-medium text-slate-100">{p.label}</span>
                        <span className="font-mono text-xs text-slate-300">
                          {formatCount(p.count)}
                          {p.repeats > 1 && <span className="text-slate-500"> x {p.repeats}</span>}
                          {' = '}
                          <span className="text-slate-100">{formatCount(p.count * p.repeats)}</span>
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {p.shapes.map((s) => (
                          <ShapeTag key={s.name} name={s.name} shape={s.shape} concept="weights" />
                        ))}
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800" aria-hidden>
                        <motion.div
                          className="h-full rounded-full"
                          style={{ background: CONCEPT.weights }}
                          initial={false}
                          animate={{ width: state === 'todo' ? '0%' : `${Math.max(share * 100, 0.6)}%` }}
                          transition={{ duration: reduced ? 0 : 0.5 }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ol>
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs tracking-wide text-slate-400 uppercase">Running total</span>
                  <span className="font-mono text-lg text-slate-50">{step.runningTotal.toLocaleString('en-US')}</span>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-800" aria-hidden>
                  <motion.div
                    className="h-full"
                    style={{ background: CONCEPT.weights }}
                    initial={false}
                    animate={{ width: `${(step.runningTotal / total) * 100}%` }}
                    transition={{ duration: reduced ? 0 : 0.5 }}
                  />
                </div>
                {index === steps.length - 1 && (
                  <p className="mt-2 text-xs text-slate-400">
                    The per-layer parts (attention, MLP, norms) are {(((parts.filter((p) => p.repeats > 1).reduce((a, p) => a + p.count * p.repeats, 0)) / total) * 100).toFixed(0)}% of all
                    parameters, and the MLP alone is {((parts.find((p) => p.key === 'mlp')!.count * model.numLayers / total) * 100).toFixed(0)}%.
                  </p>
                )}
              </div>
            </div>
          )
        }}
      </StepPlayer>
    </div>
  )
}
