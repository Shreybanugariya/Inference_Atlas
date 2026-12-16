import { useState } from 'react'
import { neuron, fmt, type Activation } from '@/engines/nn-basics'
import { CONCEPT } from '@/lib/colors'
import { RangeKnob, SelectKnob } from '@/components/lesson/Knob'
import { Calculator } from '@/components/lesson/Calculator'

const ACTS: { value: Activation; label: string }[] = [
  { value: 'relu', label: 'ReLU: max(0, z)' },
  { value: 'silu', label: 'SiLU: z x sigmoid(z) (Llama)' },
  { value: 'none', label: 'None (linear)' },
]

export function NeuronPlayground() {
  const [x, setX] = useState([1, 2, -1])
  const [w, setW] = useState([0.5, -0.25, 0.8])
  const [b, setB] = useState(0.1)
  const [act, setAct] = useState<Activation>('relu')
  const r = neuron(x, w, b, act)
  const set = (arr: number[], i: number, v: number) => arr.map((a, j) => (j === i ? v : a))

  return (
    <div className="not-prose my-6 rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:p-5">
      <svg viewBox="0 0 560 220" className="h-auto w-full" role="img" aria-label={`A neuron with output ${fmt(r.y)}`}>
        {x.map((xi, i) => {
          const y = 40 + i * 70
          const wi = w[i]!
          return (
            <g key={i}>
              <line x1="92" y1={y} x2="300" y2="110" stroke={wi >= 0 ? CONCEPT.weights : CONCEPT.compute} strokeWidth={1 + Math.abs(wi) * 3} strokeOpacity="0.75" />
              <circle cx="70" cy={y} r="22" fill={CONCEPT.activations} fillOpacity="0.18" stroke={CONCEPT.activations} />
              <text x="70" y={y + 5} textAnchor="middle" fontSize="14" fontFamily="ui-monospace, monospace" className="fill-slate-100">
                {xi}
              </text>
              <text x="20" y={y + 5} fontSize="13" className="fill-slate-500">
                x{i + 1}
              </text>
              <text x={170} y={y + (110 - y) * 0.38 - 6} fontSize="12" fontFamily="ui-monospace, monospace" style={{ fill: wi >= 0 ? CONCEPT.weights : CONCEPT.compute }}>
                w{i + 1}={wi}
              </text>
            </g>
          )
        })}
        <circle cx="330" cy="110" r="36" className="fill-slate-900 stroke-slate-500" strokeWidth="2" />
        <text x="330" y="104" textAnchor="middle" fontSize="12" className="fill-slate-400">
          z = {fmt(r.z)}
        </text>
        <text x="330" y="124" textAnchor="middle" fontSize="11" className="fill-slate-500">
          {act === 'none' ? 'linear' : act}
        </text>
        <line x1="366" y1="110" x2="470" y2="110" className="stroke-slate-500" strokeWidth="2" />
        <circle cx="500" cy="110" r="26" fill={CONCEPT.activations} fillOpacity={r.y === 0 ? 0.08 : 0.35} stroke={CONCEPT.activations} />
        <text x="500" y="115" textAnchor="middle" fontSize="14" fontFamily="ui-monospace, monospace" className="fill-slate-50">
          {fmt(r.y)}
        </text>
        <text x="330" y="170" textAnchor="middle" fontSize="12" className="fill-slate-500">
          bias b = {b}
        </text>
      </svg>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {x.map((xi, i) => (
          <RangeKnob key={`x${i}`} label={`input x${i + 1}`} value={xi} min={-2} max={2} step={0.5} onChange={(v) => setX(set(x, i, v))} />
        ))}
        <SelectKnob label="Activation" value={act} onChange={setAct} options={ACTS} />
        {w.map((wi, i) => (
          <RangeKnob key={`w${i}`} label={`weight w${i + 1}`} value={wi} min={-2} max={2} step={0.05} onChange={(v) => setW(set(w, i, v))} />
        ))}
        <RangeKnob label="bias b" value={b} min={-2} max={2} step={0.05} onChange={setB} />
      </div>
      <div className="mt-4">
        <Calculator
          lines={[
            { label: 'Weighted sum', formula: r.products.map((_, i) => `${x[i]} x ${w[i]}`).join(' + ') + ` + ${b}`, result: `z = ${fmt(r.z)}` },
            { label: 'Activation', formula: act === 'relu' ? 'max(0, z)' : act === 'silu' ? 'z x sigmoid(z)' : 'z (unchanged)', result: `y = ${fmt(r.y)}`, emphasis: true },
          ]}
        />
      </div>
    </div>
  )
}
