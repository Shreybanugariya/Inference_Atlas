/**
 * Turning logits into one token: softmax, temperature, top-k, top-p, min-p, and the weighted
 * random draw. Pure functions, no model needed.
 *
 * Order of operations follows Hugging Face transformers (generation/utils.py,
 * _get_logits_processor): temperature, then top-k, then top-p, then min-p. vLLM's sampler
 * applies temperature, then min-p, then top-k/top-p. With min-p off the two agree.
 * Each filter works on the probabilities left after the previous one (renormalized).
 */

export interface SamplingSettings {
  /** 0 means greedy: always the highest logit. */
  temperature: number
  /** 0 means off. */
  topK: number
  /** 1 means off. */
  topP: number
  /** 0 means off. Keep tokens with prob >= minP x (top prob). */
  minP: number
}

export const DEFAULT_SETTINGS: SamplingSettings = { temperature: 1, topK: 0, topP: 1, minP: 0 }

/** Below this, engines switch to greedy decoding (vLLM uses 1e-5). */
export const GREEDY_EPS = 1e-5

/** Numerically stable softmax: subtract the max before exp so nothing overflows. */
export function softmax(logits: number[]): number[] {
  const finite = logits.filter((x) => x !== -Infinity)
  if (finite.length === 0) return logits.map(() => 0)
  const m = Math.max(...finite)
  const e = logits.map((x) => (x === -Infinity ? 0 : Math.exp(x - m)))
  const sum = e.reduce((a, b) => a + b, 0)
  return e.map((x) => x / sum)
}

/** Indices sorted by value, highest first (ties keep original order). */
function rank(xs: number[]): number[] {
  return xs.map((_, i) => i).sort((a, b) => xs[b]! - xs[a]! || a - b)
}

export function argmax(xs: number[]): number {
  return rank(xs)[0] ?? 0
}

/** Keep the k highest logits; the rest become -Infinity. */
export function topKMask(logits: number[], k: number): boolean[] {
  if (k <= 0 || k >= logits.length) return logits.map((x) => x !== -Infinity)
  const keep = new Set(rank(logits).slice(0, k))
  return logits.map((x, i) => keep.has(i) && x !== -Infinity)
}

/**
 * Keep the smallest set of most-likely tokens whose probabilities add up to at least p.
 * The token that crosses p is kept (as in Hugging Face and vLLM). At least one token survives.
 */
export function topPMask(probs: number[], p: number): boolean[] {
  if (p >= 1) return probs.map((x) => x > 0)
  const keep = probs.map(() => false)
  let cum = 0
  for (const i of rank(probs)) {
    const pi = probs[i]!
    if (pi <= 0) break
    keep[i] = true
    cum += pi
    if (cum >= p - 1e-12) break
  }
  return keep
}

/** Keep tokens whose probability is at least minP times the top token's probability. */
export function minPMask(probs: number[], minP: number): boolean[] {
  if (minP <= 0) return probs.map((x) => x > 0)
  const top = Math.max(...probs)
  return probs.map((x) => x > 0 && x >= minP * top)
}

const applyMask = (logits: number[], mask: boolean[]) => logits.map((x, i) => (mask[i] ? x : -Infinity))

export type CutBy = 'greedy' | 'top-k' | 'top-p' | 'min-p' | null

export interface SamplingResult {
  /** softmax(logits), temperature 1, nothing filtered. What the model "really" said. */
  rawProbs: number[]
  /** After dividing by temperature, before any filter. */
  tempProbs: number[]
  /** Final distribution that is actually sampled from (sums to 1). */
  finalProbs: number[]
  /** Which filter removed each token, or null if it survived. */
  cutBy: CutBy[]
  greedy: boolean
}

export function runPipeline(logits: number[], s: SamplingSettings): SamplingResult {
  const rawProbs = softmax(logits)
  const greedy = s.temperature < GREEDY_EPS
  if (greedy) {
    const best = argmax(logits)
    const one = logits.map((_, i) => (i === best ? 1 : 0))
    return { rawProbs, tempProbs: one, finalProbs: one, cutBy: logits.map((_, i) => (i === best ? null : 'greedy')), greedy }
  }
  let l = logits.map((x) => x / s.temperature)
  const tempProbs = softmax(l)
  const cutBy: CutBy[] = logits.map(() => null)
  const cut = (mask: boolean[], why: 'top-k' | 'top-p' | 'min-p') => {
    mask.forEach((keep, i) => {
      if (!keep && cutBy[i] === null) cutBy[i] = why
    })
    l = applyMask(l, mask)
  }
  cut(topKMask(l, s.topK), 'top-k')
  cut(topPMask(softmax(l), s.topP), 'top-p')
  cut(minPMask(softmax(l), s.minP), 'min-p')
  return { rawProbs, tempProbs, finalProbs: softmax(l), cutBy, greedy }
}

/** Cumulative sums: the 0-to-1 line the random number lands on. cum[i] is the right edge of token i. */
export function cumulative(probs: number[]): number[] {
  let c = 0
  return probs.map((p) => (c += p))
}

/**
 * The weighted random draw. r is uniform in [0, 1). Walk the line until r falls inside a
 * token's segment. A token with probability 0.3 owns 30% of the line, so it wins 30% of draws.
 */
export function drawIndex(probs: number[], r: number): number {
  const cum = cumulative(probs)
  for (let i = 0; i < cum.length; i++) if (r < cum[i]! && probs[i]! > 0) return i
  // r landed in floating-point slack at the very end: return the last token that can win.
  for (let i = probs.length - 1; i >= 0; i--) if (probs[i]! > 0) return i
  return 0
}

/** Mulberry32: a tiny seeded random number generator. Same seed, same sequence. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Entropy in bits: 0 = certain, log2(n) = all n tokens equally likely. */
export function entropyBits(probs: number[]): number {
  return -probs.reduce((a, p) => (p > 0 ? a + p * Math.log2(p) : a), 0)
}

/**
 * Illustrative logits for the next token after "The sky is". NOT from a real model:
 * hand-picked so the effects of each setting are easy to see. A real model scores its whole
 * vocabulary (128,256 tokens for Llama 3.1 8B); the other tokens would share a little probability.
 */
export const SKY_EXAMPLE = {
  prompt: 'The sky is',
  tokens: [' blue', ' clear', ' falling', ' the', ' gray', ' so', ' dark', ' beautiful', ' a', ' purple'],
  logits: [6.0, 4.6, 3.9, 3.6, 3.3, 2.6, 2.4, 2.2, 1.9, 1.2],
} as const
