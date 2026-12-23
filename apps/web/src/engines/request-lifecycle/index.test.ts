import { describe, expect, it } from 'vitest'
import { getHardware } from '@/data/hardware'
import { getModel } from '@/data/models'
import { expectedTokensPerStep, simulateRequest, type RequestInput } from '.'

const base: RequestInput = {
  model: getModel('llama-3.1-8b'),
  hw: getHardware('h100-sxm'),
  promptTokens: 6000,
  cachedTokens: 4000,
  outputTokens: 300,
  queueMs: 0,
  prefixCaching: false,
  disaggregated: false,
  speculative: { enabled: false, draftTokens: 4, acceptRate: 0.7, draftCostFraction: 0.1 },
  slo: { ttftMs: 500, tpotMs: 50 },
}

describe('request lifecycle on Llama 3.1 8B, H100 SXM, ideal', () => {
  it('prefix caching cuts prefill from 6,000 to 2,000 new tokens: about 94 ms -> 33.5 ms', () => {
    // 2 x 7,504,924,672 x 6,000 / 989.5e12 = 91.01 ms; x 2,000 = 30.34 ms
    expect(simulateRequest(base).prefillMs).toBeCloseTo(94.18, 1)
    const c = simulateRequest({ ...base, prefixCaching: true })
    expect(c.prefillTokens).toBe(2000)
    expect(c.prefillMs).toBeCloseTo(33.51, 1)
  })
  it('disaggregation moves 6,000 tokens of KV cache: 786 MB / 450 GB/s = 1.75 ms', () => {
    const r = simulateRequest({ ...base, disaggregated: true })
    expect(r.kvTransferBytes).toBe(131_072 * 6000)
    expect(r.transferMs).toBeCloseTo(1.748, 2)
  })
  it('speculative decoding: k=4, accept 0.7 -> 2.77 tokens per step', () => {
    // (1 - 0.7^5) / 0.3 = 2.7731
    expect(expectedTokensPerStep(0.7, 4)).toBeCloseTo(2.7731, 3)
    const off = simulateRequest(base)
    const on = simulateRequest({ ...base, speculative: { ...base.speculative, enabled: true } })
    // step = target x (1 + 4 x 0.1) = 1.4 x target; TPOT = 1.4 / 2.7731 = 0.505 x target
    expect(on.tpotMs / off.tpotMs).toBeCloseTo(1.4 / 2.7731, 3)
  })
  it('goodput: a 300 ms queue breaks a 200 ms TTFT target', () => {
    const r = simulateRequest({ ...base, prefixCaching: true, queueMs: 300, slo: { ttftMs: 200, tpotMs: 50 } })
    expect(r.meetsTtft).toBe(false)
    expect(r.good).toBe(false)
  })
})

describe('lesson numbers', () => {
  it('match the values the lesson was written with', async () => {
    const { RL } = await import('./lessonNumbers')
    expect(RL.prefillNoCacheMs).toBe(94)
    expect(RL.prefillCacheMs).toBe(34)
    expect(RL.transferMs).toBe(1.75)
    expect(RL.transferMB).toBe(786)
    expect(RL.tokensPerStep).toBe(2.77)
    // decode at context 6,000 + 150: (16.0605e9 + 131,072 x 6,150) / 3.35e12 = 5.035 ms
    expect(RL.tpotMs).toBe(4.72)
    expect(RL.tpotSpecMs).toBe(2.38)
  })
})
