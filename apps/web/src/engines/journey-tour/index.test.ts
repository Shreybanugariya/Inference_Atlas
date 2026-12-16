import { describe, expect, it } from 'vitest'
import { getHardware } from '@/data/hardware'
import { getModel } from '@/data/models'
import { ROWS, buildFrames, decodeCost, prefillCost, ridgeIntensity } from '.'

const l8 = getModel('llama-3.1-8b')
const h100 = getHardware('h100-sxm')

describe('journey costs on H100 SXM (dense BF16 989.5 TFLOPS, 3.35 TB/s)', () => {
  it('a decode step for Llama 3.1 8B is memory-bound at about 4.8 ms', () => {
    // bytes = 16.0605 GB weights + 128 KiB x 100 tokens = 16.0736 GB; / 3.35e12 = 4.798 ms
    // flops = 2 x 8.03e9 = 16.06 GFLOP; / 989.5e12 = 0.0162 ms
    const d = decodeCost(l8, h100, 100, 0)
    expect(d.bound).toBe('memory')
    expect(d.timeMs).toBeCloseTo(4.798, 2)
    expect(d.computeMs).toBeCloseTo(0.01623, 4)
  })
  it('prefill of 1,000 tokens is compute-bound at about 16.2 ms', () => {
    // flops = 2 x 8.03e9 x 1000 = 1.606e13; / 9.895e14 = 16.23 ms > 4.79 ms memory
    const p = prefillCost(l8, h100, 1000)
    expect(p.bound).toBe('compute')
    expect(p.timeMs).toBeCloseTo(16.23, 1)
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
