import { BYTES_PER_PARAM, formatBytes, type Dtype } from '@/engines/memory-math'
import { CONCEPT, type Concept } from '@/lib/colors'

/** A tensor's shape, dtype, and size. `shape` may contain symbols like "T". */
export function ShapeTag({ name, shape, dtype, concept = 'activations' }: { name?: string; shape: (number | string)[]; dtype?: Dtype; concept?: Concept }) {
  const numeric = shape.every((s) => typeof s === 'number')
  const bytes = numeric && dtype ? (shape as number[]).reduce((a, b) => a * b, 1) * BYTES_PER_PARAM[dtype] : null
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900/80 px-1.5 py-0.5 align-middle font-mono text-xs text-slate-200"
      title={
        concept === 'weights' && shape.length === 2
          ? `[out, in], as stored in PyTorch / Hugging Face checkpoints${bytes ? `. ${formatBytes(bytes)} in ${dtype}` : ''}`
          : bytes
            ? `${formatBytes(bytes)} in ${dtype}`
            : undefined
      }
    >
      <span className="h-2 w-2 rounded-sm" style={{ background: CONCEPT[concept] }} />
      {name && <span className="text-slate-400">{name}</span>}
      <span>[{shape.map((s) => (typeof s === 'number' ? s.toLocaleString('en-US') : s)).join(', ')}]</span>
      {dtype && <span className="text-slate-500">{dtype}</span>}
    </span>
  )
}
