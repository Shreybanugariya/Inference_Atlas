import { EXAMPLE, backpropSteps, fmt } from '@/engines/nn-basics'
import { CONCEPT } from '@/lib/colors'
import { StepPlayer } from '@/components/lesson/StepPlayer'

const IN = [
  [60, 70],
  [60, 170],
]
const HID = [
  [260, 70],
  [260, 170],
]
const OUT = [460, 120]

export function BackpropStepper() {
  const { steps, f, g, next, f2 } = backpropSteps()
  const net = EXAMPLE.net
  return (
    <StepPlayer steps={steps} label="One training step: forward, loss, backward, update" intervalMs={4200}>
      {(step) => {
        const back = step.stage === 'backward'
        const updated = step.stage === 'update' || step.stage === 'forward2'
        const W1 = updated ? next.W1 : net.W1
        const W2 = updated ? next.W2 : net.W2
        const ff = step.stage === 'forward2' ? f2 : f
        // t = where along the edge the label sits; first-layer edges cross, so their labels sit near the inputs.
        const edge = (x1: number, y1: number, x2: number, y2: number, w: number, grad: number, key: string, changed: boolean, t = 0.5) => (
          <g key={key}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={back ? CONCEPT.compute : CONCEPT.weights} strokeWidth={1.5 + Math.abs(back ? grad : w) * 1.5} strokeOpacity="0.7" />
            <text
              x={x1 + (x2 - x1) * t}
              y={y1 + (y2 - y1) * t - 6}
              textAnchor="middle"
              fontSize="12"
              fontFamily="ui-monospace, monospace"
              style={{ fill: back ? CONCEPT.compute : changed ? CONCEPT.kvCache : CONCEPT.weights }}
            >
              {back ? `g ${fmt(grad)}` : fmt(w)}
            </text>
          </g>
        )
        return (
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <svg viewBox="0 0 540 240" className="h-auto w-full lg:w-2/3" role="img" aria-label="A 2-2-1 network">
              {HID.map(([hx, hy], i) => IN.map(([ix, iy], j) => edge(ix!, iy!, hx!, hy!, W1[i]![j]!, g.dW1[i]![j]!, `e1-${i}-${j}`, updated, 0.32)))}
              {HID.map(([hx, hy], i) => edge(hx!, hy!, OUT[0]!, OUT[1]!, W2[i]!, g.dW2[i]!, `e2-${i}`, updated))}
              {IN.map(([ix, iy], j) => (
                <g key={`in-${j}`}>
                  <circle cx={ix} cy={iy} r="24" fill={CONCEPT.activations} fillOpacity="0.18" stroke={CONCEPT.activations} />
                  <text x={ix} y={iy! + 5} textAnchor="middle" fontSize="14" fontFamily="ui-monospace, monospace" className="fill-slate-100">
                    {EXAMPLE.x[j]}
                  </text>
                </g>
              ))}
              {HID.map(([hx, hy], i) => (
                <g key={`h-${i}`}>
                  <circle cx={hx} cy={hy} r="26" className="fill-slate-900 stroke-slate-500" strokeWidth="1.5" />
                  <text x={hx} y={hy! + 5} textAnchor="middle" fontSize="13" fontFamily="ui-monospace, monospace" className="fill-slate-100">
                    {back ? `g ${fmt(g.dz1[i]!)}` : fmt(ff.h[i]!)}
                  </text>
                </g>
              ))}
              <circle cx={OUT[0]} cy={OUT[1]} r="28" fill={CONCEPT.activations} fillOpacity="0.3" stroke={CONCEPT.activations} />
              <text x={OUT[0]} y={OUT[1]! + 5} textAnchor="middle" fontSize="13" fontFamily="ui-monospace, monospace" className="fill-slate-50">
                {back ? `g ${fmt(g.dy)}` : fmt(ff.y)}
              </text>
              <text x={OUT[0]} y={OUT[1]! + 50} textAnchor="middle" fontSize="11" className="fill-slate-500">
                target {EXAMPLE.target}
              </text>
              <text x="60" y="225" textAnchor="middle" fontSize="11" className="fill-slate-500">
                inputs
              </text>
              <text x="260" y="225" textAnchor="middle" fontSize="11" className="fill-slate-500">
                hidden (ReLU)
              </text>
            </svg>
            <div className="flex-1">
              <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Loss</p>
              {[
                ['before', f.loss],
                ['after one step', f2.loss],
              ].map(([label, v]) => (
                <div key={String(label)} className="mt-2">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>{label}</span>
                    <span className="font-mono">{step.stage === 'forward' || (label === 'after one step' && step.stage !== 'forward2') ? '?' : fmt(Number(v))}</span>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full"
                      style={{
                        width: step.stage === 'forward' || (label === 'after one step' && step.stage !== 'forward2') ? '0%' : `${Math.max(1, (Number(v) / f.loss) * 100)}%`,
                        background: CONCEPT.compute,
                      }}
                    />
                  </div>
                </div>
              ))}
              <p className="mt-3 text-xs text-slate-500">{back ? 'Rose numbers are gradients: how much the loss changes if that value goes up.' : 'Blue numbers are weights; green ones were just updated.'}</p>
            </div>
          </div>
        )
      }}
    </StepPlayer>
  )
}
