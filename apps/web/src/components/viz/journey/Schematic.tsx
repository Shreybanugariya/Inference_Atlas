import { CONCEPT } from '@/lib/colors'

export type SchematicPart = 'tokens' | 'embed' | 'norm' | 'attn' | 'kv' | 'mlp' | 'residual' | 'block' | 'lmhead' | 'sample' | 'loop'

/**
 * bbycroft-style mini diagram of a Llama-style model. Parts light up for the current
 * chapter and are clickable to jump there.
 */
export function Schematic({ active, numLayers, onPick }: { active: SchematicPart[]; numLayers: number; onPick: (p: SchematicPart) => void }) {
  const on = (p: SchematicPart) => active.includes(p)
  const box = (p: SchematicPart, x: number, y: number, w: number, h: number, label: string, color: string, sub?: string) => (
    <g role="button" tabIndex={0} aria-label={label} onClick={() => onPick(p)} onKeyDown={(e) => (e.key === 'Enter' ? onPick(p) : undefined)} className="cursor-pointer outline-none">
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="5"
        fill={color}
        fillOpacity={on(p) ? 0.35 : 0.12}
        stroke={color}
        strokeOpacity={on(p) ? 1 : 0.45}
        strokeWidth={on(p) ? 2 : 1}
        strokeDasharray={on(p) ? '4 2' : undefined}
      />
      <text x={x + w / 2} y={y + (sub ? h / 2 - 2 : h / 2 + 4)} textAnchor="middle" fontSize="10.5" className={on(p) ? 'fill-slate-50' : 'fill-slate-400'}>
        {label}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 11} textAnchor="middle" fontSize="8.5" className="fill-slate-500">
          {sub}
        </text>
      )}
    </g>
  )
  const arrow = (x1: number, y1: number, x2: number, y2: number) => <path d={`M${x1} ${y1}L${x2} ${y2}`} className="stroke-slate-600" strokeWidth="1.2" markerEnd="url(#sch-arrow)" />

  return (
    <svg viewBox="0 0 210 430" className="h-auto w-full max-w-[210px]" role="group" aria-label="Model diagram">
      <defs>
        <marker id="sch-arrow" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0 0L6 3L0 6z" className="fill-slate-600" />
        </marker>
      </defs>
      {/* tokens */}
      <g role="button" tabIndex={0} aria-label="Tokens" onClick={() => onPick('tokens')} className="cursor-pointer">
        {['Why', 'is', 'the', '...'].map((t, i) => (
          <g key={t} transform={`translate(${18 + i * 38}, 10)`}>
            <rect width="34" height="18" rx="3" fill={CONCEPT.tokens} fillOpacity={on('tokens') ? 0.4 : 0.15} stroke={CONCEPT.tokens} strokeOpacity={on('tokens') ? 1 : 0.4} />
            <text x="17" y="13" textAnchor="middle" fontSize="9.5" className="fill-slate-200">
              {t}
            </text>
          </g>
        ))}
      </g>
      {arrow(85, 30, 85, 44)}
      {box('embed', 40, 46, 90, 22, 'token embedding', CONCEPT.weights)}
      {arrow(85, 68, 85, 84)}

      {/* block */}
      <g role="button" tabIndex={0} aria-label="Transformer block" onClick={() => onPick('block')} className="cursor-pointer">
        <rect x="14" y="86" width="168" height="214" rx="8" className={on('block') ? 'fill-slate-800/70 stroke-cyan-400' : 'fill-slate-900/60 stroke-slate-700'} strokeWidth={on('block') ? 2 : 1} strokeDasharray={on('block') ? '5 3' : undefined} />
        <text x="22" y="100" fontSize="9.5" className="fill-slate-400">
          block i (x{numLayers})
        </text>
      </g>
      {box('norm', 45, 106, 80, 18, 'RMSNorm', CONCEPT.overhead)}
      {arrow(85, 124, 85, 134)}
      {box('attn', 30, 136, 110, 34, 'self-attention', CONCEPT.activations, 'Q K V, RoPE, causal')}
      {box('kv', 146, 140, 30, 26, 'KV', CONCEPT.kvCache)}
      <path d="M140 153H146" className="stroke-emerald-500" strokeWidth="1.2" />
      {arrow(85, 170, 85, 182)}
      <circle cx="85" cy="188" r="6" className="fill-slate-900 stroke-slate-500" />
      <text x="85" y="191.5" textAnchor="middle" fontSize="10" className="fill-slate-300">
        +
      </text>
      {arrow(85, 194, 85, 204)}
      {box('norm', 45, 206, 80, 18, 'RMSNorm', CONCEPT.overhead)}
      {arrow(85, 224, 85, 234)}
      {box('mlp', 30, 236, 110, 30, 'MLP (SwiGLU)', CONCEPT.weights)}
      {arrow(85, 266, 85, 276)}
      <circle cx="85" cy="282" r="6" className="fill-slate-900 stroke-slate-500" />
      <text x="85" y="285.5" textAnchor="middle" fontSize="10" className="fill-slate-300">
        +
      </text>
      {/* residual stream */}
      <path d="M85 80 H168 V188 H91 M168 188 V282 H91" fill="none" className={on('residual') ? 'stroke-amber-400' : 'stroke-slate-700'} strokeWidth={on('residual') ? 2 : 1} />
      {arrow(85, 288, 85, 312)}

      {box('lmhead', 40, 314, 90, 22, 'norm + LM head', CONCEPT.weights)}
      {arrow(85, 336, 85, 350)}
      {box('sample', 40, 352, 90, 22, 'softmax + sample', CONCEPT.compute)}
      {/* loop back */}
      <g role="button" tabIndex={0} aria-label="Loop" onClick={() => onPick('loop')} className="cursor-pointer">
        <path d="M130 363 H198 V19 H174" fill="none" className={on('loop') ? 'stroke-emerald-400' : 'stroke-slate-600'} strokeWidth={on('loop') ? 2.2 : 1.2} markerEnd="url(#sch-arrow)" />
        <text x="194" y="400" textAnchor="end" fontSize="9" className={on('loop') ? 'fill-emerald-300' : 'fill-slate-500'}>
          new token feeds back in
        </text>
      </g>
    </svg>
  )
}
