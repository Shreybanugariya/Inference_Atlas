import { layerSteps, matVec, fmt } from '@/engines/nn-basics'
import { CONCEPT } from '@/lib/colors'
import { StepPlayer } from '@/components/lesson/StepPlayer'

const W = [
  [0.5, -1, 0.25],
  [1, 0, -0.5],
  [-0.25, 0.75, 1],
  [0, 0.5, 0.5],
]
const X = [2, 1, -2]

export function LayerAsMatmul() {
  const steps = layerSteps(W, X)
  const out = matVec(W, X)
  return (
    <StepPlayer steps={steps} label="A layer of four neurons as a matrix multiply" intervalMs={2600}>
      {(step) => (
        <div className="flex flex-wrap items-center justify-center gap-4 font-mono text-sm sm:gap-6">
          <Matrix label="W  [4 x 3]  (weights, one row per neuron)" rows={W} highlight={step.row} color={CONCEPT.weights} />
          <span className="text-xl text-slate-500">x</span>
          <Matrix label="x  [3]" rows={X.map((v) => [v])} highlight={-2} color={CONCEPT.activations} />
          <span className="text-xl text-slate-500">=</span>
          <Matrix label="y  [4]" rows={out.map((v, i) => [i < step.done ? fmt(v) : '?'])} highlight={step.row} color={CONCEPT.activations} />
        </div>
      )}
    </StepPlayer>
  )
}

function Matrix({ label, rows, highlight, color }: { label: string; rows: (number | string)[][]; highlight: number; color: string }) {
  return (
    <figure className="flex flex-col items-center gap-1.5">
      <div className="rounded-lg border-x-2 border-slate-500 px-1.5 py-1">
        {rows.map((r, i) => (
          <div key={i} className="flex gap-1 rounded" style={{ background: i === highlight ? `${color}33` : undefined }}>
            {r.map((v, j) => (
              <span key={j} className="w-12 py-1 text-center text-slate-100">
                {v}
              </span>
            ))}
          </div>
        ))}
      </div>
      <figcaption className="max-w-40 text-center font-sans text-[11px] text-slate-500">{label}</figcaption>
    </figure>
  )
}
