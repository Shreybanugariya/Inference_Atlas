import type { HardwareSpec, LlamaStyleConfig } from '@/data/types'
import { decodeCost, prefillCost } from '@/engines/journey-tour'
import { kvBytesPerToken } from '@/engines/memory-math'

/**
 * One request through a production serving stack, at ideal efficiency and batch size 1.
 * Simplifications (labelled in the lesson): no batching interference, attention over the
 * cached prefix is not recomputed (new tokens still attend to it), KV transfer uses NVLink inside one server,
 * tokenizing and network time are left out, the first token comes from the prefill pass.
 */
export interface RequestInput {
  model: LlamaStyleConfig
  hw: HardwareSpec
  promptTokens: number // system prompt + earlier turns + new question
  cachedTokens: number // prefix already in the KV cache on the chosen replica
  outputTokens: number
  queueMs: number
  prefixCaching: boolean // router found the cache AND the engine reuses it
  disaggregated: boolean
  speculative: { enabled: boolean; draftTokens: number; acceptRate: number; draftCostFraction: number }
  slo: { ttftMs: number; tpotMs: number }
}

export interface RequestTimeline {
  prefillTokens: number
  queueMs: number
  prefillMs: number
  transferMs: number
  ttftMs: number
  targetStepMs: number // one big-model decode pass, mid-answer
  tokensPerStep: number
  tpotMs: number
  decodeMs: number // all output tokens after the first
  endToEndMs: number
  kvTransferBytes: number
  meetsTtft: boolean
  meetsTpot: boolean
  good: boolean // counts toward goodput
}

/** Leviathan et al. 2023, eq. 1: expected tokens per verification step. */
export function expectedTokensPerStep(acceptRate: number, draftTokens: number): number {
  if (acceptRate >= 1) return draftTokens + 1
  return (1 - acceptRate ** (draftTokens + 1)) / (1 - acceptRate)
}

export function simulateRequest(i: RequestInput): RequestTimeline {
  const cached = i.prefixCaching ? Math.min(i.cachedTokens, i.promptTokens) : 0
  const prefillTokens = Math.max(1, i.promptTokens - cached)
  // Cached tokens are not recomputed, but the new tokens still attend to them (and read their K and V).
  const prefillMs = prefillCost(i.model, i.hw, prefillTokens + Math.min(cached, i.promptTokens - 1), Math.min(cached, i.promptTokens - 1)).timeMs
  const kvTransferBytes = i.disaggregated ? kvBytesPerToken(i.model, 'bf16') * i.promptTokens : 0
  const transferMs = i.disaggregated ? (kvTransferBytes / ((i.hw.nvlinkGBsPerDirection ?? 0) * 1e9)) * 1000 : 0
  const ttftMs = i.queueMs + prefillMs

  // Decode cost at the middle of the answer (context grows by one token per step).
  const targetStepMs = decodeCost(i.model, i.hw, i.promptTokens, Math.floor(i.outputTokens / 2)).timeMs
  const s = i.speculative
  const tokensPerStep = s.enabled ? expectedTokensPerStep(s.acceptRate, s.draftTokens) : 1
  const stepMs = s.enabled ? targetStepMs * (1 + s.draftTokens * s.draftCostFraction) : targetStepMs
  const tpotMs = stepMs / tokensPerStep
  const decodeMs = Math.max(0, i.outputTokens - 1) * tpotMs
  const endToEndMs = ttftMs + transferMs + decodeMs
  const meetsTtft = ttftMs <= i.slo.ttftMs
  const meetsTpot = tpotMs <= i.slo.tpotMs
  return {
    prefillTokens,
    queueMs: i.queueMs,
    prefillMs,
    transferMs,
    ttftMs,
    targetStepMs,
    tokensPerStep,
    tpotMs,
    decodeMs,
    endToEndMs,
    kvTransferBytes,
    meetsTtft,
    meetsTpot,
    good: meetsTtft && meetsTpot,
  }
}

export type Stage = 'api' | 'router' | 'prefill' | 'transfer' | 'decode' | 'stream' | 'goodput'

export const STAGES: { id: Stage; title: string; what: string; concepts: { label: string; anchor: string }[] }[] = [
  {
    id: 'api',
    title: '0. API server',
    what: 'Applies the chat template to system rules + turns 1 to 12 + your new question, tokenizes it, and puts the request in a queue.',
    concepts: [
      { label: 'tokens', anchor: 'five-words-you-need-first' },
      { label: 'context window', anchor: 'context-window' },
    ],
  },
  {
    id: 'router',
    title: '1. KV-aware router',
    what: 'Picks the replica most likely to still hold this conversation\u2019s prefix in its KV cache. If it was evicted, the whole prompt is prefilled again.',
    concepts: [
      { label: 'KV-aware routing', anchor: 'kv-aware-routing' },
      { label: 'replicas', anchor: 'replicas' },
    ],
  },
  {
    id: 'prefill',
    title: '2. Prefill pool',
    what: 'Reads the uncached part of the prompt in one parallel pass, writes its K and V into paged KV cache memory, and produces the first token.',
    concepts: [
      { label: 'prefill', anchor: 'prefill-decode' },
      { label: 'prefix caching', anchor: 'prefix-caching' },
      { label: 'PagedAttention', anchor: 'paged-attention' },
      { label: 'chunked prefill', anchor: 'chunked-prefill' },
      { label: 'tensor / expert parallelism', anchor: 'tensor-parallelism' },
      { label: 'quantization', anchor: 'quantization' },
    ],
  },
  {
    id: 'transfer',
    title: 'KV cache transfer',
    what: 'With disaggregated serving, the prompt\u2019s KV cache is copied to a decode GPU over NVLink (same server) or RDMA (between servers).',
    concepts: [{ label: 'disaggregated serving', anchor: 'disaggregated-serving' }],
  },
  {
    id: 'decode',
    title: '3. Decode pool',
    what: 'Generates one token per pass for every request in the running batch, reading the KV cache each step. Requests join and leave the batch every step.',
    concepts: [
      { label: 'decode', anchor: 'prefill-decode' },
      { label: 'continuous batching', anchor: 'continuous-batching' },
      { label: 'KV cache', anchor: 'kv-cache' },
      { label: 'speculative decoding', anchor: 'speculative-decoding' },
    ],
  },
  {
    id: 'stream',
    title: '4. Detokenize and stream',
    what: 'Each token ID becomes text and is streamed to your browser (server-sent events), so you read while the rest is generated.',
    concepts: [{ label: 'TTFT and TPOT', anchor: 'ttft-tpot' }],
  },
  {
    id: 'goodput',
    title: 'Measured afterwards: goodput',
    what: 'Not a step in the path: monitoring checks whether this request met both latency targets. Requests per second that did are the goodput.',
    concepts: [{ label: 'goodput', anchor: 'goodput' }],
  },
]
