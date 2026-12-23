import type { LlamaStyleConfig } from '@/data/types'

export type Dtype = 'fp32' | 'bf16' | 'fp8' | 'int4'

export const BYTES_PER_PARAM: Record<Dtype, number> = {
  fp32: 4,
  bf16: 2,
  fp8: 1,
  int4: 0.5,
}

export const DTYPE_LABEL: Record<Dtype, string> = {
  fp32: 'FP32',
  bf16: 'BF16 / FP16',
  fp8: 'FP8 / INT8',
  int4: 'INT4',
}

export interface ParamPart {
  key: string
  label: string
  /** Weight matrix shape(s) as [rows, cols]; a vector is [n]. */
  shapes: { name: string; shape: number[] }[]
  count: number
  /** How many times this part repeats in the model (e.g. per layer x numLayers). */
  repeats: number
}

/** Parameter breakdown for a Llama-style decoder (no biases). */
export function paramBreakdown(c: LlamaStyleConfig): ParamPart[] {
  const d = c.hiddenSize
  const qDim = c.numHeads * c.headDim
  const kvDim = c.numKvHeads * c.headDim
  const parts: ParamPart[] = [
    {
      key: 'embed',
      label: 'Embedding matrix',
      shapes: [{ name: 'embed_tokens', shape: [c.vocabSize, d] }],
      count: c.vocabSize * d,
      repeats: 1,
    },
    {
      key: 'attn',
      label: 'Attention projections (per layer)',
      shapes: [
        // [out, in], as PyTorch stores nn.Linear weights and as they appear in the checkpoint
        { name: 'q_proj', shape: [qDim, d] },
        { name: 'k_proj', shape: [kvDim, d] },
        { name: 'v_proj', shape: [kvDim, d] },
        { name: 'o_proj', shape: [d, qDim] },
      ],
      count: d * qDim + 2 * d * kvDim + qDim * d,
      repeats: c.numLayers,
    },
    {
      key: 'mlp',
      label: 'SwiGLU MLP (per layer)',
      shapes: [
        { name: 'gate_proj', shape: [c.intermediateSize, d] },
        { name: 'up_proj', shape: [c.intermediateSize, d] },
        { name: 'down_proj', shape: [d, c.intermediateSize] },
      ],
      count: 3 * d * c.intermediateSize,
      repeats: c.numLayers,
    },
    {
      key: 'norms',
      label: 'RMSNorm scales (per layer)',
      shapes: [
        { name: 'input_layernorm', shape: [d] },
        { name: 'post_attention_layernorm', shape: [d] },
      ],
      count: 2 * d,
      repeats: c.numLayers,
    },
    {
      key: 'final_norm',
      label: 'Final RMSNorm',
      shapes: [{ name: 'norm', shape: [d] }],
      count: d,
      repeats: 1,
    },
  ]
  if (!c.tiedEmbeddings) {
    parts.push({
      key: 'lm_head',
      label: 'LM head (unembedding)',
      shapes: [{ name: 'lm_head', shape: [c.vocabSize, d] }],
      count: d * c.vocabSize,
      repeats: 1,
    })
  }
  return parts
}

export function totalParams(c: LlamaStyleConfig): number {
  return paramBreakdown(c).reduce((sum, p) => sum + p.count * p.repeats, 0)
}

export function weightBytes(c: LlamaStyleConfig, dtype: Dtype): number {
  return totalParams(c) * BYTES_PER_PARAM[dtype]
}

/** K and V, for every layer, for one token: 2 x layers x kv_heads x head_dim x bytes. */
export function kvBytesPerToken(c: LlamaStyleConfig, kvDtype: Dtype): number {
  return 2 * c.numLayers * c.numKvHeads * c.headDim * BYTES_PER_PARAM[kvDtype]
}

export interface MemoryPlanInput {
  model: LlamaStyleConfig
  weightDtype: Dtype
  kvDtype: Dtype
  contextTokens: number // tokens per sequence (prompt + output)
  batch: number // concurrent sequences
  gpuMemoryGB: number // total across GPUs
  overheadGB: number // CUDA context, framework, activations workspace (illustrative)
}

export interface MemoryPlan {
  weightsGB: number
  kvGB: number
  overheadGB: number
  usedGB: number
  freeGB: number // negative = does not fit
  fits: boolean
  kvBytesPerToken: number
  /** How many sequences of contextTokens fit in what is left after weights + overhead. */
  maxConcurrentSequences: number
  /** How many total KV tokens fit after weights + overhead. */
  maxKvTokens: number
}

export const GB = 1e9
export const GiB = 1024 ** 3

export function planMemory(i: MemoryPlanInput): MemoryPlan {
  const weightsGB = weightBytes(i.model, i.weightDtype) / GB
  const perToken = kvBytesPerToken(i.model, i.kvDtype)
  const kvGB = (perToken * i.contextTokens * i.batch) / GB
  const usedGB = weightsGB + kvGB + i.overheadGB
  const leftForKv = Math.max(0, i.gpuMemoryGB - weightsGB - i.overheadGB) * GB
  return {
    weightsGB,
    kvGB,
    overheadGB: i.overheadGB,
    usedGB,
    freeGB: i.gpuMemoryGB - usedGB,
    fits: usedGB <= i.gpuMemoryGB,
    kvBytesPerToken: perToken,
    maxKvTokens: Math.floor(leftForKv / perToken),
    maxConcurrentSequences: Math.floor(leftForKv / (perToken * i.contextTokens)),
  }
}

/** Steps for the "count the parameters" walkthrough. */
export interface ParamStep {
  caption: string
  partKey: string | null
  runningTotal: number
}

export function paramSteps(c: LlamaStyleConfig): ParamStep[] {
  const parts = paramBreakdown(c)
  const steps: ParamStep[] = []
  let running = 0
  for (const p of parts) {
    running += p.count * p.repeats
    const per = p.repeats > 1 ? ` x ${p.repeats} layers` : ''
    steps.push({
      partKey: p.key,
      runningTotal: running,
      caption: `${p.label}: ${formatCount(p.count)}${per} = ${formatCount(p.count * p.repeats)} parameters.`,
    })
  }
  steps.push({
    partKey: null,
    runningTotal: running,
    caption: `Total: ${formatCount(running)} parameters. That number times bytes per parameter is the weight memory.`,
  })
  return steps
}

export function formatCount(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`
  return String(n)
}

export function formatBytes(bytes: number): string {
  if (bytes >= GB) return `${(bytes / GB).toFixed(2)} GB`
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`
  if (bytes >= 1e3) return `${(bytes / 1024).toFixed(0)} KiB`
  return `${bytes} B`
}
