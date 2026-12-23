import { useMemo } from 'react'
import { motion } from 'motion/react'
import { MODELS, getModel } from '@/data/models'
import { tokenWalk, type WalkStep } from '@/engines/memory-math/tokenWalk'
import { formatCount } from '@/engines/memory-math'
import { CONCEPT } from '@/lib/colors'
import { SelectKnob } from '@/components/lesson/Knob'
import { StepPlayer } from '@/components/lesson/StepPlayer'
import { updateWorkbench, useWorkbench } from '@/lib/workbench'

type Step = WalkStep & { caption: string }

/** Pixels per number. One scale for every step, so the shapes can be compared by eye. */
const S = 120 / 4096
const MAX_DRAW = 470 // longer sides are drawn cut off with a break mark
const VB_W = 680
const n = (x: number) => x.toLocaleString('en-US')
const mb = (weights: number) => (weights * 2) / 1e6

function len(numbers: number) {
  const px = numbers * S
  return { px: Math.min(px, MAX_DRAW), cut: px > MAX_DRAW }
}

function Zigzag({ x, y, vertical, size }: { x: number; y: number; vertical: boolean; size: number }) {
  // A small break mark: "this side keeps going".
  const pts = vertical
    ? Array.from({ length: 7 }, (_, i) => `${x + (i * size) / 6},${y + (i % 2 ? 6 : 0)}`)
    : Array.from({ length: 7 }, (_, i) => `${x + (i % 2 ? 6 : 0)},${y + (i * size) / 6}`)
  return <polyline points={pts.join(' ')} fill="none" stroke="var(--color-slate-950, #020617)" strokeWidth={3} />
}

/**
 * Drawn the way PyTorch stores the weight: shape [out, in]. Rows = outputs (height), columns = inputs (width).
 * The input vector lies along the top, one number per column; each output number is one row dotted with it,
 * so the output vector stands on the right, one number per row.
 */
function StepCanvas({ step, reduced }: { step: Step; reduced: boolean }) {
  const t = { duration: reduced ? 0 : 0.45 }
  const left = 34
  const top = 58
  const isMatrix = step.kind === 'multiply' || step.kind === 'lookup'
  const lookup = step.kind === 'lookup'
  // For a lookup the table's rows are vocabulary entries and its columns are the d output numbers.
  const rows = len(lookup ? step.inDim : step.outDim)
  const cols = len(lookup ? step.outDim : step.inDim)
  const outLen = len(step.outDim)
  const boxW = step.kind === 'norm' || step.kind === 'mix' ? Math.max(cols.px, 140) : cols.px
  const boxH = step.kind === 'norm' ? 10 : step.kind === 'mix' ? 54 : rows.px
  const outX = left + boxW + 26
  const vbH = top + Math.max(boxH, outLen.px) + 44
  const kv = step.key === 'wk' || step.key === 'wv'
  const residual = step.key === 'wo' || step.key === 'down'

  return (
    <svg viewBox={`0 0 ${VB_W} ${vbH}`} className="w-full" role="img" aria-label={step.caption}>
      {/* title */}
      <text x={left} y={16} className="fill-sky-300 font-mono text-[12px]">
        {step.matrix
          ? step.kind === 'norm'
            ? `${step.matrix} [${n(step.outDim)}]: one scale per number`
            : `${step.matrix} [${n(lookup ? step.inDim : step.outDim)}, ${n(lookup ? step.outDim : step.inDim)}]`
          : step.key === 'mix'
            ? 'attention: mixes in earlier tokens (no weights)'
            : 'layers 2, 3, ... (same shapes, own weights)'}
      </text>
      {isMatrix && step.kind !== 'lookup' && (
        <text x={left} y={30} className="fill-slate-500 text-[10px]">
          [out, in]: {n(step.outDim)} rows, one per output number; {n(step.inDim)} columns, one per input number
        </text>
      )}
      {lookup && (
        <text x={left} y={30} className="fill-slate-500 text-[10px]">
          one row per vocabulary token; the token ID picks a row
        </text>
      )}

      {/* input vector along the top: one cell per column */}
      {lookup ? (
        <g>
          <rect x={left - 30} y={top + 16} width={24} height={14} rx={3} fill={`${CONCEPT.tokens}33`} stroke={CONCEPT.tokens} />
          <text x={left - 18} y={top + 26} textAnchor="middle" className="fill-cyan-200 font-mono text-[9px]">
            ID
          </text>
        </g>
      ) : (
        <>
          <motion.rect x={left} y={top - 20} height={12} rx={2} fill={CONCEPT.activations} initial={false} animate={{ width: len(step.inDim).px }} transition={t} />
          <text x={left + len(step.inDim).px + 6} y={top - 10} className="fill-amber-300 font-mono text-[10px]">
            in: {n(step.inDim)}
          </text>
        </>
      )}

      {/* the weight matrix */}
      {isMatrix && (
        <>
          <motion.rect x={left} y={top} rx={3} fill={`${CONCEPT.weights}30`} stroke={CONCEPT.weights} initial={false} animate={{ width: cols.px, height: rows.px }} transition={t}>
            <title>{`${step.matrix}: ${n(step.inDim)} in, ${n(step.outDim)} out = ${n(step.weights)} weights, ${mb(step.weights).toFixed(1)} MB in BF16`}</title>
          </motion.rect>
          {lookup && <rect x={left} y={top + 18} width={cols.px} height={10} fill={CONCEPT.weights} />}
          {rows.cut && <Zigzag x={left - 2} y={top + rows.px - 3} vertical size={cols.px + 4} />}
          {cols.cut && <Zigzag x={left + cols.px - 3} y={top - 2} vertical={false} size={rows.px + 4} />}
          {rows.cut && (
            <text x={left + 6} y={top + rows.px + 16} className="fill-slate-500 text-[10px]">
              {n(lookup ? step.inDim : step.outDim)} rows (drawn cut off)
            </text>
          )}
        </>
      )}
      {step.kind === 'norm' && <rect x={left} y={top} width={cols.px} height={10} rx={2} fill={CONCEPT.weights} opacity={0.7} />}
      {step.kind === 'mix' && (
        <rect x={left} y={top} width={boxW} height={boxH} rx={6} fill="none" stroke="#64748b" strokeDasharray="5 4" />
      )}

      {/* output vector on the right: one cell per row */}
      <path d={`M${left + boxW + 4} ${top + 8} H${outX - 4}`} stroke="#64748b" markerEnd="url(#arr)" />
      <motion.rect x={outX} y={top} width={12} rx={2} fill={CONCEPT.activations} initial={false} animate={{ height: outLen.px }} transition={t} />
      {outLen.cut && <Zigzag x={outX - 2} y={top + outLen.px - 3} vertical size={16} />}
      <text x={outX + 18} y={top + 10} className="fill-amber-300 font-mono text-[11px]">
        out: {n(step.vectorAfter)}
      </text>
      {kv && (
        <g>
          <rect x={outX + 18} y={top + 18} width={96} height={20} rx={4} fill={`${CONCEPT.kvCache}22`} stroke={CONCEPT.kvCache} />
          <text x={outX + 66} y={top + 32} textAnchor="middle" className="fill-emerald-300 text-[10px]">
            saved to KV cache
          </text>
        </g>
      )}
      {residual && (
        <text x={outX + 18} y={top + 28} className="fill-slate-400 text-[10px]">
          + added to the token&rsquo;s vector
        </text>
      )}
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0 L10 5 L0 10 z" fill="#64748b" />
        </marker>
      </defs>
    </svg>
  )
}

export function FollowOneToken() {
  const { modelId } = useWorkbench()
  const model = getModel(modelId)
  const steps = useMemo(() => tokenWalk(model) as Step[], [model])

  return (
    <div>
      <div className="not-prose max-w-xs">
        <SelectKnob label="Model" value={modelId} onChange={(v) => updateWorkbench({ modelId: v })} options={MODELS.map((m) => ({ value: m.id, label: m.name }))} />
      </div>
      <StepPlayer key={modelId} steps={steps} label={`Follow one token through ${model.name}`} intervalMs={3200}>
        {(step, index, reduced) => (
          <div className="flex flex-col gap-3">
            {/* the whole path at a glance: vector length after each step */}
            <ol className="flex flex-wrap items-center gap-1 font-mono text-[10px] sm:text-[11px]" aria-label="Vector size after each step">
              {steps.map((s, i) => (
                <li key={s.key} className="flex items-center gap-1">
                  <span
                    className={`rounded px-1.5 py-0.5 ${
                      i === index ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/60' : i < index ? 'text-slate-300' : 'text-slate-600'
                    }`}
                    title={s.matrix ?? s.key}
                  >
                    {s.matrix ? s.matrix.split(' ')[0] : s.key === 'mix' ? 'attend' : `x${model.numLayers}`} {n(s.vectorAfter)}
                  </span>
                  {i < steps.length - 1 && <span className="text-slate-700">&rarr;</span>}
                </li>
              ))}
            </ol>
            <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950/40 p-2">
              <div className="min-w-[520px]">
                <StepCanvas step={step} reduced={reduced} />
              </div>
            </div>
            <div className="grid gap-2 text-sm sm:grid-cols-3">
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                <div className="text-[10px] tracking-wide text-slate-500 uppercase">What comes out</div>
                <div className="mt-0.5 text-slate-200">{step.meaning}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                <div className="text-[10px] tracking-wide text-slate-500 uppercase">Weights in this step</div>
                <div className="mt-0.5 font-mono text-slate-100">
                  {step.weights === 0
                    ? step.key === 'lm-head'
                      ? 'none new (reuses the embedding table)'
                      : 'none'
                    : step.kind === 'norm'
                      ? `${n(step.weights)} scales`
                      : `${n(step.inDim)} x ${n(step.outDim)} = ${n(step.weights)}`}
                </div>
                {step.weights > 0 && <div className="text-xs text-slate-400">{mb(step.weights).toLocaleString('en-US', { maximumFractionDigits: 1 })} MB in BF16</div>}
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                <div className="text-[10px] tracking-wide text-slate-500 uppercase">How many in the model</div>
                <div className="mt-0.5 font-mono text-slate-100">
                  {step.weights === 0 ? '-' : step.repeats > 1 ? `x ${step.repeats} layers = ${formatCount(step.weights * step.repeats)}` : `once = ${formatCount(step.weights)}`}
                </div>
              </div>
            </div>
          </div>
        )}
      </StepPlayer>
    </div>
  )
}
