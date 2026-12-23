import type { HardwareSpec, LlamaStyleConfig } from '@/data/types'
import { passCost } from '@/engines/journey-tour'
import { totalParams } from '@/engines/memory-math'
import { matMul, sigmoid } from '@/engines/nn-basics'

/**
 * Tensor parallelism (Megatron style) for a Llama-style block:
 * - attention: heads split across GPUs (q/k/v_proj split along outputs), o_proj split along inputs, then all-reduce
 * - MLP: gate_proj and up_proj split along outputs, SiLU locally, down_proj split along inputs, then all-reduce
 * (Megatron calls these column-parallel and row-parallel, naming them for Y = XA with A stored [in, out].)
 * Two all-reduces per layer in the forward pass. Assumptions (labelled in the lesson):
 * ring all-reduce, BF16 activations, no overlap of communication with compute, no fixed
 * per-call latency (which dominates for very small messages).
 */

// ---- Exactness demo on small numbers -----------------------------------------------

export type Matrix = number[][]

const cols = (W: Matrix, from: number, to: number): Matrix => W.map((r) => r.slice(from, to))
const rows = (W: Matrix, from: number, to: number): Matrix => W.slice(from, to)
const silu = (z: number) => z * sigmoid(z)
const elementwise = (A: Matrix, B: Matrix, f: (a: number, b: number) => number): Matrix => A.map((r, i) => r.map((a, j) => f(a, B[i]![j]!)))
const add = (A: Matrix, B: Matrix) => elementwise(A, B, (a, b) => a + b)

/** SwiGLU MLP on one machine: (SiLU(x Wg) * (x Wu)) Wd */
export function swigluFull(x: Matrix, Wg: Matrix, Wu: Matrix, Wd: Matrix): Matrix {
  const h = elementwise(matMul(x, Wg), matMul(x, Wu), (g, u) => silu(g) * u)
  return matMul(h, Wd)
}

export interface TpDemo {
  partials: Matrix[] // z_i on each GPU before the all-reduce
  hiddenPerGpu: Matrix[] // SiLU(gate) * up on each GPU
  reduced: Matrix // sum of partials, identical on every GPU after all-reduce
  full: Matrix // single-GPU result
}

/** Same MLP split over `tp` GPUs: Wg, Wu by columns, Wd by rows, then sum. */
export function swigluTensorParallel(x: Matrix, Wg: Matrix, Wu: Matrix, Wd: Matrix, tp: number): TpDemo {
  const ff = Wg[0]!.length
  if (ff % tp !== 0) throw new Error('intermediate size must divide by tp')
  const s = ff / tp
  const hiddenPerGpu: Matrix[] = []
  const partials: Matrix[] = []
  for (let g = 0; g < tp; g++) {
    const h = elementwise(matMul(x, cols(Wg, g * s, (g + 1) * s)), matMul(x, cols(Wu, g * s, (g + 1) * s)), (a, b) => silu(a) * b)
    hiddenPerGpu.push(h)
    partials.push(matMul(h, rows(Wd, g * s, (g + 1) * s)))
  }
  return { partials, hiddenPerGpu, reduced: partials.reduce(add), full: swigluFull(x, Wg, Wu, Wd) }
}

/** Deterministic small example: d = 4, d_ff = 8, one token. */
export function demoMatrices() {
  const m = (r: number, c: number, seed: number): Matrix =>
    Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => Math.round(Math.sin(seed + i * 1.7 + j * 0.9) * 100) / 100))
  return { x: [[1, -0.5, 0.25, 2]], Wg: m(4, 8, 1), Wu: m(4, 8, 2), Wd: m(8, 4, 3) }
}

// ---- Costs on real models ------------------------------------------------------------

export interface TpLayout {
  tp: number
  qHeadsPerGpu: number
  kvHeadsPerGpu: number
  kvReplicated: boolean // tp > num KV heads: KV heads are copied, not split
  ffPerGpu: number
  paramsPerGpu: number
  weightsGBPerGpu: number // BF16
  kvBytesPerTokenPerGpu: number
}

export function tpLayout(m: LlamaStyleConfig, tp: number): TpLayout {
  const kvReplicated = tp > m.numKvHeads
  const kvHeadsPerGpu = kvReplicated ? 1 : m.numKvHeads / tp
  // Embedding and LM head are also split by vocabulary in practice; norms are replicated (tiny).
  const paramsPerGpu = totalParams(m) / tp
  return {
    tp,
    qHeadsPerGpu: m.numHeads / tp,
    kvHeadsPerGpu,
    kvReplicated,
    ffPerGpu: m.intermediateSize / tp,
    paramsPerGpu,
    weightsGBPerGpu: (paramsPerGpu * 2) / 1e9,
    kvBytesPerTokenPerGpu: 2 * m.numLayers * kvHeadsPerGpu * m.headDim * 2,
  }
}

/** Ring all-reduce: each GPU sends (and receives) 2 (tp - 1) / tp of the message. */
export function ringAllReduceMs(bytes: number, tp: number, perDirectionGBs: number): number {
  if (tp <= 1) return 0
  return ((2 * (tp - 1)) / tp) * bytes / (perDirectionGBs * 1e9) * 1000
}

export interface TpPassCost {
  allReduces: number
  bytesPerAllReduce: number
  commMs: number
  computeMs: number
  memoryMs: number
  /** max(compute, memory) + communication: no overlap assumed. */
  timeMs: number
  commShare: number
}

export function tpPassCost(m: LlamaStyleConfig, hw: HardwareSpec, tp: number, tokens: number, contextTokens = 0): TpPassCost {
  const allReduces = 2 * m.numLayers
  const bytesPerAllReduce = tokens * m.hiddenSize * 2 // BF16 activations [tokens, d]
  const commMs = tp > 1 ? allReduces * ringAllReduceMs(bytesPerAllReduce, tp, hw.nvlinkGBsPerDirection ?? 0) : 0
  // Each GPU does 1/tp of the math and reads 1/tp of the weights and KV cache.
  const one = passCost(m, hw, tokens, contextTokens)
  const computeMs = one.computeMs / tp
  const memoryMs = one.memoryMs / tp
  const timeMs = Math.max(computeMs, memoryMs) + commMs
  return { allReduces, bytesPerAllReduce, commMs, computeMs, memoryMs, timeMs, commShare: commMs / timeMs }
}

// ---- Stepper ---------------------------------------------------------------------------

export type TpStage = 'replicate' | 'attn' | 'attn-out' | 'ar1' | 'mlp-col' | 'act' | 'mlp-row' | 'ar2' | 'repeat'

export interface TpStep {
  stage: TpStage
  caption: string
}

export function tpSteps(m: LlamaStyleConfig, tp: number, tokens: number): TpStep[] {
  const L = tpLayout(m, tp)
  const d = m.hiddenSize.toLocaleString('en-US')
  const ff = L.ffPerGpu.toLocaleString('en-US')
  const T = tokens === 1 ? '1' : tokens.toLocaleString('en-US')
  return [
    { stage: 'replicate', caption: `The input x [${T}, ${d}] is copied to all ${tp} GPUs. Every GPU starts from the same numbers.` },
    {
      stage: 'attn',
      caption: `Attention is split by heads: each GPU computes ${L.qHeadsPerGpu} of the ${m.numHeads} query heads and ${L.kvHeadsPerGpu} of the ${m.numKvHeads} KV heads${L.kvReplicated ? ' (copied, because there are more GPUs than KV heads)' : ''}. Its share of the KV cache stays on that GPU. No communication yet.`,
    },
    { stage: 'attn-out', caption: `o_proj is split along its inputs (row-parallel in Megatron's terms): each GPU holds [${d}, ${(m.hiddenSize / tp).toLocaleString('en-US')}] in [out, in] order and reads only its own heads' results, so it produces a partial sum of the full [${T}, ${d}] output.` },
    { stage: 'ar1', caption: `All-reduce #1 over NVLink: add the ${tp} partial sums. Every GPU now holds the identical attention output and adds it to the residual stream.` },
    { stage: 'mlp-col', caption: `MLP, first half: gate_proj and up_proj are split along their outputs (column-parallel): each GPU holds [${ff}, ${d}] of each, in [out, in] order. Each GPU computes its own complete slice of the hidden layer, [${T}, ${ff}].` },
    { stage: 'act', caption: `SiLU(gate) x up runs locally on each slice. This is why the first matrices are split along their outputs: each GPU has complete values for its slice, so the activation needs no communication.` },
    { stage: 'mlp-row', caption: `down_proj is split along its inputs (row-parallel): each GPU holds [${d}, ${ff}] and reads only its own slice, producing a partial sum z_i of shape [${T}, ${d}].` },
    { stage: 'ar2', caption: `All-reduce #2: z = z_0 + ... + z_${tp - 1}. Every GPU holds the identical result and moves to the next layer.` },
    { stage: 'repeat', caption: `That is 2 all-reduces per layer, ${2 * m.numLayers} per forward pass for ${m.numLayers} layers. Every pass, for every token batch.` },
  ]
}
