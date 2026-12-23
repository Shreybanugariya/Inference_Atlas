import { useState } from 'react'
import { RangeKnob } from '@/components/lesson/Knob'
import { TOKEN_COLORS } from './tokenColors'

/** Three logits you can drag, with softmax worked out column by column: exp, sum, divide. */
export function SoftmaxByHand() {
  const [logits, setLogits] = useState([6.0, 4.6, 3.9])
  const [temp, setTemp] = useState(1)
  const names = [' blue', ' clear', ' falling']
  const scaled = logits.map((l) => l / temp)
  const ex = scaled.map((x) => Math.exp(x))
  const sum = ex.reduce((a, b) => a + b, 0)
  const probs = ex.map((e) => e / sum)
  const f = (x: number) => (x >= 1000 ? x.toExponential(2) : x.toFixed(x >= 100 ? 1 : 2))

  return (
    <div className="not-prose my-6 rounded-xl border border-slate-800 bg-slate-900/50 p-3 sm:p-4">
      <div className="grid gap-3 sm:grid-cols-4">
        {logits.map((l, i) => (
          <RangeKnob
            key={i}
            label={`logit "${names[i]!.trim()}"`}
            value={l}
            min={-2}
            max={8}
            step={0.1}
            onChange={(v) => setLogits((xs) => xs.map((x, j) => (j === i ? v : x)))}
            format={(v) => v.toFixed(1)}
          />
        ))}
        <RangeKnob label="Temperature" value={temp} min={0.1} max={3} step={0.1} onChange={setTemp} format={(v) => v.toFixed(1)} />
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[28rem] text-sm">
          <thead>
            <tr className="text-left text-[11px] tracking-wide text-slate-500 uppercase">
              <th className="py-1 font-normal">token</th>
              <th className="py-1 text-right font-normal">1. logit</th>
              <th className="py-1 text-right font-normal">2. / T</th>
              <th className="py-1 text-right font-normal">3. exp()</th>
              <th className="py-1 text-right font-normal">4. / sum</th>
              <th className="w-1/4 py-1 font-normal" />
            </tr>
          </thead>
          <tbody className="font-mono">
            {logits.map((l, i) => (
              <tr key={i} className="border-t border-slate-800">
                <td className="py-1.5 text-slate-100">{names[i]}</td>
                <td className="py-1.5 text-right text-slate-300">{l.toFixed(1)}</td>
                <td className="py-1.5 text-right text-slate-300">{scaled[i]!.toFixed(2)}</td>
                <td className="py-1.5 text-right text-slate-300">{f(ex[i]!)}</td>
                <td className="py-1.5 text-right text-slate-50">{(probs[i]! * 100).toFixed(1)}%</td>
                <td className="py-1.5 pl-3">
                  <div className="h-3 rounded bg-slate-800">
                    <div className="h-3 rounded" style={{ width: `${probs[i]! * 100}%`, background: TOKEN_COLORS[i] }} />
                  </div>
                </td>
              </tr>
            ))}
            <tr className="border-t border-slate-700 text-slate-400">
              <td className="py-1.5" colSpan={3}>
                sum of exp()
              </td>
              <td className="py-1.5 text-right">{f(sum)}</td>
              <td className="py-1.5 text-right">100%</td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-400">
        exp() makes every score positive and stretches the gaps: a logit 1.4 higher becomes about 4x more likely (e<sup>1.4</sup> &asymp; 4.06). Dividing by the sum makes them add up
        to 100%. Temperature divides the logits first, so it shrinks (T &gt; 1) or stretches (T &lt; 1) those gaps.
      </p>
    </div>
  )
}
