import { CONCEPT } from '@/lib/colors'

/**
 * Home page illustration: a prompt becomes tokens, then vectors, then 32 layers of matrix
 * math on a GPU, then streamed output. Theme-aware via slate classes.
 */
/** Phone version: three readable steps instead of a shrunken diagram. */
export function HeroArtCompact() {
  const steps = [
    { label: 'Your prompt', detail: 'text -> token IDs', color: CONCEPT.tokens },
    { label: '32 layers on a GPU', detail: 'weights + KV cache in HBM', color: CONCEPT.weights },
    { label: 'Streamed answer', detail: 'one token per pass', color: CONCEPT.kvCache },
  ]
  return (
    <ol className="flex flex-col gap-2" aria-label="How a prompt becomes an answer">
      {steps.map((s, i) => (
        <li key={s.label} className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold text-slate-950" style={{ background: s.color }}>
            {i + 1}
          </span>
          <span>
            <span className="block text-sm font-medium text-slate-100">{s.label}</span>
            <span className="block font-mono text-[11px] text-slate-500">{s.detail}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

export function HeroArt() {
  const tokens = ['Why', ' is', ' the', ' sky', ' blue', '?']
  return (
    <svg viewBox="0 0 1000 250" className="h-auto w-full" role="img" aria-label="A prompt flowing through tokenizer, embeddings, transformer layers on a GPU, and back out as text">
      <defs>
        <linearGradient id="flow" x1="0" x2="1">
          <stop offset="0" stopColor={CONCEPT.tokens} />
          <stop offset="0.5" stopColor={CONCEPT.activations} />
          <stop offset="1" stopColor={CONCEPT.kvCache} />
        </linearGradient>
      </defs>
      <path d="M40 125 C 200 125, 220 125, 300 125 S 520 125, 600 125 S 820 125, 960 125" fill="none" stroke="url(#flow)" strokeWidth="2" strokeDasharray="5 7" opacity="0.7" />

      {/* 1. prompt */}
      <g>
        <rect x="20" y="92" width="150" height="66" rx="10" className="fill-slate-900 stroke-slate-700" />
        <text x="35" y="118" className="fill-slate-500" fontSize="11" fontFamily="ui-monospace, monospace">prompt</text>
        <text x="35" y="142" className="fill-slate-100" fontSize="14">Why is the sky blue?</text>
      </g>

      {/* 2. tokens */}
      <g>
        {tokens.map((t, i) => (
          <g key={t} transform={`translate(200, ${62 + i * 22})`}>
            <rect width="78" height="18" rx="4" fill={CONCEPT.tokens} opacity="0.16" stroke={CONCEPT.tokens} strokeOpacity="0.6" />
            <text x="6" y="13" fontSize="10.5" fontFamily="ui-monospace, monospace" className="fill-slate-200">
              {t.replace(' ', '·')}
            </text>
          </g>
        ))}
        <text x="200" y="210" className="fill-slate-500" fontSize="11">token IDs</text>
      </g>

      {/* 3. embedding vectors */}
      <g transform="translate(310, 62)">
        {tokens.map((_, r) =>
          Array.from({ length: 10 }).map((__, c) => (
            <rect key={`${r}-${c}`} x={c * 11} y={r * 22 + 3} width="9" height="12" rx="2" fill={CONCEPT.activations} opacity={0.25 + ((r * 7 + c * 3) % 10) / 14} />
          )),
        )}
        <text x="0" y="148" className="fill-slate-500" fontSize="11">vectors [T, 4096]</text>
      </g>

      {/* 4. GPU with layers */}
      <g transform="translate(470, 30)">
        <rect width="300" height="190" rx="14" className="fill-slate-950 stroke-slate-700" />
        <text x="16" y="24" className="fill-slate-500" fontSize="11" fontFamily="ui-monospace, monospace">GPU</text>
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={16 + i * 70} y="152" width="58" height="24" rx="4" fill={CONCEPT.memoryTraffic} opacity="0.25" stroke={CONCEPT.memoryTraffic} strokeOpacity="0.6" />
        ))}
        <text x="16" y="146" className="fill-slate-500" fontSize="10">HBM: weights + KV cache</text>
        {Array.from({ length: 8 }).map((_, i) => (
          <g key={i} transform={`translate(${30 + i * 30}, ${40 + (i % 2) * 6})`}>
            <rect width="22" height="80" rx="4" fill={CONCEPT.weights} opacity={0.18 + i * 0.07} stroke={CONCEPT.weights} strokeOpacity="0.7" />
            <rect y="56" width="22" height="10" rx="2" fill={CONCEPT.kvCache} opacity="0.75" />
          </g>
        ))}
        <text x="284" y="24" textAnchor="end" className="fill-slate-400" fontSize="11" fontFamily="ui-monospace, monospace">x32 layers</text>
      </g>

      {/* 5. output */}
      <g transform="translate(800, 92)">
        <rect width="180" height="66" rx="10" className="fill-slate-900 stroke-slate-700" />
        <text x="15" y="26" className="fill-slate-500" fontSize="11" fontFamily="ui-monospace, monospace">one token per pass</text>
        <text x="15" y="50" className="fill-slate-100" fontSize="14">
          Sunlight scatters
          <tspan fill={CONCEPT.kvCache}> |</tspan>
        </text>
      </g>
    </svg>
  )
}
