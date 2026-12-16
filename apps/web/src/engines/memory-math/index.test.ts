import { describe, expect, it } from 'vitest'
import { getModel } from '@/data/models'
import { kvBytesPerToken, paramSteps, planMemory, totalParams, weightBytes } from '.'

const l8 = getModel('llama-3.1-8b')
const l70 = getModel('llama-3.1-70b')
const m7 = getModel('mistral-7b-v0.1')

describe('parameter counts match published sizes', () => {
  it('Llama 3.1 8B', () => {
    // embed 128256*4096 = 525,336,576 (x2 with untied lm_head = 1,050,673,152)
    // per layer: attn 4096*4096*2 + 4096*1024*2 = 41,943,040; mlp 3*4096*14336 = 176,160,768;
    // norms 8,192 -> 218,112,000 x 32 = 6,979,584,000; + final norm 4,096
    expect(totalParams(l8)).toBe(8_030_261_248)
  })
  it('Llama 3.1 70B is about 70.55B', () => {
    expect(totalParams(l70) / 1e9).toBeCloseTo(70.55, 2)
  })
  it('Mistral 7B is about 7.24B', () => {
    expect(totalParams(m7) / 1e9).toBeCloseTo(7.24, 2)
  })
})

describe('memory', () => {
  it('BF16 weights for 8B are about 16.06 GB', () => {
    expect(weightBytes(l8, 'bf16') / 1e9).toBeCloseTo(16.06, 2)
  })
  it('KV cache per token: 2 x 32 x 8 x 128 x 2 bytes = 131,072 B (128 KiB) for 8B', () => {
    expect(kvBytesPerToken(l8, 'bf16')).toBe(131_072)
  })
  it('KV cache per token for 70B: 2 x 80 x 8 x 128 x 2 = 327,680 B (320 KiB)', () => {
    expect(kvBytesPerToken(l70, 'bf16')).toBe(327_680)
  })
  it('one 128k-token sequence on 8B needs 16 GiB of KV cache', () => {
    const plan = planMemory({
      model: l8,
      weightDtype: 'bf16',
      kvDtype: 'bf16',
      contextTokens: 131_072,
      batch: 1,
      gpuMemoryGB: 80,
      overheadGB: 0,
    })
    expect(plan.kvGB * 1e9).toBe(16 * 1024 ** 3)
  })
  it('quantizing weights does not shrink the KV cache', () => {
    const base = { model: l8, kvDtype: 'bf16' as const, contextTokens: 8192, batch: 8, gpuMemoryGB: 24, overheadGB: 1 }
    const a = planMemory({ ...base, weightDtype: 'bf16' })
    const b = planMemory({ ...base, weightDtype: 'int4' })
    expect(b.weightsGB).toBeCloseTo(a.weightsGB / 4, 6)
    expect(b.kvGB).toBe(a.kvGB)
  })
  it('70B in FP8 on 80 GB with 2 GB overhead leaves room for about 22.7k KV tokens', () => {
    const plan = planMemory({
      model: l70,
      weightDtype: 'fp8',
      kvDtype: 'bf16',
      contextTokens: 4096,
      batch: 1,
      gpuMemoryGB: 80,
      overheadGB: 2,
    })
    // (80 - 70.553 - 2) GB / 327,680 B
    expect(plan.maxKvTokens).toBeGreaterThan(22_000)
    expect(plan.maxKvTokens).toBeLessThan(23_000)
  })
})

describe('steps', () => {
  it('ends with the total', () => {
    const steps = paramSteps(l8)
    expect(steps.at(-1)?.runningTotal).toBe(totalParams(l8))
  })
})

describe('lesson numbers', () => {
  it('match the values the lesson text was written with', async () => {
    const { MM } = await import('./lessonNumbers')
    expect(MM.l8WeightsBf16GB).toBe(16.06)
    expect(MM.l8WeightsInt4GB).toBe(4.02)
    expect(MM.l8Kv8kGB).toBe(1.07)
    expect(MM.l8Int4SavingGB).toBe(12.05)
    expect(MM.kvShrinkFromWeightQuant).toBe(1)
  })
})
