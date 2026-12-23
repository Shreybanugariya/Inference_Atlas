import { getHardware } from '@/data/hardware'
import { getModel } from '@/data/models'
import { batchDecodeCost, decodeCost, prefillCost, ridgeIntensity } from '@/engines/journey-tour'
import { kvBytesPerToken, weightBytes } from '@/engines/memory-math'

/** Numbers quoted in the primer, all from tested engines (memory-math, journey-tour). */
const l8 = getModel('llama-3.1-8b')
const h100 = getHardware('h100-sxm')
const round = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d

export const PR = {
  bf16GB: round(weightBytes(l8, 'bf16') / 1e9),
  int4GB: round(weightBytes(l8, 'int4') / 1e9),
  kvPerTokenKiB: kvBytesPerToken(l8, 'bf16') / 1024,
  /** KV cache for 32 users with 8k-token conversations, BF16. */
  kv32x8kGB: round((kvBytesPerToken(l8, 'bf16') * 8192 * 32) / 1e9, 1),
  /** Ideal decode on H100 SXM with 1,000 tokens of context, batch 1. */
  decodeMs: round(decodeCost(l8, h100, 1000, 0).timeMs, 1),
  decodeTokPerSec: Math.round(1000 / decodeCost(l8, h100, 1000, 0).timeMs),
  /** Ideal prefill of a 2,000-token prompt on H100 SXM. */
  prefill2kMs: round(prefillCost(l8, h100, 2000).timeMs, 0),
  gpuName: h100.name,
  /** FLOPs per byte the H100 needs to keep its math units busy. */
  ridge: Math.round(ridgeIntensity(h100)),
  /** FLOPs per byte of a batch-1 decode step: far below the ridge, so memory-bound. */
  decodeIntensity: round(decodeCost(l8, h100, 1000, 0).intensity, 2),
  /** 32 users decoding together, 1,000 tokens of context each: one pass serves all 32. */
  batch32TokPerSec: Math.round((32 * 1000) / batchDecodeCost(l8, h100, 32, 1000).timeMs),
} as const
