import type { LlamaStyleConfig } from '@/data/types'
import { totalParams } from '.'

/**
 * "Follow one token": the path a single token's vector takes through a Llama-style model,
 * one weight matrix at a time. Each step says how many numbers go in, how many come out,
 * and how many weights the matrix holds. Summing the weights of every step (times how often
 * it repeats) gives back exactly totalParams(), which the tests check. That is the link
 * between "the walk" and "the parameter count".
 */
export interface WalkStep {
  key: string
  caption: string
  /** Matrix name, or undefined for steps with no weight matrix (lookup result, attention mixing). */
  matrix?: string
  /** Numbers going in (matrix columns, PyTorch [out, in]). For the embedding lookup this is the vocabulary size (its rows). */
  inDim: number
  /** Numbers coming out (matrix rows: one row per output number). */
  outDim: number
  /** Learned weights used by this step, once. */
  weights: number
  /** How many times the model contains this step (numLayers for per-layer steps). */
  repeats: number
  /** Length of the token's vector after this step. */
  vectorAfter: number
  /** What the output numbers mean, in plain words. */
  meaning: string
  /** 'lookup' copies one row; 'multiply' is a vector-matrix multiply; 'mix' has no weights; 'norm' scales. */
  kind: 'lookup' | 'multiply' | 'mix' | 'norm'
  /** Part of paramBreakdown() this step belongs to. */
  part: 'embed' | 'attn' | 'mlp' | 'norms' | 'final-norm' | 'lm-head' | 'none'
}

export function tokenWalk(c: LlamaStyleConfig): WalkStep[] {
  const d = c.hiddenSize
  const qDim = c.numHeads * c.headDim
  const kvDim = c.numKvHeads * c.headDim
  const ff = c.intermediateSize
  const L = c.numLayers
  const n = (x: number) => x.toLocaleString('en-US')
  const steps: WalkStep[] = [
    {
      key: 'embed',
      kind: 'lookup',
      part: 'embed',
      matrix: 'embed_tokens',
      inDim: c.vocabSize,
      outDim: d,
      weights: c.vocabSize * d,
      repeats: 1,
      vectorAfter: d,
      meaning: `This token's ${n(d)} learned numbers. Every later step works on a vector of this size.`,
      caption: `Embedding lookup. The token ID picks one row of the embed_tokens table, shape [${n(c.vocabSize)}, ${n(d)}]: one row per vocabulary token, ${n(d)} numbers per row. No multiplication, just indexing.`,
    },
    {
      key: 'norm1',
      kind: 'norm',
      part: 'norms',
      matrix: 'input_layernorm',
      inDim: d,
      outDim: d,
      weights: d,
      repeats: L,
      vectorAfter: d,
      meaning: 'Same numbers, rescaled to a steady size so the next multiply behaves.',
      caption: `Layer 1 starts. RMSNorm rescales the ${n(d)} numbers. It has one learned scale per number: a vector of ${n(d)}, not a matrix.`,
    },
    {
      key: 'wq',
      kind: 'multiply',
      part: 'attn',
      matrix: 'q_proj',
      inDim: d,
      outDim: qDim,
      weights: d * qDim,
      repeats: L,
      vectorAfter: qDim,
      meaning: `The query: "what am I looking for?", cut into ${c.numHeads} heads of ${c.headDim} numbers.`,
      caption: `W_q (q_proj, shape [${n(qDim)}, ${n(d)}]): ${n(d)} numbers in, ${n(qDim)} out, one output per row. Read the output as ${c.numHeads} heads x ${c.headDim}.`,
    },
    {
      key: 'wk',
      kind: 'multiply',
      part: 'attn',
      matrix: 'k_proj',
      inDim: d,
      outDim: kvDim,
      weights: d * kvDim,
      repeats: L,
      vectorAfter: kvDim,
      meaning: `The key: "what do I contain?", ${c.numKvHeads} heads x ${c.headDim}. Saved in the KV cache.`,
      caption: `W_k (k_proj, shape [${n(kvDim)}, ${n(d)}]): the same ${n(d)} numbers go in, only ${n(kvDim)} come out, because ${c.numKvHeads} KV heads are shared by ${c.numHeads} query heads (grouped-query attention).`,
    },
    {
      key: 'wv',
      kind: 'multiply',
      part: 'attn',
      matrix: 'v_proj',
      inDim: d,
      outDim: kvDim,
      weights: d * kvDim,
      repeats: L,
      vectorAfter: kvDim,
      meaning: `The value: "what I pass on if you attend to me", ${c.numKvHeads} heads x ${c.headDim}. Also saved in the KV cache.`,
      caption: `W_v (v_proj) has the same shape as W_k. K and V are exactly what the KV cache stores: ${n(2 * kvDim)} numbers per token per layer.`,
    },
    {
      key: 'mix',
      kind: 'mix',
      part: 'none',
      inDim: qDim,
      outDim: qDim,
      weights: 0,
      repeats: L,
      vectorAfter: qDim,
      meaning: `A blend of earlier tokens' values, ${c.numHeads} heads x ${c.headDim} glued together.`,
      caption: `Attention itself has no weights. Each query head scores every earlier token's key, softmaxes the scores, and takes a weighted sum of their values. Glue the ${c.numHeads} head results together: ${n(qDim)} numbers.`,
    },
    {
      key: 'wo',
      kind: 'multiply',
      part: 'attn',
      matrix: 'o_proj',
      inDim: qDim,
      outDim: d,
      weights: qDim * d,
      repeats: L,
      vectorAfter: d,
      meaning: `Back to ${n(d)}, added onto the token's vector (the residual add).`,
      caption: `W_o (o_proj, shape [${n(d)}, ${n(qDim)}]): it mixes the heads' results back into one ${n(d)}-number vector, which is added to what the token had before (the residual add).`,
    },
    {
      key: 'norm2',
      kind: 'norm',
      part: 'norms',
      matrix: 'post_attention_layernorm',
      inDim: d,
      outDim: d,
      weights: d,
      repeats: L,
      vectorAfter: d,
      meaning: 'Rescaled again before the MLP.',
      caption: `A second RMSNorm (another ${n(d)} scales) before the MLP.`,
    },
    {
      key: 'gate',
      kind: 'multiply',
      part: 'mlp',
      matrix: 'gate_proj',
      inDim: d,
      outDim: ff,
      weights: d * ff,
      repeats: L,
      vectorAfter: ff,
      meaning: `${n(ff)} numbers that decide how much each hidden feature is let through (after SiLU).`,
      caption: `The MLP widens the vector. W_gate (gate_proj, shape [${n(ff)}, ${n(d)}]): ${n(d)} in, ${n(ff)} out, ${(ff / d).toFixed(1)}x wider. SiLU is applied to its output.`,
    },
    {
      key: 'up',
      kind: 'multiply',
      part: 'mlp',
      matrix: 'up_proj',
      inDim: d,
      outDim: ff,
      weights: d * ff,
      repeats: L,
      vectorAfter: ff,
      meaning: `${n(ff)} candidate features. SwiGLU multiplies them, number by number, with SiLU(gate).`,
      caption: `W_up (up_proj) has the same shape as W_gate and reads the same input, in parallel, not after it. SwiGLU multiplies the two results number by number, SiLU(gate) x up: still ${n(ff)} numbers.`,
    },
    {
      key: 'down',
      kind: 'multiply',
      part: 'mlp',
      matrix: 'down_proj',
      inDim: ff,
      outDim: d,
      weights: ff * d,
      repeats: L,
      vectorAfter: d,
      meaning: `Back to ${n(d)}, added onto the token's vector. Layer 1 is done.`,
      caption: `W_down (down_proj, shape [${n(d)}, ${n(ff)}]) reads that product, squeezes it back to ${n(d)} and adds the result to the vector (residual add). The token leaves layer 1 the same size it entered.`,
    },
    {
      key: 'repeat',
      kind: 'mix',
      part: 'none',
      inDim: d,
      outDim: d,
      weights: 0,
      repeats: 1,
      vectorAfter: d,
      meaning: `Still ${n(d)} numbers, now carrying everything the ${L} layers added.`,
      caption: `Layers 2 to ${L} repeat the same 9 steps with their own weights. Same shapes, different numbers. That repetition is why "per layer" parts are multiplied by ${L} when you count.`,
    },
    {
      key: 'final-norm',
      kind: 'norm',
      part: 'final-norm',
      matrix: 'norm',
      inDim: d,
      outDim: d,
      weights: d,
      repeats: 1,
      vectorAfter: d,
      meaning: 'Rescaled one last time.',
      caption: `One final RMSNorm (${n(d)} scales) after the last layer.`,
    },
    {
      key: 'lm-head',
      kind: 'multiply',
      part: 'lm-head',
      matrix: c.tiedEmbeddings ? 'lm_head (shares embed_tokens)' : 'lm_head',
      inDim: d,
      outDim: c.vocabSize,
      weights: c.tiedEmbeddings ? 0 : d * c.vocabSize,
      repeats: 1,
      vectorAfter: c.vocabSize,
      meaning: `One score (logit) for every one of the ${n(c.vocabSize)} tokens. The highest scores are the likeliest next tokens.`,
      caption: `The LM head (lm_head, shape [${n(c.vocabSize)}, ${n(d)}]): one row per vocabulary token. Out come ${n(c.vocabSize)} scores, and sampling (next lesson) picks one.${c.tiedEmbeddings ? ' This model reuses the embedding table here, so it adds no new weights.' : ''}`,
    },
  ]
  return steps
}

/** Sum of every step's weights times its repeats. Equals totalParams(c). */
export function walkTotal(c: LlamaStyleConfig): number {
  return tokenWalk(c).reduce((a, s) => a + s.weights * s.repeats, 0)
}

/** Sanity link used in tests and in the lesson text. */
export const walkMatchesCount = (c: LlamaStyleConfig) => walkTotal(c) === totalParams(c)
