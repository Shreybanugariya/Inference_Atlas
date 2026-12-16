import { useState } from 'react'
import { collapsedLine, tiny1D, type Activation, type Tiny1D } from '@/engines/nn-basics'
import { CONCEPT } from '@/lib/colors'
import { RangeKnob, SelectKnob } from '@/components/lesson/Knob'

const X_MIN = -1
const X_MAX = 3.5

export function ActivationMatters() {
  const [act, setAct] = useState<Activation>('relu')
  const [c, setC] = useState([1, -2, 2])
  const p: Tiny1D = { a: [1, 1, 1], b: [0, -1, -2], c, d: 0 }
  const pts = Array.from({ length: 181 }, (_, i) => {
    const x = X_MIN + ((X_MAX - X_MIN) * i) / 180
    return { x, y: tiny1D(x, p, act) }
  })
  const ys = pts.map((q) => q.y)
  const yMin = Math.min(-2, ...ys)
  const yMax = Math.max(2, ...ys)
  const sx = (x: number) => 40 + ((x - X_MIN) / (X_MAX - X_MIN)) * 500
  const sy = (y: number) => 220 - ((y - yMin) / (yMax - yMin)) * 200
  const line = collapsedLine(p)

  return (
    <div className="not-prose my-6 rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:p-5">
      <svg viewBox="0 0 560 240" className="h-auto w-full" role="img" aria-label="Network output as a function of its input">
        <line x1={sx(X_MIN)} x2={sx(X_MAX)} y1={sy(0)} y2={sy(0)} className="stroke-slate-700" />
        <line x1={sx(0)} x2={sx(0)} y1="20" y2="220" className="stroke-slate-700" />
        {[0, 1, 2, 3].map((t) => (
          <text key={t} x={sx(t)} y={sy(0) + 14} textAnchor="middle" fontSize="11" className="fill-slate-500">
            {t}
          </text>
        ))}
        <polyline points={pts.map((q) => `${sx(q.x)},${sy(q.y)}`).join(' ')} fill="none" stroke={CONCEPT.activations} strokeWidth="2.5" />
        <text x="548" y="18" textAnchor="end" fontSize="12" className="fill-slate-400">
          y = f(x)
        </text>
      </svg>
      <p className="mt-2 text-sm text-slate-300">
        {act === 'none'
          ? `No activation: whatever weights you pick, three neurons collapse into one straight line, y = ${line.slope} x + ${line.intercept}.`
          : `With ${act === 'relu' ? 'ReLU' : 'SiLU'}, each hidden neuron adds a bend. Stack enough of them and a network can bend into almost any shape.`}
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SelectKnob
          label="Activation"
          value={act}
          onChange={setAct}
          options={[
            { value: 'relu', label: 'ReLU' },
            { value: 'silu', label: 'SiLU' },
            { value: 'none', label: 'None' },
          ]}
        />
        {c.map((ci, i) => (
          <RangeKnob key={i} label={`output weight c${i + 1}`} value={ci} min={-3} max={3} step={0.5} onChange={(v) => setC(c.map((x, j) => (j === i ? v : x)))} />
        ))}
      </div>
    </div>
  )
}
