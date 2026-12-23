import { describe, expect, it } from 'vitest'
import { getHardware } from '@/data/hardware'
import { getModel } from '@/data/models'
import { demoMatrices, ringAllReduceMs, swigluTensorParallel, tpLayout, tpPassCost, tpSteps } from '.'

const l70 = getModel('llama-3.1-70b')
const h100 = getHardware('h100-sxm')

describe('tensor parallelism is exact', () => {
  for (const tp of [1, 2, 4, 8]) {
    it(`splitting the SwiGLU MLP over ${tp} GPUs gives the single-GPU result`, () => {
      const { x, Wg, Wu, Wd } = demoMatrices()
      const r = swigluTensorParallel(x, Wg, Wu, Wd, tp)
      r.full[0]!.forEach((v, j) => expect(r.reduced[0]![j]).toBeCloseTo(v, 12))
      expect(r.partials).toHaveLength(tp)
    })
  }
})

describe('Llama 3.1 70B layout', () => {
  it('TP=4: 16 query heads and 2 KV heads per GPU, 7,168-wide MLP slice', () => {
    const L = tpLayout(l70, 4)
    expect(L.qHeadsPerGpu).toBe(16)
    expect(L.kvHeadsPerGpu).toBe(2)
    expect(L.ffPerGpu).toBe(7168)
    expect(L.kvReplicated).toBe(false)
    // 70.55B / 4 x 2 bytes = 35.28 GB of weights per GPU
    expect(L.weightsGBPerGpu).toBeCloseTo(35.28, 1)
  })
  it('TP=16 would need to copy KV heads (only 8 exist)', () => {
    expect(tpLayout(l70, 16).kvReplicated).toBe(true)
  })
})

describe('communication cost on H100 SXM (450 GB/s per direction)', () => {
  it('ring all-reduce of 32.768 MB over 4 GPUs: 1.5 x 32.768 MB / 450 GB/s = 0.1092 ms', () => {
    expect(ringAllReduceMs(32_768_000, 4, 450)).toBeCloseTo(0.10923, 4)
  })
  it('70B prefill of 2,000 tokens on TP=4: 160 all-reduces = 17.5 ms vs 70.5 ms of compute', () => {
    // bytes per all-reduce = 2,000 x 8,192 x 2 = 32,768,000
    // compute = 2 x (70.55B - 1.05B embedding) x 2,000 / (989.5 TFLOPS x 4) = 70.24 ms
    const c = tpPassCost(l70, h100, 4, 2000)
    expect(c.allReduces).toBe(160)
    expect(c.bytesPerAllReduce).toBe(32_768_000)
    expect(c.commMs).toBeCloseTo(17.48, 1)
    expect(c.computeMs).toBeCloseTo(70.50, 1)
  })
  it('70B decode on TP=4 is memory-bound: 34.75 GB of multiplied weights per GPU / 3.35 TB/s = 10.4 ms', () => {
    const c = tpPassCost(l70, h100, 4, 1, 0)
    expect(c.memoryMs).toBeCloseTo(10.37, 1)
    expect(c.commMs).toBeLessThan(0.01) // bandwidth part only; fixed latency not modelled
  })
  it('stepper has 9 stages ending with the all-reduce count', () => {
    const s = tpSteps(l70, 4, 1)
    expect(s).toHaveLength(9)
    expect(s.at(-1)?.caption).toContain('160')
  })
})

describe('lesson numbers', () => {
  it('match the values the lesson was written with', async () => {
    const { PAR } = await import('./lessonNumbers')
    expect(PAR.weights70GB).toBe(141.1)
    expect(PAR.perGpuTp2GB).toBe(70.6)
    expect(PAR.perGpuTp4GB).toBe(35.3)
    expect(PAR.allReduces).toBe(160)
    expect(PAR.prefillCommMs).toBe(17.5)
    expect(PAR.prefillComputeMs).toBe(70.5)
    expect(PAR.prefillCommPct).toBe(20)
    expect(PAR.decodeMemMs).toBe(10.4)
  })
})
