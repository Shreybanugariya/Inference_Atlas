import type { HardwareSpec, LlamaStyleConfig } from '@/data/types'
import { denseBf16Tflops } from '@/data/hardware'
import { formatBytes, kvBytesPerToken, totalParams, weightBytes, type Dtype } from '@/engines/memory-math'

/** Parameters that take part in matrix multiplies (everything but the embedding lookup). */
export const matmulParams = (m: LlamaStyleConfig) => totalParams(m) - m.vocabSize * m.hiddenSize

/**
 * Numbers for the guided journey: what one prefill pass and each decode step cost on a
 * given GPU, at ideal efficiency. Simplifications (labelled in the UI):
 * - FLOPs per token = 2 x matmul parameters: all parameters except the embedding table, which is
 *   a lookup, not a multiply. Attention-score FLOPs, which grow with context, are left out.
 * - Peak = dense BF16 Tensor Core throughput; real serving reaches a fraction of it.
 * - Bytes per pass = all weights once + the KV cache read by attention.
 * - Time = max(compute time, memory time): perfect overlap of math and memory traffic.
 */
export interface PassCost {
  tokens: number // tokens processed in this pass
  contextTokens: number // tokens whose K and V are read
  flops: number
  bytes: number
  computeMs: number
  memoryMs: number
  timeMs: number
  bound: 'compute' | 'memory'
  intensity: number // FLOPs per byte
}

export function passCost(model: LlamaStyleConfig, hw: HardwareSpec, tokens: number, contextTokens: number, weightDtype: Dtype = 'bf16', kvDtype: Dtype = 'bf16'): PassCost {
  const flops = 2 * matmulParams(model) * tokens
  const bytes = weightBytes(model, weightDtype) + kvBytesPerToken(model, kvDtype) * contextTokens
  const computeMs = (flops / (denseBf16Tflops(hw) * 1e12)) * 1000
  const memoryMs = (bytes / (hw.memoryBandwidthTBs * 1e12)) * 1000
  return {
    tokens,
    contextTokens,
    flops,
    bytes,
    computeMs,
    memoryMs,
    timeMs: Math.max(computeMs, memoryMs),
    bound: computeMs >= memoryMs ? 'compute' : 'memory',
    intensity: flops / bytes,
  }
}

/** Prefill: all prompt tokens in one pass. Attention writes (not reads) the new KV, so context read is 0. */
export const prefillCost = (m: LlamaStyleConfig, hw: HardwareSpec, promptTokens: number) => passCost(m, hw, promptTokens, 0)

/** Decode step i (0-based): one new token attending to prompt + i earlier outputs. */
export const decodeCost = (m: LlamaStyleConfig, hw: HardwareSpec, promptTokens: number, i: number) => passCost(m, hw, 1, promptTokens + i)

/** The point where a pass stops being memory-bound: FLOPs/byte of the hardware. */
export const ridgeIntensity = (hw: HardwareSpec) => (denseBf16Tflops(hw) * 1e12) / (hw.memoryBandwidthTBs * 1e12)

// ---- Animation frames -------------------------------------------------------------

/** Rows drawn on the canvas, top to bottom. */
export const ROWS = ['embed', 'layer1', 'layer2', 'layer3', 'layerN', 'lmhead', 'sample'] as const
export type Row = (typeof ROWS)[number]

export interface TourFrame {
  caption: string
  phase: 'prefill' | 'decode'
  /** Index of the output token being produced (0 = produced by prefill). */
  outIndex: number
  /** Deepest row the activation wave has reached in this pass. */
  row: number
  /** Output tokens already appended to the sequence (visible at the top). */
  generated: number
}

export function buildFrames(model: LlamaStyleConfig, hw: HardwareSpec, promptTokens: number, outTokens: string[]): TourFrame[] {
  const frames: TourFrame[] = []
  const L = model.numLayers
  const label = (r: Row) =>
    ({
      embed: 'Embedding lookup: each token ID picks a row of the embedding matrix.',
      layer1: `Layer 1 of ${L}: attention reads the cache, writes this pass's K and V, then the MLP.`,
      layer2: `Layer 2 of ${L}: same weights shape, different values. K and V are cached here too.`,
      layer3: `Layer 3 of ${L}.`,
      layerN: `Layer ${L} of ${L}: the last block. Every layer kept its own K and V.`,
      lmhead: 'Final norm and LM head: the last position becomes one score per vocabulary entry.',
      sample: 'Sampling picks one token ID; it is detokenized and streamed.',
    })[r]

  const pf = prefillCost(model, hw, promptTokens)
  ROWS.forEach((r, i) => {
    const extra =
      r === 'sample'
        ? ` First token "${outTokens[0] ?? ''}" ready. Ideal time to first token: ${pf.timeMs.toFixed(1)} ms (${pf.bound}-bound).`
        : i === 0
          ? ` Prefill: all ${promptTokens} prompt tokens go through together.`
          : ''
    frames.push({ caption: `${label(r)}${extra}`, phase: 'prefill', outIndex: 0, row: i, generated: r === 'sample' ? 1 : 0 })
  })

  for (let k = 1; k < outTokens.length; k++) {
    const dc = decodeCost(model, hw, promptTokens, k)
    ROWS.forEach((r, i) => {
      const head = i === 0 ? `Decode step ${k}: only the new token "${outTokens[k - 1]}" goes in. ` : ''
      const tail =
        r === 'sample'
          ? ` Produced "${outTokens[k]}". This step read ${formatBytes(dc.bytes)} from HBM for ${(dc.flops / 1e9).toFixed(1)} GFLOPs: ${dc.timeMs.toFixed(2)} ms, ${dc.bound}-bound.`
          : ''
      frames.push({ caption: `${head}${label(r)}${tail}`, phase: 'decode', outIndex: k, row: i, generated: r === 'sample' ? k + 1 : k })
    })
  }
  return frames
}
