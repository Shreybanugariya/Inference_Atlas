import { describe, expect, it } from 'vitest'
import { MODELS, getModel } from '@/data/models'
import { totalParams } from '.'
import { tokenWalk, walkTotal } from './tokenWalk'

const l8 = getModel('llama-3.1-8b')
const m7 = getModel('mistral-7b-v0.1')

describe('follow one token', () => {
  it('walking every matrix adds up to the parameter count, for every model', () => {
    for (const m of MODELS) expect(walkTotal(m)).toBe(totalParams(m))
  })

  it('Mistral 7B shapes are the ones the lesson explains', () => {
    const all = Object.fromEntries(tokenWalk(m7).map((x) => [x.key, x]))
    const s = (k: string) => all[k]!
    expect([s('embed').inDim, s('embed').outDim]).toEqual([32_000, 4_096])
    expect([s('wq').inDim, s('wq').outDim]).toEqual([4_096, 4_096])
    expect([s('wk').inDim, s('wk').outDim]).toEqual([4_096, 1_024])
    expect([s('wv').inDim, s('wv').outDim]).toEqual([4_096, 1_024])
    expect([s('wo').inDim, s('wo').outDim]).toEqual([4_096, 4_096])
    expect([s('gate').inDim, s('gate').outDim]).toEqual([4_096, 14_336])
    expect([s('down').inDim, s('down').outDim]).toEqual([14_336, 4_096])
  })

  it('each multiply takes the previous vector size as input', () => {
    const steps = tokenWalk(l8)
    // W_k, W_v, gate and up read the layer input (4,096), not the previous step's output.
    const readsLayerInput = new Set(['wk', 'wv', 'up'])
    let prev = steps[0]!.vectorAfter
    for (const s of steps.slice(1)) {
      if (s.kind === 'multiply' && !readsLayerInput.has(s.key) && s.key !== 'gate') expect(s.inDim).toBe(prev)
      if (s.key === 'gate') expect(s.inDim).toBe(l8.hiddenSize)
      prev = s.vectorAfter
    }
  })

  it('ends with one score per vocabulary token', () => {
    const last = tokenWalk(l8).at(-1)!
    expect(last.vectorAfter).toBe(128_256)
  })
})
