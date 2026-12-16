import { describe, expect, it } from 'vitest'
import { getHardware } from '@/data/hardware'
import { getModel } from '@/data/models'
import { ROWS, buildFrames, decodeCost, prefillCost, ridgeIntensity } from '.'

const l8 = getModel('llama-3.1-8b')
const h100 = getHardware('h100-sxm')

describe('journey costs on H100 SXM (dense BF16 989.5 TFLOPS, 3.35 TB/s)', () => {
  it('a decode step for Llama 3.1 8B is memory-bound at about 4.8 ms', () => {
    // bytes = 16.0605 GB weights + 128 KiB x 100 tokens = 16.0736 GB; / 3.35e12 = 4.798 ms
    // matmul params = 8,030,261,248 - 128,256 x 4,096 (embedding) = 7,504,924,672
    // flops = 2 x 7,504,924,672 = 15.01 GFLOP; / 989.5e12 = 0.01517 ms
    const d = decodeCost(l8, h100, 100, 0)
    expect(d.bound).toBe('memory')
    expect(d.timeMs).toBeCloseTo(4.798, 2)
    expect(d.flops).toBe(15_009_849_344)
    expect(d.computeMs).toBeCloseTo(0.01517, 4)
  })
  it('prefill of 1,000 tokens is compute-bound at about 15.2 ms', () => {
    // flops = 2 x 7,504,924,672 x 1000 = 1.501e13; / 9.895e14 = 15.17 ms > 4.79 ms memory
    const p = prefillCost(l8, h100, 1000)
    expect(p.bound).toBe('compute')
    expect(p.timeMs).toBeCloseTo(15.17, 1)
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
