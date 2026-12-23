import { getModel } from '@/data/models'
import { getHardware, usableMemoryBytes } from '@/data/hardware'
import { kvBytesPerToken, planMemory, totalParams, weightBytes } from '.'

/**
 * Every number the memory-math lesson states in prose or in Predict blocks, computed
 * from the engine so it cannot drift from the visualizations. Tested in index.test.ts.
 */
const l8 = getModel('llama-3.1-8b')
const l70 = getModel('llama-3.1-70b')
const h100 = getHardware('h100-sxm')
/** vLLM's default gpu_memory_utilization. */
export const VLLM_UTIL = 0.9
/** Assumed runtime overhead inside that budget (CUDA graphs, activation workspace), stated as an assumption in the lesson. */
export const OVERHEAD_GB = 2
const h100BudgetGB = (usableMemoryBytes(h100) * VLLM_UTIL) / 1e9
const kv70 = kvBytesPerToken(l70, 'bf16')
const round = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d

export const MM = {
  l8Params: totalParams(l8),
  l8WeightsBf16GB: round(weightBytes(l8, 'bf16') / 1e9),
  l8WeightsInt4GB: round(weightBytes(l8, 'int4') / 1e9),
  l8KvPerTokenBytes: kvBytesPerToken(l8, 'bf16'),
  /** One request with 8,192 tokens of context, BF16 KV. */
  l8Kv8kGB: round((kvBytesPerToken(l8, 'bf16') * 8192) / 1e9),
  /** Weight memory saved by going BF16 -> INT4. */
  l8Int4SavingGB: round((weightBytes(l8, 'bf16') - weightBytes(l8, 'int4')) / 1e9),
  /**
   * KV cache shrink factor when the weights go BF16 -> INT4 and the KV cache stays BF16,
   * for one 128k-token request. Computed from two full memory plans, so a bug that tied
   * KV size to weight precision would show up here.
   */
  kvShrinkFromWeightQuant: (() => {
    const base = { model: l8, kvDtype: 'bf16' as const, contextTokens: 131072, batch: 1, gpuMemoryGB: 80, overheadGB: 0 }
    return planMemory({ ...base, weightDtype: 'bf16' }).kvGB / planMemory({ ...base, weightDtype: 'int4' }).kvGB
  })(),
  /** The 70B-on-one-GPU interview answer. */
  h100ReportedGB: round(usableMemoryBytes(h100) / 1e9),
  h100BudgetGB: round(h100BudgetGB, 1),
  l70Bf16GB: round(weightBytes(l70, 'bf16') / 1e9, 1),
  l70Fp8GB: round(weightBytes(l70, 'fp8') / 1e9, 1),
  l70KvPerTokenKiB: kv70 / 1024,
  l70Fp8KvLeftGB: round(h100BudgetGB - weightBytes(l70, 'fp8') / 1e9 - OVERHEAD_GB, 1),
  l70Fp8KvTokens: Math.round(((h100BudgetGB - weightBytes(l70, 'fp8') / 1e9 - OVERHEAD_GB) * 1e9) / kv70 / 100) * 100,
  l70Tp2KvTokens: Math.round(((2 * h100BudgetGB - weightBytes(l70, 'bf16') / 1e9 - 2 * OVERHEAD_GB) * 1e9) / kv70 / 100) * 100,
  /** nvidia-smi MiB vs GB: a number in MiB is this much smaller than the same bytes in MB. */
  mibVsMbPct: round((1 - 1e6 / 2 ** 20) * 100, 1),
} as const
