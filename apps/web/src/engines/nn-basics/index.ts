/**
 * Tiny neural-network math for the nn-basics lesson: one neuron, a layer as a matrix
 * multiply, why activations matter, and one backprop step on a 2-2-1 network.
 * Everything is plain numbers so each value can be checked by hand.
 */

export type Activation = 'none' | 'relu' | 'silu'

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))

export function activate(z: number, act: Activation): number {
  if (act === 'relu') return Math.max(0, z)
  if (act === 'silu') return z * sigmoid(z) // the activation inside Llama's SwiGLU
  return z
}

// ---- One neuron --------------------------------------------------------------------

export interface NeuronResult {
  products: number[] // x_i * w_i
  z: number // weighted sum + bias
  y: number // after activation
}

export function neuron(x: number[], w: number[], b: number, act: Activation): NeuronResult {
  const products = x.map((xi, i) => xi * (w[i] ?? 0))
  const z = products.reduce((a, p) => a + p, 0) + b
  return { products, z, y: activate(z, act) }
}

// ---- A layer is a matrix multiply ---------------------------------------------------

/** W has one row per neuron: y = W x (+ b). */
export function matVec(W: number[][], x: number[], b?: number[]): number[] {
  return W.map((row, i) => row.reduce((a, wij, j) => a + wij * (x[j] ?? 0), 0) + (b?.[i] ?? 0))
}

export function matMul(A: number[][], B: number[][]): number[][] {
  const cols = B[0]?.length ?? 0
  return A.map((row) => Array.from({ length: cols }, (_, j) => row.reduce((a, aik, k) => a + aik * (B[k]?.[j] ?? 0), 0)))
}

/** Steps for the "one neuron per row" walkthrough. */
export function layerSteps(W: number[][], x: number[]) {
  const out = matVec(W, x)
  return [
    ...W.map((row, i) => ({
      caption: `Neuron ${i + 1} = row ${i + 1} of W dotted with x: ${row.map((w, j) => `${w} x ${x[j]}`).join(' + ')} = ${fmt(out[i]!)}.`,
      row: i,
      done: i + 1,
    })),
    { caption: `All ${W.length} neurons at once is one matrix multiply: W [${W.length} x ${x.length}] times x [${x.length}] gives y [${W.length}].`, row: -1, done: W.length },
  ]
}

// ---- Why activations matter: a 1-input, 3-hidden, 1-output network -------------------

export interface Tiny1D {
  a: number[] // input -> hidden weights
  b: number[] // hidden biases
  c: number[] // hidden -> output weights
  d: number // output bias
}

export function tiny1D(x: number, p: Tiny1D, act: Activation): number {
  return p.c.reduce((acc, ci, i) => acc + ci * activate((p.a[i] ?? 0) * x + (p.b[i] ?? 0), act), p.d)
}

/** Without an activation, the network collapses to one straight line y = m x + k. */
export function collapsedLine(p: Tiny1D): { slope: number; intercept: number } {
  return {
    slope: p.c.reduce((a, ci, i) => a + ci * (p.a[i] ?? 0), 0),
    intercept: p.c.reduce((a, ci, i) => a + ci * (p.b[i] ?? 0), p.d),
  }
}

// ---- One backprop step on a 2-2-1 network (ReLU hidden, linear output, squared error) --

export interface Net221 {
  W1: number[][] // [2 hidden][2 inputs]
  b1: number[]
  W2: number[] // [2 hidden] -> 1 output
  b2: number
}

export interface Forward {
  z1: number[]
  h: number[]
  y: number
  loss: number
}

export function forward221(n: Net221, x: number[], target: number): Forward {
  const z1 = matVec(n.W1, x, n.b1)
  const h = z1.map((z) => activate(z, 'relu'))
  const y = h.reduce((a, hi, i) => a + hi * (n.W2[i] ?? 0), n.b2)
  return { z1, h, y, loss: 0.5 * (y - target) ** 2 }
}

export interface Grads {
  dy: number
  dW2: number[]
  db2: number
  dh: number[]
  dz1: number[]
  dW1: number[][]
  db1: number[]
}

export function backward221(n: Net221, x: number[], target: number, f: Forward): Grads {
  const dy = f.y - target // d(0.5 (y - t)^2) / dy
  const dW2 = f.h.map((hi) => dy * hi)
  const dh = n.W2.map((w) => dy * w)
  const dz1 = dh.map((g, i) => (f.z1[i]! > 0 ? g : 0)) // ReLU passes gradient only where z > 0
  const dW1 = dz1.map((g) => x.map((xj) => g * xj))
  return { dy, dW2, db2: dy, dh, dz1, dW1, db1: dz1 }
}

export function sgdStep(n: Net221, g: Grads, lr: number): Net221 {
  return {
    W1: n.W1.map((row, i) => row.map((w, j) => w - lr * g.dW1[i]![j]!)),
    b1: n.b1.map((b, i) => b - lr * g.db1[i]!),
    W2: n.W2.map((w, i) => w - lr * g.dW2[i]!),
    b2: n.b2 - lr * g.db2,
  }
}

/** The worked example used in the lesson. */
export const EXAMPLE = {
  x: [1, 2],
  target: 1,
  lr: 0.1,
  net: { W1: [[0.5, -0.1], [0.2, 0.4]], b1: [0, 0], W2: [1.0, -0.5], b2: 0 } as Net221,
}

export interface BackpropStep {
  caption: string
  stage: 'forward' | 'loss' | 'backward' | 'update' | 'forward2'
}

export function backpropSteps(): { steps: BackpropStep[]; f: Forward; g: Grads; next: Net221; f2: Forward } {
  const { x, target, lr, net } = EXAMPLE
  const f = forward221(net, x, target)
  const g = backward221(net, x, target, f)
  const next = sgdStep(net, g, lr)
  const f2 = forward221(next, x, target)
  const steps: BackpropStep[] = [
    { stage: 'forward', caption: `Forward pass: hidden pre-activations z = W1 x = [${f.z1.map(fmt).join(', ')}], ReLU keeps them: h = [${f.h.map(fmt).join(', ')}]. Output y = W2 . h = ${fmt(f.y)}.` },
    { stage: 'loss', caption: `Loss = 0.5 x (y - target)^2 = 0.5 x (${fmt(f.y)} - ${target})^2 = ${fmt(f.loss)}. We want this smaller.` },
    { stage: 'backward', caption: `Backward pass: dLoss/dy = y - target = ${fmt(g.dy)}. Each weight's gradient = upstream gradient x the value that flowed through it: dW2 = [${g.dW2.map(fmt).join(', ')}], dW1 = [[${g.dW1.map((r) => r.map(fmt).join(', ')).join('], [')}]].` },
    { stage: 'update', caption: `Update every weight a small step against its gradient (learning rate ${lr}): W2 becomes [${next.W2.map(fmt).join(', ')}], W1 becomes [[${next.W1.map((r) => r.map(fmt).join(', ')).join('], [')}]].` },
    { stage: 'forward2', caption: `Forward again with the new weights: y = ${fmt(f2.y)}, loss = ${fmt(f2.loss)}, down from ${fmt(f.loss)}. Training is this loop, billions of times. Inference is only the forward pass.` },
  ]
  return { steps, f, g, next, f2 }
}

export function fmt(n: number): string {
  const r = Math.round(n * 10000) / 10000
  return Object.is(r, -0) ? '0' : String(r)
}
