import { getModel } from '@/data/models'
import { kvBytesPerToken, planMemory, totalParams, weightBytes } from '.'

/**
 * Every number the memory-math lesson states in prose or in Predict blocks, computed
 * from the engine so it cannot drift from the visualizations. Tested in index.test.ts.
 */
const l8 = getModel('llama-3.1-8b')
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
} as const
