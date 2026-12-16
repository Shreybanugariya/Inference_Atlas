import type { HardwareSpec, LlamaStyleConfig } from '@/data/types'
import { decodeCost, prefillCost, ridgeIntensity, ROWS, type TourFrame } from '@/engines/journey-tour'
import { formatBytes, kvBytesPerToken, weightBytes } from '@/engines/memory-math'
import { CONCEPT } from '@/lib/colors'

export type CanvasMode = 'intro' | 'tokens' | 'embed' | 'block' | 'stack' | 'head' | 'loop' | 'prefill' | 'decode' | 'hardware'

interface Props {
  mode: CanvasMode
  frame: TourFrame | null
  promptTokens: { id: number; text: string }[]
  outTokens: string[]
  model: LlamaStyleConfig
  hw: HardwareSpec
  showHardware: boolean
  reduced?: boolean
}

const COL_W = 50
const X0 = 92
const MAX_PROMPT_COLS = 6
const MAX_OUT_COLS = 6
const ROW_Y: Record<(typeof ROWS)[number], number> = { embed: 122, layer1: 172, layer2: 206, layer3: 240, layerN: 292, lmhead: 346, sample: 398 }
const LAYER_ROWS = ['layer1', 'layer2', 'layer3', 'layerN'] as const
const KV_X = X0 + (MAX_PROMPT_COLS + MAX_OUT_COLS) * COL_W + 26
const KV_STEP = 16
const W = KV_X + (MAX_PROMPT_COLS + MAX_OUT_COLS) * KV_STEP + 16
const ILLUSTRATIVE_PROBS = [0.62, 0.14, 0.09, 0.05, 0.03]

const short = (t: string) => {
  const s = t.replace(/\n/g, '↵').replace(/ /g, '·')
  return s.length > 6 ? `${s.slice(0, 5)}…` : s
}

/** "Settled" frames for the explanatory chapters, so every chapter draws a meaningful state. */
function staticFrame(mode: CanvasMode): TourFrame | null {
  const f = (row: number, generated: number, phase: TourFrame['phase'] = 'prefill', outIndex = 0): TourFrame => ({ caption: '', phase, outIndex, row, generated })
  switch (mode) {
    case 'intro':
    case 'tokens':
      return null
    case 'embed':
      return f(0, 0)
    case 'block':
    case 'stack':
      return f(4, 0)
    case 'head':
      return f(6, 1)
    case 'loop':
      return f(6, 2, 'decode', 1)
    case 'hardware':
      return f(6, 4, 'decode', 3)
    default:
      return null
  }
}

export function TourCanvas({ mode, frame, promptTokens, outTokens, model, hw, showHardware, reduced }: Props) {
  const f = frame ?? staticFrame(mode)
  const T = promptTokens.length
  const shownPrompt = promptTokens.slice(-MAX_PROMPT_COLS)
  const hiddenPrompt = T - shownPrompt.length
  const generated = f?.generated ?? 0
  const outShown = outTokens.slice(0, Math.min(generated, MAX_OUT_COLS))
  const futureSlots = Math.max(0, Math.min(outTokens.length, MAX_OUT_COLS) - outShown.length)
  const cols = [...shownPrompt.map((t) => ({ text: t.text, id: t.id as number | null, out: false })), ...outShown.map((t) => ({ text: t, id: null, out: true }))]
  const promptCols = shownPrompt.length
  const colX = (i: number) => X0 + i * COL_W

  // Which column is computing in this frame, and how deep the wave is.
  const activeCols = new Set<number>()
  if (f) {
    if (f.phase === 'prefill') for (let i = 0; i < promptCols; i++) activeCols.add(i)
    else activeCols.add(promptCols + f.outIndex - 1)
  }
  const wave = f?.row ?? -1
  const lastActive = f ? (f.phase === 'prefill' ? promptCols - 1 : promptCols + f.outIndex - 1) : -1
  // Columns that finished a pass earlier: their K and V are cached.
  const doneBefore = (c: number) => (f ? (f.phase === 'prefill' ? false : c < promptCols + f.outIndex - 1) : false)
  const kvFilled = (c: number, layerRowIdx: number) => doneBefore(c) || (activeCols.has(c) && wave >= layerRowIdx)

  // Tokens whose KV is cached right now (all of them, not only the visible columns).
  const cachedTokens = !f ? 0 : f.phase === 'prefill' ? (wave >= 1 ? T : 0) : T + f.outIndex - 1 + (wave >= 1 ? 1 : 0)
  const kvAllLayers = kvBytesPerToken(model, 'bf16') * cachedTokens

  const cost = !f ? null : f.phase === 'prefill' ? prefillCost(model, hw, T) : decodeCost(model, hw, T, f.outIndex - 1)
  const height = showHardware ? 640 : 490
  const highlightRows: string[] =
    mode === 'embed' ? ['embed'] : mode === 'block' ? ['layer1'] : mode === 'stack' ? [...LAYER_ROWS] : mode === 'head' ? ['lmhead', 'sample'] : []

  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="h-auto w-full" role="img" aria-label="Animated view of tokens flowing through the model">
      <defs>
        <marker id="tc-arrow" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0L6 3L0 6z" className="fill-slate-500" />
        </marker>
      </defs>

      {/* row labels */}
      {[
        ['tokens', 50],
        ['embedding', ROW_Y.embed],
        ['layer 1', ROW_Y.layer1],
        ['layer 2', ROW_Y.layer2],
        ['layer 3', ROW_Y.layer3],
        [`layer ${model.numLayers}`, ROW_Y.layerN],
        ['LM head', ROW_Y.lmhead],
        ['sample', ROW_Y.sample],
      ].map(([label, y], i) => (
        <text key={String(label)} x={X0 - 8} y={Number(y) + 15} textAnchor="end" fontSize="14" className={highlightRows.includes(i === 0 ? 'tokens' : ROWS[i - 1] ?? '') ? 'fill-cyan-300' : 'fill-slate-500'}>
          {label}
        </text>
      ))}
      <text x={X0 - 8} y={ROW_Y.layer3 + 44} textAnchor="end" fontSize="13" className="fill-slate-600">
        &#8942;
      </text>
      {highlightRows.length > 0 && (
        <rect
          x={X0 - 66}
          y={ROW_Y[highlightRows[0] as keyof typeof ROW_Y] - 8}
          width={KV_X - X0 + 50}
          height={ROW_Y[highlightRows.at(-1) as keyof typeof ROW_Y] - ROW_Y[highlightRows[0] as keyof typeof ROW_Y] + 40}
          rx="8"
          fill="none"
          className="stroke-cyan-400/60"
          strokeDasharray="5 4"
        />
      )}

      {hiddenPrompt > 0 && (
        <text x={X0 - 84} y={30} fontSize="12" className="fill-slate-500">
          +{hiddenPrompt} earlier prompt {hiddenPrompt === 1 ? "token" : "tokens"} (processed too)
        </text>
      )}

      {/* token chips */}
      {cols.map((c, i) => (
        <g key={`tok-${i}`} transform={`translate(${colX(i)}, 40)`}>
          <rect width={COL_W - 6} height="24" rx="4" fill={c.out ? CONCEPT.kvCache : CONCEPT.tokens} fillOpacity={mode === 'tokens' || c.out ? 0.3 : 0.16} stroke={c.out ? CONCEPT.kvCache : CONCEPT.tokens} strokeOpacity="0.7" />
          <text x={(COL_W - 6) / 2} y="17" textAnchor="middle" fontSize="13.5" fontFamily="ui-monospace, monospace" className="fill-slate-100">
            {short(c.text)}
          </text>
          {mode === 'tokens' && c.id !== null && (
            <text x={(COL_W - 6) / 2} y="36" textAnchor="middle" fontSize="10" fontFamily="ui-monospace, monospace" className="fill-slate-400">
              {c.id}
            </text>
          )}
        </g>
      ))}

      {/* slots for tokens not generated yet */}
      {Array.from({ length: futureSlots }).map((_, i) => (
        <g key={`future-${i}`} transform={`translate(${colX(cols.length + i)}, 40)`}>
          <rect width={COL_W - 6} height="24" rx="4" fill="none" className="stroke-slate-700" strokeDasharray="3 3" />
          <text x={(COL_W - 6) / 2} y="17" textAnchor="middle" fontSize="13" className="fill-slate-600">
            ?
          </text>
        </g>
      ))}
      {cols.length === promptCols && futureSlots > 0 && (
        <text x={colX(promptCols)} y={30} fontSize="12" className="fill-slate-500">
          output tokens appear here, one per pass
        </text>
      )}

      {/* activation cells */}
      {cols.map((_, c) =>
        ROWS.slice(0, 6).map((r, ri) => {
          const lit = activeCols.has(c) && wave >= ri
          const past = doneBefore(c) || (f?.phase === 'decode' && c < promptCols)
          return (
            <rect
              key={`cell-${c}-${r}`}
              x={colX(c)}
              y={ROW_Y[r]}
              width={COL_W - 6}
              height="24"
              rx="3"
              fill={lit ? CONCEPT.activations : 'transparent'}
              fillOpacity={lit ? (wave === ri ? 0.95 : 0.45) : 0}
              className={lit ? '' : past ? 'stroke-slate-700' : 'stroke-slate-800'}
              strokeDasharray={past && !lit ? '2 2' : undefined}
              style={{ transition: reduced ? undefined : 'fill-opacity 200ms' }}
            />
          )
        }),
      )}

      {/* LM head output: logits for the last active position */}
      {f && wave >= 5 && lastActive >= 0 && (
        <g transform={`translate(${colX(lastActive)}, ${ROW_Y.sample})`}>
          {ILLUSTRATIVE_PROBS.map((p, i) => (
            <rect key={i} x={i * 9} y={38 - p * 60} width="7" height={p * 60} rx="1" fill={i === 0 ? CONCEPT.compute : CONCEPT.overhead} fillOpacity={i === 0 ? 0.9 : 0.5} />
          ))}
          {wave >= 6 && (
            <text x="0" y="56" fontSize="13" fontFamily="ui-monospace, monospace" style={{ fill: CONCEPT.kvCache }}>
              &rarr; {short(outTokens[f.outIndex] ?? '')}
            </text>
          )}
        </g>
      )}

      {/* loop arrow from sample back to the token row */}
      {f && wave >= 6 && (
        <path
          d={`M${colX(lastActive) + 44} ${ROW_Y.sample + 30} H${KV_X - 16} V51 H${colX(promptCols + f.outIndex) + COL_W - 2}`}
          fill="none"
          className={mode === 'loop' ? 'stroke-emerald-400' : 'stroke-emerald-500/60'}
          strokeWidth={mode === 'loop' ? 2.2 : 1.4}
          strokeDasharray="5 4"
          markerEnd="url(#tc-arrow)"
        />
      )}

      {/* KV cache panel */}
      <g>
        <text x={KV_X} y={ROW_Y.layer1 - 22} fontSize="13" className="fill-slate-300">
          KV cache (HBM), per layer
        </text>
        {LAYER_ROWS.map((r) => {
          const ri = ROWS.indexOf(r)
          const reading = f?.phase === 'decode' && wave === ri
          return (
            <g key={`kv-${r}`}>
              {cols.slice(0, MAX_PROMPT_COLS + MAX_OUT_COLS).map((_, c) => (
                <rect
                  key={c}
                  x={KV_X + c * KV_STEP}
                  y={ROW_Y[r] + 4}
                  width="13"
                  height="13"
                  rx="2"
                  fill={kvFilled(c, ri) ? CONCEPT.kvCache : 'transparent'}
                  fillOpacity={kvFilled(c, ri) ? (reading && doneBefore(c) ? 1 : 0.55) : 0}
                  className={reading && doneBefore(c) ? 'stroke-emerald-200' : 'stroke-slate-800'}
                />
              ))}
              {reading &&
                cols.map((_, c) =>
                  doneBefore(c) && c < MAX_PROMPT_COLS + MAX_OUT_COLS ? (
                    <path key={`rd-${c}`} d={`M${colX(lastActive) + COL_W - 6} ${ROW_Y[r] + 11} L${KV_X + c * KV_STEP + 6} ${ROW_Y[r] + 11}`} className="stroke-emerald-400/25" strokeWidth="1" />
                  ) : null,
                )}
            </g>
          )
        })}
        <text x={KV_X} y={ROW_Y.layerN + 42} fontSize="12.5" className="fill-slate-400">
          {cachedTokens} tokens cached x {model.numLayers} layers
        </text>
        <text x={KV_X} y={ROW_Y.layerN + 60} fontSize="13" fontFamily="ui-monospace, monospace" style={{ fill: CONCEPT.kvCache }}>
          = {formatBytes(kvAllLayers)}
        </text>
        {f?.phase === 'decode' && (
          <text x={KV_X} y={ROW_Y.layerN + 78} fontSize="12" className="fill-slate-500">
            attention reads all cached K, V
          </text>
        )}
      </g>

      {/* phase badge */}
      {f && (
        <g transform={`translate(${W - 150}, 18)`}>
          <rect width="140" height="24" rx="12" fill={f.phase === 'prefill' ? CONCEPT.compute : CONCEPT.memoryTraffic} fillOpacity="0.18" />
          <text x="70" y="16" textAnchor="middle" fontSize="12" fontWeight="600" style={{ fill: f.phase === 'prefill' ? CONCEPT.compute : CONCEPT.memoryTraffic }}>
            {f.phase === 'prefill' ? `PREFILL: ${T} tokens` : `DECODE: step ${f.outIndex}`}
          </text>
        </g>
      )}

      {showHardware && <HardwareBand model={model} hw={hw} cost={cost} kvBytes={kvAllLayers} />}
    </svg>
  )
}

function HardwareBand({ model, hw, cost, kvBytes }: { model: LlamaStyleConfig; hw: HardwareSpec; cost: ReturnType<typeof prefillCost> | null; kvBytes: number }) {
  const y = 500
  const barX = 30
  const barW = 430
  const cap = hw.memoryGB * 1e9
  const wB = weightBytes(model, 'bf16')
  const fits = wB + kvBytes <= cap
  const wW = Math.min(barW, (wB / cap) * barW)
  const kW = Math.max(kvBytes > 0 ? 2 : 0, Math.min(barW - wW, (kvBytes / cap) * barW))
  const compute = cost?.bound === 'compute'
  const litTiles = !cost ? 0 : compute ? 24 : Math.max(1, Math.round(24 * (cost.computeMs / cost.memoryMs)))
  const smX = 590
  return (
    <g>
      <rect x="10" y={y - 16} width={W - 20} height="150" rx="12" className="fill-slate-950 stroke-slate-800" />
      <text x={barX} y={y + 6} fontSize="13" fontWeight="600" className="fill-slate-200">
        {hw.name}: HBM {hw.memoryGB} GB at {hw.memoryBandwidthTBs} TB/s
      </text>
      <rect x={barX} y={y + 18} width={barW} height="24" rx="4" className="fill-slate-800" />
      <rect x={barX} y={y + 18} width={wW} height="24" rx="4" fill={CONCEPT.weights} fillOpacity="0.85" />
      <rect x={barX + wW} y={y + 18} width={kW} height="24" fill={CONCEPT.kvCache} />
      <text x={barX} y={y + 60} fontSize="12" style={{ fill: CONCEPT.weights }}>
        weights {formatBytes(wB)}{fits ? '' : ' (does not fit on one GPU)'}
      </text>
      <text x={barX + barW} y={y + 60} textAnchor="end" fontSize="12" style={{ fill: CONCEPT.kvCache }}>
        KV {formatBytes(kvBytes)}
      </text>

      <path d={`M${barX + barW + 8} ${y + 30} H${smX - 12}`} stroke={CONCEPT.memoryTraffic} strokeWidth={cost && !compute ? 4 : 2} markerEnd="url(#tc-arrow)" />
      {cost && (
        <text x={barX + barW + 10} y={y + 56} fontSize="12" style={{ fill: CONCEPT.memoryTraffic }}>
          {formatBytes(cost.bytes)}/pass
        </text>
      )}

      <text x={smX} y={y + 6} fontSize="12" className="fill-slate-400">
        SMs (Tensor Cores)
      </text>
      {Array.from({ length: 24 }).map((_, i) => (
        <rect key={i} x={smX + (i % 8) * 28} y={y + 16 + Math.floor(i / 8) * 18} width="23" height="13" rx="2" fill={CONCEPT.compute} fillOpacity={i < litTiles ? 0.85 : 0.1} />
      ))}
      {cost && (
        <text x={smX} y={y + 86} fontSize="12" className="fill-slate-400">
          {compute ? 'busy: compute-bound' : 'mostly idle: waiting on memory'}
        </text>
      )}

      {cost && (
        <text x={barX} y={y + 86} fontSize="13" className="fill-slate-200">
          {`${cost.tokens} token${cost.tokens > 1 ? 's' : ''} this pass, ${(cost.flops / 1e9).toFixed(1)} GFLOPs`}
        </text>
      )}
      {cost && (
        <text x={barX} y={y + 108} fontSize="13" className="fill-slate-300">
          {`ideal ${cost.timeMs < 1 ? cost.timeMs.toFixed(3) : cost.timeMs.toFixed(2)} ms, ${cost.bound}-bound: ${cost.intensity.toFixed(1)} FLOPs/byte vs ridge ${ridgeIntensity(hw).toFixed(0)}`}
        </text>
      )}
    </g>
  )
}
