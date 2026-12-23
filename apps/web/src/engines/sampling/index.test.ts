import { describe, expect, it } from 'vitest'
import { SKY_EXAMPLE, cumulative, drawIndex, entropyBits, minPMask, mulberry32, runPipeline, softmax, topKMask, topPMask } from '.'

const close = (a: number[], b: number[], d = 9) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i]!, d))

describe('softmax', () => {
  it('hand-checked: logits [0, ln 3] give [0.25, 0.75]', () => {
    close(softmax([0, Math.log(3)]), [0.25, 0.75])
  })
  it('does not overflow on huge logits', () => {
    close(softmax([1000, 1000]), [0.5, 0.5])
  })
  it('-Infinity gets probability 0', () => {
    close(softmax([0, -Infinity, 0]), [0.5, 0, 0.5])
  })
})

describe('temperature', () => {
  it('T = 2 on [0, 2 ln 3] equals T = 1 on [0, ln 3]', () => {
    const r = runPipeline([0, 2 * Math.log(3)], { temperature: 2, topK: 0, topP: 1, minP: 0 })
    close(r.finalProbs, [0.25, 0.75])
  })
  it('T = 0 is greedy: all probability on the top logit', () => {
    const r = runPipeline([1, 3, 2], { temperature: 0, topK: 0, topP: 1, minP: 0 })
    expect(r.finalProbs).toEqual([0, 1, 0])
    expect(r.greedy).toBe(true)
  })
  it('higher T spreads probability out (more entropy)', () => {
    const l = [...SKY_EXAMPLE.logits]
    const cold = runPipeline(l, { temperature: 0.5, topK: 0, topP: 1, minP: 0 }).finalProbs
    const hot = runPipeline(l, { temperature: 1.5, topK: 0, topP: 1, minP: 0 }).finalProbs
    expect(entropyBits(hot)).toBeGreaterThan(entropyBits(cold))
  })
})

describe('filters', () => {
  it('top-k keeps the k highest', () => {
    expect(topKMask([1, 5, 3, 4], 2)).toEqual([false, true, false, true])
  })
  it('top-p keeps the token that crosses p', () => {
    expect(topPMask([0.5, 0.3, 0.2], 0.7)).toEqual([true, true, false])
    expect(topPMask([0.5, 0.3, 0.2], 0.5)).toEqual([true, false, false])
    expect(topPMask([0.5, 0.3, 0.2], 0.05)).toEqual([true, false, false])
  })
  it('min-p is relative to the top token', () => {
    expect(minPMask([0.5, 0.3, 0.2], 0.5)).toEqual([true, true, false])
  })
  it('top-k then renormalize: [ln 1, ln 3, ln 6] with k = 2 gives 3/9 and 6/9', () => {
    const r = runPipeline([0, Math.log(3), Math.log(6)], { temperature: 1, topK: 2, topP: 1, minP: 0 })
    close(r.finalProbs, [0, 1 / 3, 2 / 3])
    expect(r.cutBy).toEqual(['top-k', null, null])
  })
  it('top-p runs on the probabilities left after top-k', () => {
    // after k = 2: [1/3, 2/3]. p = 0.6: 2/3 alone crosses it.
    const r = runPipeline([0, Math.log(3), Math.log(6)], { temperature: 1, topK: 2, topP: 0.6, minP: 0 })
    close(r.finalProbs, [0, 0, 1])
    expect(r.cutBy).toEqual(['top-k', 'top-p', null])
  })
  it('final distribution always sums to 1', () => {
    for (const s of [
      { temperature: 0.7, topK: 5, topP: 0.9, minP: 0.05 },
      { temperature: 1.3, topK: 0, topP: 0.5, minP: 0 },
    ]) {
      const sum = runPipeline([...SKY_EXAMPLE.logits], s).finalProbs.reduce((a, b) => a + b, 0)
      expect(sum).toBeCloseTo(1, 12)
    }
  })
})

describe('the weighted random draw', () => {
  const p = [0.5, 0.3, 0.2]
  it('cumulative line edges', () => {
    close(cumulative(p), [0.5, 0.8, 1.0])
  })
  it('r picks the segment it lands in', () => {
    expect(drawIndex(p, 0)).toBe(0)
    expect(drawIndex(p, 0.49)).toBe(0)
    expect(drawIndex(p, 0.5)).toBe(1)
    expect(drawIndex(p, 0.79)).toBe(1)
    expect(drawIndex(p, 0.8)).toBe(2)
    expect(drawIndex(p, 0.9999)).toBe(2)
  })
  it('never picks a filtered token', () => {
    expect(drawIndex([0.6, 0, 0.4], 0.6)).toBe(2)
  })
  it('same seed, same sequence', () => {
    const a = mulberry32(42)
    const b = mulberry32(42)
    for (let i = 0; i < 5; i++) expect(a()).toBe(b())
  })
  it('over many draws, frequencies match probabilities', () => {
    const rng = mulberry32(7)
    const counts = [0, 0, 0]
    const N = 20000
    for (let i = 0; i < N; i++) counts[drawIndex(p, rng())]! += 1
    counts.forEach((c, i) => expect(c / N).toBeCloseTo(p[i]!, 1))
  })
})
