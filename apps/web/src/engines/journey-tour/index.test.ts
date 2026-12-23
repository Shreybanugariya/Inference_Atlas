import { describe, expect, it } from 'vitest'
import { getHardware } from '@/data/hardware'
import { getModel } from '@/data/models'
import { ROWS, buildFrames, decodeCost, prefillCost, ridgeIntensity } from '.'

const l8 = getModel('llama-3.1-8b')
const h100 = getHardware('h100-sxm')

describe('journey costs on H100 SXM (dense BF16 989.5 TFLOPS, 3.35 TB/s)', () => {
  it('a decode step for Llama 3.1 8B is memory-bound at about 4.48 ms', () => {
    // multiplied weights = 8,030,261,248 - 128,256 x 4,096 (embedding, only gathered) = 7,504,924,672 (LM head included)
    // bytes = 2 x 7,504,924,672 + 128 KiB x 100 = 15,022,956,544; / 3.35e12 = 4.4845 ms
    // flops = 2 x 7,504,924,672 + attention 4 x 32 x 128 x 32 x 101 pairs = 15,009,849,344 + 52,953,088
    const d = decodeCost(l8, h100, 100, 0)
    expect(d.bound).toBe('memory')
    expect(d.bytes).toBe(15_022_956_544)
    expect(d.timeMs).toBeCloseTo(4.4845, 3)
    expect(d.flops).toBe(15_062_802_432)
  })
  it('prefill of 1,000 tokens is compute-bound at about 14.4 ms', () => {
    // body 2 x 6,979,588,096 x 1000 = 1.39592e13; LM head once 1.0507e9; attention 524,288 x 500,500 = 2.6240e11
    // total 1.42226e13 / 9.895e14 = 14.374 ms > 4.48 ms memory
    const p = prefillCost(l8, h100, 1000)
    expect(p.bound).toBe('compute')
    expect(p.timeMs).toBeCloseTo(14.374, 2)
  })
  it('at 100k tokens attention compute exceeds all the matmuls: prefill about 4.06 s', () => {
    // matmul 1.3959e15 + 1.05e9; attention 524,288 x 100,000 x 100,001 / 2 = 2.6215e15; / 9.895e14 = 4.06 s
    const p = prefillCost(l8, h100, 100_000)
    expect(p.attnFlops).toBeGreaterThan(p.matmulFlops)
    expect(p.timeMs / 1000).toBeCloseTo(4.06, 2)
  })
  it('a cached prefix is not recomputed, but new tokens still attend to it', () => {
    const full = prefillCost(l8, h100, 6000)
    const cached = prefillCost(l8, h100, 6000, 4000)
    expect(cached.tokens).toBe(2000)
    expect(cached.attnFlops).toBe(524_288 * (2000 * 4000 + (2000 * 2001) / 2))
    expect(cached.timeMs).toBeLessThan(full.timeMs / 2.5)
  })
  it('the ridge point is about 295 FLOPs per byte', () => {
    expect(ridgeIntensity(h100)).toBeCloseTo(295.4, 0)
  })
  it('decode gets slower as the context grows (more KV to read)', () => {
    expect(decodeCost(l8, h100, 100_000, 0).timeMs).toBeGreaterThan(decodeCost(l8, h100, 100, 0).timeMs)
  })
})

describe('frames', () => {
  it('one prefill pass plus one pass per further output token', () => {
    const f = buildFrames(l8, h100, 6, ['A', 'B', 'C'])
    expect(f).toHaveLength(ROWS.length * 3)
    expect(f.filter((x) => x.phase === 'prefill')).toHaveLength(ROWS.length)
    expect(f.at(-1)?.generated).toBe(3)
  })
})
