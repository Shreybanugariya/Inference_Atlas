import { describe, expect, it } from 'vitest'
import { getModel } from '@/data/models'
import { getHardware } from '@/data/hardware'
import { decodeCost, prefillCost } from '@/engines/journey-tour'
import { requestCost, runLoop } from '.'

const m = getModel('llama-3.1-8b')
const hw = getHardware('h100-sxm')
const base = { inputTokens: 2_000, reasoningTokens: 0, answerTokens: 500, maxOutputTokens: 8_192, contextWindow: 131_072 }

describe('generation loop', () => {
  it('no reasoning: the first visible token comes out of the prefill pass', () => {
    const r = runLoop(m, hw, base)
    expect(r.stop).toBe('end-token')
    expect(r.firstVisibleMs).toBeCloseTo(prefillCost(m, hw, 2_000).timeMs, 9)
    expect(r.outputTokens).toBe(500)
    expect(r.finalLength).toBe(2_500)
  })

  it('total time = prefill + one decode pass per later token', () => {
    const r = runLoop(m, hw, base)
    let t = prefillCost(m, hw, 2_000).timeMs
    for (let k = 1; k < 500; k++) t += decodeCost(m, hw, 2_000, k).timeMs
    expect(r.totalMs).toBeCloseTo(t, 6)
  })

  it('reasoning delays the first visible token by exactly the reasoning decode passes', () => {
    const r = runLoop(m, hw, { ...base, reasoningTokens: 1_000 })
    expect(r.firstVisibleMs).toBeCloseTo(r.tokenTimesMs[1_000]!, 9)
    expect(r.firstVisibleMs!).toBeGreaterThan(runLoop(m, hw, base).firstVisibleMs! + 1_000 * decodeCost(m, hw, 2_000, 0).timeMs * 0.99)
    expect(r.outputTokens).toBe(1_500)
    expect(r.answer).toBe(500)
  })

  it('cap reached during reasoning: billed, but no visible answer', () => {
    const r = runLoop(m, hw, { ...base, reasoningTokens: 1_000, maxOutputTokens: 800 })
    expect(r.stop).toBe('max-tokens')
    expect(r.emptyAnswer).toBe(true)
    expect(r.outputTokens).toBe(800)
    expect(r.firstVisibleMs).toBeNull()
  })

  it('context window full before the cap', () => {
    const r = runLoop(m, hw, { ...base, inputTokens: 8_000, contextWindow: 8_192 })
    expect(r.stop).toBe('context-full')
    expect(r.outputTokens).toBe(192)
  })

  it('input longer than the window is rejected', () => {
    expect(runLoop(m, hw, { ...base, inputTokens: 9_000, contextWindow: 8_192 }).stop).toBe('input-too-long')
  })

  it('KV cache is 128 KiB per token for Llama 3.1 8B in BF16', () => {
    expect(runLoop(m, hw, base).kvBytesEnd).toBe(2_500 * 131_072)
  })

  it('cost: 1,000 in and 500 out at $3 / $15 per million = $0.0105', () => {
    expect(requestCost({ outputTokens: 500 }, 1_000, 3, 15)).toBeCloseTo(0.0105, 10)
  })
})
