import { describe, expect, it } from 'vitest'
import { EXAMPLE, activate, backpropSteps, backward221, collapsedLine, forward221, layerSteps, matMul, matVec, neuron, sgdStep, tiny1D } from '.'

describe('neuron', () => {
  it('weighted sum plus bias, then activation', () => {
    // 1*0.5 + 2*(-1) + 3*0.25 + 0.1 = 0.5 - 2 + 0.75 + 0.1 = -0.65
    const r = neuron([1, 2, 3], [0.5, -1, 0.25], 0.1, 'relu')
    expect(r.z).toBeCloseTo(-0.65, 10)
    expect(r.y).toBe(0)
    expect(neuron([1, 2, 3], [0.5, -1, 0.25], 0.1, 'none').y).toBeCloseTo(-0.65, 10)
  })
  it('SiLU(1) = 1 x sigmoid(1) = 0.7311', () => {
    expect(activate(1, 'silu')).toBeCloseTo(0.7311, 4)
  })
})

describe('layer as matmul', () => {
  it('each output is one row dotted with x', () => {
    expect(matVec([[1, 0, 2], [-1, 1, 0]], [3, 4, 5])).toEqual([13, 1])
    expect(layerSteps([[1, 0, 2], [-1, 1, 0]], [3, 4, 5])).toHaveLength(3)
  })
  it('two linear layers equal one matrix: W2 (W1 x) = (W2 W1) x', () => {
    const W1 = [[1, 2], [3, 4]]
    const W2 = [[0.5, -1]]
    const x = [1, -1]
    expect(matVec(W2, matVec(W1, x))).toEqual(matVec(matMul(W2, W1), x))
  })
})

describe('activation matters', () => {
  const p = { a: [1, 1, 1], b: [0, -1, -2], c: [1, -2, 2], d: 0 }
  it('without activation the network is one line y = x - 2', () => {
    expect(collapsedLine(p)).toEqual({ slope: 1, intercept: -2 })
    expect(tiny1D(3, p, 'none')).toBe(1)
  })
  it('with ReLU it bends: slopes 0, 1, -1, 1', () => {
    // relu(x) - 2 relu(x-1) + 2 relu(x-2)
    expect(tiny1D(-1, p, 'relu')).toBe(0)
    expect(tiny1D(1, p, 'relu')).toBe(1)
    expect(tiny1D(2, p, 'relu')).toBe(0)
    expect(tiny1D(3, p, 'relu')).toBe(1)
  })
})

describe('one backprop step on the worked example', () => {
  const { x, target, net, lr } = EXAMPLE
  const f = forward221(net, x, target)
  const g = backward221(net, x, target, f)
  it('forward: z = [0.3, 1.0], y = -0.2, loss = 0.72', () => {
    // z1 = 0.5*1 - 0.1*2 = 0.3; z2 = 0.2*1 + 0.4*2 = 1.0; y = 1*0.3 - 0.5*1 = -0.2
    expect(f.z1[0]).toBeCloseTo(0.3, 10)
    expect(f.z1[1]).toBeCloseTo(1.0, 10)
    expect(f.y).toBeCloseTo(-0.2, 10)
    expect(f.loss).toBeCloseTo(0.72, 10)
  })
  it('backward: dy = -1.2, dW2 = [-0.36, -1.2], dW1 = [[-1.2, -2.4], [0.6, 1.2]]', () => {
    expect(g.dy).toBeCloseTo(-1.2, 10)
    expect(g.dW2[0]).toBeCloseTo(-0.36, 10)
    expect(g.dW2[1]).toBeCloseTo(-1.2, 10)
    expect(g.dW1[0]![0]).toBeCloseTo(-1.2, 10)
    expect(g.dW1[0]![1]).toBeCloseTo(-2.4, 10)
    expect(g.dW1[1]![0]).toBeCloseTo(0.6, 10)
    expect(g.dW1[1]![1]).toBeCloseTo(1.2, 10)
  })
  it('one step at lr 0.1 cuts the loss from 0.72 to about 0.0022', () => {
    // new y = 1.036*1.02 - 0.38*0.64 + 0.12 = 0.93352; loss = 0.5 * 0.06648^2 = 0.0022098
    const f2 = forward221(sgdStep(net, g, lr), x, target)
    expect(f2.y).toBeCloseTo(0.93352, 5)
    expect(f2.loss).toBeCloseTo(0.0022098, 6)
  })
  it('the step list ends with the lower loss', () => {
    const r = backpropSteps()
    expect(r.steps).toHaveLength(5)
    expect(r.f2.loss).toBeLessThan(r.f.loss)
  })
})

describe('lesson numbers', () => {
  it('match the values the lesson text was written with', async () => {
    const { NN } = await import('./lessonNumbers')
    expect(NN.upProjWeights).toBe(58_720_256)
    expect(NN.matricesPerToken).toBe(226)
    expect(NN.mlpShare).toBe(0.7)
    expect(NN.lossBefore).toBe(0.72)
    expect(NN.lossAfter).toBe(0.0022)
  })
})
