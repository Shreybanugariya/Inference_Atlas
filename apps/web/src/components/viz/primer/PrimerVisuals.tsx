import type { ReactNode } from 'react'
import { CONCEPT } from '@/lib/colors'
import { PR } from '@/engines/primer/lessonNumbers'

/** Small diagrams for the primer. Each is one idea, readable at 270px wide. */

function Frame({ label, children, h = 160 }: { label: string; children: ReactNode; h?: number }) {
  return (
    <svg viewBox={`0 0 280 ${h}`} className="h-auto w-full max-w-[17rem]" role="img" aria-label={label}>
      {children}
    </svg>
  )
}
const T = ({ x, y, children, size = 11, anchor = 'start', cls = 'fill-slate-300', color }: { x: number; y: number; children: ReactNode; size?: number; anchor?: 'start' | 'middle' | 'end'; cls?: string; color?: string }) => (
  <text x={x} y={y} fontSize={size} textAnchor={anchor} className={color ? undefined : cls} style={color ? { fill: color } : undefined}>
    {children}
  </text>
)
const Box = ({ x, y, w, h, color, o = 0.2, dash }: { x: number; y: number; w: number; h: number; color: string; o?: number; dash?: boolean }) => (
  <rect x={x} y={y} width={w} height={h} rx="4" fill={color} fillOpacity={o} stroke={color} strokeOpacity="0.7" strokeDasharray={dash ? '4 3' : undefined} />
)
const Arrow = ({ d, color = '#64748b' }: { d: string; color?: string }) => (
  <>
    <defs>
      <marker id="pv-arrow" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0 0L6 3L0 6z" fill="#64748b" />
      </marker>
    </defs>
    <path d={d} fill="none" stroke={color} strokeWidth="1.5" markerEnd="url(#pv-arrow)" />
  </>
)

export function OpenWeightsViz() {
  return (
    <Frame label="Open weights can be downloaded and run on your own GPU; closed models are only reachable through an API">
      <Box x={10} y={14} w={120} h={58} color={CONCEPT.weights} />
      <T x={70} y={36} anchor="middle" size={12} cls="fill-slate-100">model files</T>
      <T x={70} y={54} anchor="middle" size={10} cls="fill-slate-400">*.safetensors</T>
      <Arrow d="M130 43 H168" />
      <Box x={170} y={14} w={100} h={58} color={CONCEPT.compute} o={0.15} />
      <T x={220} y={38} anchor="middle" size={12} cls="fill-slate-100">your GPU</T>
      <T x={220} y={56} anchor="middle" size={10} cls="fill-slate-400">you serve it</T>
      <T x={10} y={98} size={11} cls="fill-slate-400">Open: Llama, Qwen, Mistral, DeepSeek</T>
      <Box x={10} y={112} w={260} h={34} color={CONCEPT.overhead} o={0.1} dash />
      <T x={140} y={133} anchor="middle" size={11} cls="fill-slate-400">Closed: API only, weights stay private</T>
    </Frame>
  )
}

export function QuantizationViz() {
  const max = PR.bf16GB
  const rows: [string, number][] = [
    ['BF16 (2 bytes)', PR.bf16GB],
    ['FP8 (1 byte)', PR.bf16GB / 2],
    ['INT4 (0.5 byte)', PR.int4GB],
  ]
  return (
    <Frame label={`Llama 3.1 8B weights: ${PR.bf16GB} GB in BF16, ${PR.int4GB} GB in INT4`} h={150}>
      <T x={10} y={18} size={11} cls="fill-slate-400">Llama 3.1 8B weights</T>
      {rows.map(([label, gb], i) => (
        <g key={label} transform={`translate(10, ${32 + i * 38})`}>
          <T x={0} y={11} size={11}>{label}</T>
          <rect x={0} y={16} width={(gb / max) * 200} height={12} rx="3" fill={CONCEPT.weights} fillOpacity={0.85 - i * 0.2} />
          <T x={(gb / max) * 200 + 6} y={26} size={11} cls="fill-slate-200">{gb.toFixed(2)} GB</T>
        </g>
      ))}
    </Frame>
  )
}

export function PrefillDecodeViz() {
  return (
    <Frame label="Prefill processes all prompt tokens at once; decode adds one token per step" h={170}>
      <T x={10} y={16} size={11} color={CONCEPT.compute}>Prefill: whole prompt, one pass</T>
      {Array.from({ length: 8 }).map((_, i) => (
        <rect key={i} x={10 + i * 30} y={24} width="24" height="24" rx="4" fill={CONCEPT.activations} fillOpacity="0.85" className="pv-pulse" />
      ))}
      <T x={10} y={72} size={11} color={CONCEPT.memoryTraffic}>Decode: one new token per pass</T>
      {Array.from({ length: 8 }).map((_, i) => (
        <rect key={i} x={10 + i * 30} y={80} width="24" height="24" rx="4" fill={CONCEPT.activations} fillOpacity="0.15" stroke={CONCEPT.activations} strokeOpacity="0.4" />
      ))}
      {Array.from({ length: 4 }).map((_, i) => (
        <rect key={i} x={10 + i * 30} y={112} width="24" height="24" rx="4" fill={CONCEPT.kvCache} fillOpacity="0.85" className={`pv-step pv-step-${i}`} />
      ))}
      <T x={130} y={129} size={10} cls="fill-slate-400">&larr; output, token by token</T>
      <T x={10} y={158} size={10} cls="fill-slate-500">prefill = time to first token; decode = speed after</T>
    </Frame>
  )
}

export function KvCacheViz() {
  return (
    <Frame label="The KV cache keeps keys and values for every token in every layer, and grows with each new token" h={160}>
      <T x={10} y={16} size={11} cls="fill-slate-400">tokens so far &rarr;</T>
      {['layer 1', 'layer 2', 'layer 3', 'layer 32'].map((l, r) => (
        <g key={l} transform={`translate(0, ${26 + r * 30})`}>
          <T x={10} y={15} size={10} cls="fill-slate-500">{l}</T>
          {Array.from({ length: 9 }).map((_, c) => (
            <rect key={c} x={62 + c * 22} y={2} width="18" height="18" rx="3" fill={CONCEPT.kvCache} fillOpacity={c < 8 ? 0.75 : 0} stroke={CONCEPT.kvCache} strokeOpacity={c < 8 ? 0.9 : 0.5} strokeDasharray={c < 8 ? undefined : '3 2'} className={c === 7 ? 'pv-pulse' : undefined} />
          ))}
        </g>
      ))}
      <T x={10} y={152} size={10} cls="fill-slate-400">{`${PR.kvPerTokenKiB} KiB per token for Llama 3.1 8B`}</T>
    </Frame>
  )
}

export function PagedAttentionViz() {
  return (
    <Frame label="Without paging, each request reserves a big block and wastes most of it; with paging, memory is used in small pages" h={160}>
      <T x={10} y={16} size={11} cls="fill-slate-400">Before: reserve max length per request</T>
      {[0.35, 0.6, 0.2].map((used, i) => (
        <g key={i} transform={`translate(${10 + i * 88}, 24)`}>
          <rect width="80" height="34" rx="4" className="fill-slate-800/70" />
          <rect width={80 * used} height="34" rx="4" fill={CONCEPT.kvCache} fillOpacity="0.8" />
        </g>
      ))}
      <T x={10} y={74} size={10} cls="fill-slate-500">grey = reserved but empty</T>
      <T x={10} y={96} size={11} cls="fill-slate-400">PagedAttention: small pages on demand</T>
      {Array.from({ length: 13 }).map((_, i) => (
        <rect key={i} x={10 + i * 20} y={104} width="16" height="22" rx="3" fill={[CONCEPT.kvCache, CONCEPT.weights, CONCEPT.activations][i % 3]} fillOpacity="0.75" />
      ))}
      <T x={10} y={146} size={10} cls="fill-slate-500">pages from 3 requests, no gaps</T>
    </Frame>
  )
}

export function PrefixCachingViz() {
  return (
    <Frame label="Requests that start with the same system prompt reuse its cached keys and values" h={150}>
      {['User A', 'User B', 'User C'].map((u, i) => (
        <g key={u} transform={`translate(10, ${18 + i * 38})`}>
          <T x={0} y={15} size={10} cls="fill-slate-500">{u}</T>
          <rect x={46} y={2} width={130} height={20} rx="4" fill={CONCEPT.kvCache} fillOpacity={i === 0 ? 0.35 : 0.85} stroke={CONCEPT.kvCache} />
          <T x={111} y={16} anchor="middle" size={10} cls="fill-slate-100">{i === 0 ? 'system prompt' : 'reused'}</T>
          <rect x={180} y={2} width={40 + i * 12} height={20} rx="4" fill={CONCEPT.tokens} fillOpacity="0.35" stroke={CONCEPT.tokens} />
        </g>
      ))}
      <T x={10} y={140} size={10} cls="fill-slate-400">shared start computed once; only the new part is prefilled</T>
    </Frame>
  )
}

export function SpeculativeViz() {
  const draft = ['The', 'sky', 'is', 'blue', 'now']
  const ok = [true, true, true, true, false]
  return (
    <Frame label="A small draft model guesses several tokens; the big model checks them in one pass and keeps the correct ones" h={150}>
      <T x={10} y={16} size={11} cls="fill-slate-400">small model drafts 5 tokens</T>
      {draft.map((t, i) => (
        <g key={t} transform={`translate(${10 + i * 52}, 24)`}>
          <rect width="46" height="24" rx="4" fill={CONCEPT.tokens} fillOpacity="0.25" stroke={CONCEPT.tokens} strokeDasharray="3 2" />
          <T x={23} y={16} anchor="middle" size={11} cls="fill-slate-100">{t}</T>
        </g>
      ))}
      <T x={10} y={74} size={11} cls="fill-slate-400">big model checks all 5 in one pass</T>
      {draft.map((t, i) => (
        <g key={t} transform={`translate(${10 + i * 52}, 82)`}>
          <rect width="46" height="24" rx="4" fill={ok[i] ? CONCEPT.kvCache : CONCEPT.danger} fillOpacity={ok[i] ? 0.7 : 0.35} />
          <T x={23} y={16} anchor="middle" size={12} cls="fill-slate-50">{ok[i] ? '\u2713' : '\u2717'}</T>
        </g>
      ))}
      <T x={10} y={134} size={10} cls="fill-slate-400">4 tokens for one big-model step, plus 5 cheap small-model steps</T>
    </Frame>
  )
}

export function TensorParallelViz() {
  return (
    <Frame label="Tensor parallelism splits every weight matrix across GPUs; they combine partial results after every layer" h={160}>
      <T x={10} y={16} size={11} cls="fill-slate-400">one layer&apos;s weight matrix, split 4 ways</T>
      {[0, 1, 2, 3].map((g) => (
        <g key={g} transform={`translate(${14 + g * 66}, 26)`}>
          <rect width="56" height="58" rx="4" fill={CONCEPT.weights} fillOpacity={0.25 + g * 0.12} stroke={CONCEPT.weights} />
          <T x={28} y={34} anchor="middle" size={11} cls="fill-slate-100">{`GPU ${g}`}</T>
        </g>
      ))}
      <path d="M42 92 Q140 130 238 92" fill="none" stroke={CONCEPT.memoryTraffic} strokeWidth="2" strokeDasharray="4 3" />
      <T x={140} y={126} anchor="middle" size={10} color={CONCEPT.memoryTraffic}>combine (all-reduce) after every layer</T>
      <T x={140} y={150} anchor="middle" size={10} cls="fill-slate-500">needs fast links: NVLink</T>
    </Frame>
  )
}

export function ExpertParallelViz() {
  return (
    <Frame label="In a mixture-of-experts model, a router sends each token to a few experts that live on different GPUs" h={160}>
      <Box x={10} y={60} w={60} h={34} color={CONCEPT.tokens} />
      <T x={40} y={81} anchor="middle" size={11} cls="fill-slate-100">router</T>
      {[0, 1, 2, 3].map((e) => (
        <g key={e}>
          <path d={`M70 77 L172 ${20 + e * 38}`} stroke={e === 1 || e === 3 ? CONCEPT.activations : '#334155'} strokeWidth={e === 1 || e === 3 ? 2 : 1} />
          <rect x={174} y={6 + e * 38} width="96" height="28" rx="4" fill={CONCEPT.weights} fillOpacity={e === 1 || e === 3 ? 0.45 : 0.12} stroke={CONCEPT.weights} />
          <T x={222} y={24 + e * 38} anchor="middle" size={10} cls="fill-slate-100">{`expert ${e} \u00b7 GPU ${e}`}</T>
        </g>
      ))}
      <T x={10} y={124} size={10} cls="fill-slate-400">this token uses 2 of 4 experts</T>
      <T x={10} y={140} size={10} cls="fill-slate-500">tokens travel between GPUs (all-to-all)</T>
    </Frame>
  )
}

export function DisaggregatedViz() {
  return (
    <Frame label="Disaggregated serving runs prefill and decode on separate GPU pools and moves the KV cache between them" h={150}>
      <Box x={10} y={30} w={96} h={60} color={CONCEPT.compute} />
      <T x={58} y={56} anchor="middle" size={12} cls="fill-slate-100">prefill</T>
      <T x={58} y={74} anchor="middle" size={10} cls="fill-slate-400">GPU pool A</T>
      <Arrow d="M108 60 H170" color={CONCEPT.kvCache} />
      <T x={139} y={50} anchor="middle" size={10} color={CONCEPT.kvCache}>KV cache</T>
      <Box x={174} y={30} w={96} h={60} color={CONCEPT.memoryTraffic} />
      <T x={222} y={56} anchor="middle" size={12} cls="fill-slate-100">decode</T>
      <T x={222} y={74} anchor="middle" size={10} cls="fill-slate-400">GPU pool B</T>
      <T x={10} y={120} size={10} cls="fill-slate-400">compute-heavy and memory-heavy work</T>
      <T x={10} y={136} size={10} cls="fill-slate-400">stop slowing each other down</T>
    </Frame>
  )
}

export function KvRoutingViz() {
  return (
    <Frame label="A KV-aware router sends a request to the replica that already holds its cached prefix" h={160}>
      <Box x={10} y={62} w={70} h={34} color={CONCEPT.tokens} />
      <T x={45} y={83} anchor="middle" size={11} cls="fill-slate-100">router</T>
      {[0, 1, 2].map((r) => (
        <g key={r}>
          <path d={`M80 79 L168 ${30 + r * 48}`} stroke={r === 1 ? CONCEPT.kvCache : '#334155'} strokeWidth={r === 1 ? 2.5 : 1} />
          <rect x={170} y={12 + r * 48} width="100" height="36" rx="4" className="fill-slate-900 stroke-slate-700" />
          <T x={180} y={34 + r * 48} size={10} cls="fill-slate-300">{`replica ${r + 1}`}</T>
          {r === 1 && <rect x={238} y={20 + r * 48} width="24" height="20" rx="3" fill={CONCEPT.kvCache} fillOpacity="0.85" />}
        </g>
      ))}
      <T x={10} y={124} size={10} cls="fill-slate-400">replica 2 already has this chat&apos;s</T>
      <T x={10} y={138} size={10} cls="fill-slate-400">KV cache: no re-prefill needed</T>
    </Frame>
  )
}

export function GoodputViz() {
  const lat = [0.6, 0.9, 1.3, 0.7, 2.1, 0.8, 1.1, 2.6]
  const slo = 1.5
  return (
    <Frame label="Goodput counts only requests that met the latency target" h={160}>
      <T x={10} y={14} size={11} cls="fill-slate-400">latency of 8 requests</T>
      {lat.map((l, i) => (
        <rect key={i} x={14 + i * 32} y={130 - l * 40} width="22" height={l * 40} rx="3" fill={l <= slo ? CONCEPT.kvCache : CONCEPT.danger} fillOpacity="0.75" />
      ))}
      <line x1="10" x2="270" y1={130 - slo * 40} y2={130 - slo * 40} stroke={CONCEPT.activations} strokeDasharray="5 3" />
      <T x={270} y={124 - slo * 40} anchor="end" size={10} color={CONCEPT.activations}>target (SLO)</T>
      <T x={10} y={150} size={10} cls="fill-slate-300">throughput 8, goodput 6</T>
    </Frame>
  )
}

export function PipelineParallelViz() {
  return (
    <Frame label="Pipeline parallelism gives each GPU a consecutive block of layers; activations pass from one GPU to the next" h={160}>
      <T x={10} y={16} size={11} cls="fill-slate-400">80 layers split into 4 stages</T>
      {[0, 1, 2, 3].map((g) => (
        <g key={g}>
          <rect x={10 + g * 68} y={26} width="56" height="50" rx="4" fill={CONCEPT.weights} fillOpacity={0.2 + g * 0.1} stroke={CONCEPT.weights} />
          <T x={38 + g * 68} y={46} anchor="middle" size={11} cls="fill-slate-100">{`GPU ${g}`}</T>
          <T x={38 + g * 68} y={64} anchor="middle" size={9.5} cls="fill-slate-400">{`L${g * 20 + 1}-${g * 20 + 20}`}</T>
          {g < 3 && <Arrow d={`M${66 + g * 68} 51 H${76 + g * 68}`} color={CONCEPT.activations} />}
        </g>
      ))}
      <T x={10} y={100} size={10} cls="fill-slate-400">only activations cross, once per stage boundary</T>
      <T x={10} y={118} size={10} cls="fill-slate-400">works across servers; but a GPU idles while</T>
      <T x={10} y={132} size={10} cls="fill-slate-400">it waits for the previous stage (a bubble)</T>
    </Frame>
  )
}

export function ReplicasViz() {
  return (
    <Frame label="Data parallelism runs full copies of the model, each serving different users" h={150}>
      <Box x={10} y={58} w={64} h={34} color={CONCEPT.tokens} />
      <T x={42} y={79} anchor="middle" size={11} cls="fill-slate-100">users</T>
      {[0, 1, 2].map((r) => (
        <g key={r}>
          <path d={`M74 75 L150 ${28 + r * 46}`} stroke="#475569" strokeWidth="1.2" />
          <rect x={152} y={12 + r * 46} width="118" height="34" rx="4" fill={CONCEPT.weights} fillOpacity="0.2" stroke={CONCEPT.weights} />
          <T x={211} y={33 + r * 46} anchor="middle" size={10.5} cls="fill-slate-100">{`full model copy ${r + 1}`}</T>
        </g>
      ))}
      <T x={10} y={124} size={10} cls="fill-slate-400">no talking between copies;</T>
      <T x={10} y={138} size={10} cls="fill-slate-400">more copies = more users served</T>
    </Frame>
  )
}

export function TtftTpotViz() {
  return (
    <Frame label="Time to first token is the wait before the first word; time per output token is the gap between later words" h={130}>
      <line x1="10" x2="270" y1="60" y2="60" className="stroke-slate-600" />
      <rect x={10} y={48} width={96} height={24} rx="4" fill={CONCEPT.compute} fillOpacity="0.35" stroke={CONCEPT.compute} />
      <T x={58} y={64} anchor="middle" size={10.5} cls="fill-slate-100">prefill</T>
      {Array.from({ length: 7 }).map((_, i) => (
        <rect key={i} x={112 + i * 22} y={50} width="16" height="20" rx="3" fill={CONCEPT.kvCache} fillOpacity="0.75" />
      ))}
      <path d="M10 86 H108" stroke={CONCEPT.compute} strokeWidth="2" />
      <T x={10} y={102} size={11} color={CONCEPT.compute}>TTFT: wait for word 1</T>
      <path d="M134 34 H150" stroke={CONCEPT.kvCache} strokeWidth="2" />
      <T x={156} y={38} size={11} color={CONCEPT.kvCache}>TPOT: gap per word</T>
      <T x={10} y={124} size={10} cls="fill-slate-500">users feel both: one as delay, one as speed</T>
    </Frame>
  )
}

export function MemoryBoundViz() {
  return (
    <Frame label={`Decode does about ${PR.decodeIntensity} FLOPs per byte read; an H100 needs about ${PR.ridge} to keep its math units busy`} h={150}>
      <T x={10} y={16} size={11} cls="fill-slate-400">FLOPs done per byte read from memory</T>
      <rect x={10} y={30} width="250" height="18" rx="3" className="fill-slate-800" />
      <rect x={10} y={30} width={Math.max(3, (PR.decodeIntensity / PR.ridge) * 250)} height="18" rx="3" fill={CONCEPT.memoryTraffic} />
      <T x={20} y={66} size={11} color={CONCEPT.memoryTraffic}>{`decode, 1 user: ~${PR.decodeIntensity}`}</T>
      <rect x={10} y={78} width="250" height="18" rx="3" fill={CONCEPT.compute} fillOpacity="0.8" />
      <T x={20} y={114} size={11} color={CONCEPT.compute}>{`needed to be compute-bound: ~${PR.ridge}`}</T>
      <T x={10} y={138} size={10} cls="fill-slate-500">below the line, the math waits for memory</T>
    </Frame>
  )
}

export function ContinuousBatchingViz() {
  const rows = [
    [1, 1, 1, 1, 0, 0, 0, 0],
    [1, 1, 1, 1, 1, 1, 1, 0],
    [0, 0, 1, 1, 1, 0, 0, 0],
    [0, 0, 0, 0, 1, 1, 1, 1],
  ]
  return (
    <Frame label="Continuous batching lets requests join and leave the running batch at every step" h={150}>
      <T x={10} y={14} size={11} cls="fill-slate-400">decode steps &rarr;</T>
      {rows.map((r, i) => (
        <g key={i} transform={`translate(0, ${22 + i * 24})`}>
          <T x={10} y={14} size={10} cls="fill-slate-500">{`user ${i + 1}`}</T>
          {r.map((on, j) => (
            <rect key={j} x={58 + j * 26} y={2} width="22" height="16" rx="3" fill={[CONCEPT.tokens, CONCEPT.kvCache, CONCEPT.activations, CONCEPT.weights][i]} fillOpacity={on ? 0.8 : 0} stroke={on ? 'none' : '#334155'} strokeDasharray="2 2" />
          ))}
        </g>
      ))}
      <T x={10} y={132} size={10} cls="fill-slate-400">each column = one pass; no one waits for others</T>
    </Frame>
  )
}

export function ChunkedPrefillViz() {
  return (
    <Frame label="Chunked prefill splits a long prompt into pieces that share each step with ongoing decodes" h={140}>
      <T x={10} y={14} size={11} cls="fill-slate-400">each step = a little prefill + everyone's decode</T>
      {Array.from({ length: 4 }).map((_, s) => (
        <g key={s} transform={`translate(${10 + s * 66}, 24)`}>
          <rect width="58" height="26" rx="3" fill={CONCEPT.compute} fillOpacity="0.45" stroke={CONCEPT.compute} />
          <T x={29} y={17} anchor="middle" size={10} cls="fill-slate-100">{`chunk ${s + 1}`}</T>
          <rect y={32} width="58" height="18" rx="3" fill={CONCEPT.kvCache} fillOpacity="0.7" />
          <T x={29} y={45} anchor="middle" size={9.5} cls="fill-slate-50">decodes</T>
        </g>
      ))}
      <T x={10} y={100} size={10} cls="fill-slate-400">streaming never stalls for a whole long prompt;</T>
      <T x={10} y={116} size={10} cls="fill-slate-400">the new user's first token arrives a bit later</T>
    </Frame>
  )
}

export function SamplingViz() {
  const p = [0.46, 0.21, 0.12, 0.08, 0.05]
  const words = ['blue', 'clear', 'bright', 'dark', 'grey']
  return (
    <Frame label="The model scores every possible next token; sampling picks one, and temperature changes how adventurous the pick is" h={150}>
      <T x={10} y={14} size={11} cls="fill-slate-400">&quot;The sky is ...&quot; next-token probabilities</T>
      {p.map((v, i) => (
        <g key={i} transform={`translate(${16 + i * 52}, 0)`}>
          <rect x={0} y={112 - v * 170} width="34" height={v * 170} rx="3" fill={i === 0 ? CONCEPT.compute : CONCEPT.overhead} fillOpacity={i === 0 ? 0.85 : 0.5} />
          <T x={17} y={128} anchor="middle" size={10} cls="fill-slate-300">{words[i]}</T>
        </g>
      ))}
      <T x={10} y={146} size={10} cls="fill-slate-500">illustrative; low temperature favours the tallest bar</T>
    </Frame>
  )
}
