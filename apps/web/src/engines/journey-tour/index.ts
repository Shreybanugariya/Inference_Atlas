import type { HardwareSpec, LlamaStyleConfig } from '@/data/types'
import { denseBf16Tflops } from '@/data/hardware'
import { formatBytes, kvBytesPerToken, totalParams, weightBytes, type Dtype } from '@/engines/memory-math'

/** Parameters that take part in matrix multiplies for one token: everything but the embedding lookup,
 *  with the LM head counted once (a tied model reuses the embedding table there, but still multiplies). */
export const matmulParams = (m: LlamaStyleConfig) => totalParams(m) - m.vocabSize * m.hiddenSize + (m.tiedEmbeddings ? m.vocabSize * m.hiddenSize : 0)

/** Bytes of weights read from memory by one forward pass: all multiplied weights (the embedding table is only gathered). */
export const weightTrafficBytes = (m: LlamaStyleConfig, dtype: Dtype = 'bf16') => (weightBytes(m, dtype) * matmulParams(m)) / totalParams(m)

/** The LM head's weights. Engines only compute logits where a token is sampled: the last position of each sequence. */
export const lmHeadParams = (m: LlamaStyleConfig) => m.vocabSize * m.hiddenSize

/** Attention FLOPs per query-key pair across the whole model: Q.K (2h) plus weights x V (2h), per query head, per layer. */
export const attnFlopsPerPair = (m: LlamaStyleConfig) => 4 * m.numHeads * m.headDim * m.numLayers

/**
 * Query-key pairs for one pass. Each sequence adds `t` new tokens on top of `c` cached ones; with the causal mask,
 * new token j attends to the c cached tokens and to new tokens 0..j. Pairs per sequence = t*c + t(t+1)/2.
 */
export function attentionPairs(newTokensPerSeq: number, cachedPerSeq: number, sequences = 1): number {
  const t = newTokensPerSeq
  return sequences * (t * cachedPerSeq + (t * (t + 1)) / 2)
}

/**
 * What one forward pass costs on a given GPU, at ideal efficiency. Simplifications (labelled in the UI):
 * - Matmul FLOPs = 2 x weights x tokens for every layer, plus the LM head only at the last position of each
 *   sequence (as vLLM and Hugging Face do). The embedding table is a lookup, not a multiply.
 * - Attention FLOPs = 4 x heads x head_dim x layers per causal query-key pair. This is what makes long prompts
 *   expensive: at 100k tokens it is larger than all the matmuls for Llama 3.1 8B.
 * - Peak = dense BF16 Tensor Core throughput; real serving reaches a fraction of it.
 * - Bytes per pass = every weight that takes part in a multiply, read once, + the cached K and V read by attention.
 *   The embedding table is not read whole: each token gathers one row (negligible), unless the LM head shares it.
 * - Time = max(compute time, memory time): perfect overlap of math and memory traffic.
 */
export interface PassCost {
  tokens: number // new tokens processed in this pass, all sequences together
  contextTokens: number // cached tokens whose K and V are read, all sequences together
  sequences: number
  matmulFlops: number
  attnFlops: number
  flops: number
  bytes: number
  computeMs: number
  memoryMs: number
  timeMs: number
  bound: 'compute' | 'memory'
  intensity: number // FLOPs per byte
}

/**
 * @param tokens new tokens in this pass, summed over `sequences` equal-length sequences
 * @param contextTokens cached tokens read by attention, summed over the sequences
 */
export function passCost(
  model: LlamaStyleConfig,
  hw: HardwareSpec,
  tokens: number,
  contextTokens: number,
  weightDtype: Dtype = 'bf16',
  kvDtype: Dtype = 'bf16',
  sequences = 1,
): PassCost {
  const body = matmulParams(model) - lmHeadParams(model)
  const matmulFlops = 2 * body * tokens + 2 * lmHeadParams(model) * sequences
  const attnFlops = attnFlopsPerPair(model) * attentionPairs(tokens / sequences, contextTokens / sequences, sequences)
  const flops = matmulFlops + attnFlops
  const bytes = weightTrafficBytes(model, weightDtype) + kvBytesPerToken(model, kvDtype) * contextTokens
  const computeMs = (flops / (denseBf16Tflops(hw) * 1e12)) * 1000
  const memoryMs = (bytes / (hw.memoryBandwidthTBs * 1e12)) * 1000
  return {
    tokens,
    contextTokens,
    sequences,
    matmulFlops,
    attnFlops,
    flops,
    bytes,
    computeMs,
    memoryMs,
    timeMs: Math.max(computeMs, memoryMs),
    bound: computeMs >= memoryMs ? 'compute' : 'memory',
    intensity: flops / bytes,
  }
}

/** Prefill: all prompt tokens in one pass. With a cached prefix, only the rest is computed, and it reads the cached K and V. */
export const prefillCost = (m: LlamaStyleConfig, hw: HardwareSpec, promptTokens: number, cachedTokens = 0) =>
  passCost(m, hw, promptTokens - cachedTokens, cachedTokens)

/** Decode step i (0-based): one new token attending to prompt + i earlier outputs. */
export const decodeCost = (m: LlamaStyleConfig, hw: HardwareSpec, promptTokens: number, i: number) => passCost(m, hw, 1, promptTokens + i)

/** One decode step for a batch: `batch` sequences, each adding one token on top of `contextPerSeq` cached tokens. */
export const batchDecodeCost = (m: LlamaStyleConfig, hw: HardwareSpec, batch: number, contextPerSeq: number) =>
  passCost(m, hw, batch, batch * contextPerSeq, 'bf16', 'bf16', batch)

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
