import type { LlamaStyleConfig } from '@/data/types'
import type { JourneyStation } from '@/content/curriculum'
import type { Concept } from '@/lib/colors'

export type Phase = 'prefill' | 'decode'

export interface Tensor {
  name: string
  shape: (number | string)[]
  concept: Concept
}

export interface Panel {
  id: JourneyStation
  n: number
  title: string
  what: string
  example?: string
  inputs: Tensor[]
  outputs: Tensor[]
  weights: Tensor[]
  runsOn: string
  learned: boolean
  modules: { href: string; label: string }[]
  /** Real token pieces for the tokenizer panel, when available. */
  tokens?: { id: number; text: string }[]
}

/** The nine assembly steps, with real shapes for the given model. T = tokens processed this pass. */
export function buildPanels(c: LlamaStyleConfig, phase: Phase, prompt = 'Why is the sky blue?', tokens?: { id: number; text: string }[]): Panel[] {
  const T: number | string = phase === 'prefill' ? 'T' : 1
  const d = c.hiddenSize
  const kvH = c.numKvHeads
  const h = c.headDim
  return [
    {
      id: 'prompt',
      n: 1,
      title: 'Prompt',
      what: 'Your text arrives at the API server as a plain string. Nothing numeric has happened yet.',
      example: JSON.stringify(prompt),
      inputs: [],
      outputs: [{ name: 'text', shape: ['chars'], concept: 'tokens' }],
      weights: [],
      runsOn: 'CPU (API server)',
      learned: false,
      modules: [{ href: '/inference/request-lifecycle', label: 'The life of a request' }],
    },
    {
      id: 'template',
      n: 2,
      title: 'Chat template',
      what: 'The server wraps your message in the special tokens the model was trained with, marking who is speaking.',
      example: `<|begin_of_text|><|start_header_id|>user<|end_header_id|>\n\n${prompt}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n`,
      inputs: [{ name: 'text', shape: ['chars'], concept: 'tokens' }],
      outputs: [{ name: 'templated text', shape: ['chars'], concept: 'tokens' }],
      weights: [],
      runsOn: 'CPU',
      learned: false,
      modules: [{ href: '/inference/tokenization', label: 'Tokenization' }],
    },
    {
      id: 'tokenize',
      n: 3,
      title: 'Tokenizer',
      what: 'BPE splits the text into known pieces and maps each to an integer ID: a lookup table and merge rules, not a neural network. Shown with GPT-4\u2019s cl100k tokenizer; Llama 3 has its own 128k vocabulary, so its IDs differ.',
      example: tokens ? undefined : 'Loading tokenizer...',
      tokens,
      inputs: [{ name: 'templated text', shape: ['chars'], concept: 'tokens' }],
      outputs: [{ name: 'token_ids', shape: [T], concept: 'tokens' }],
      weights: [],
      runsOn: 'CPU',
      learned: false,
      modules: [{ href: '/inference/tokenization', label: 'Tokenization' }],
    },
    {
      id: 'embed',
      n: 4,
      title: 'Embedding lookup',
      what: 'Each token ID picks one row of the embedding matrix. This is the first time learned weights are used, and it is indexing, not multiplication.',
      inputs: [{ name: 'token_ids', shape: [T], concept: 'tokens' }],
      outputs: [{ name: 'hidden', shape: [T, d], concept: 'activations' }],
      weights: [{ name: 'embed_tokens', shape: [c.vocabSize, d], concept: 'weights' }],
      runsOn: 'GPU (rows read from HBM)',
      learned: true,
      modules: [{ href: '/inference/embeddings', label: 'The embedding matrix' }],
    },
    {
      id: 'blocks',
      n: 5,
      title: `Transformer blocks x ${c.numLayers}`,
      what: `The neural network. Each of the ${c.numLayers} blocks does: RMSNorm, self-attention (Q, K, V projections, RoPE, scores, softmax, weighted sum; K and V are written to the KV cache), residual add, RMSNorm, SwiGLU MLP, residual add. Shape in equals shape out.`,
      inputs: [{ name: 'hidden', shape: [T, d], concept: 'activations' }],
      outputs: [
        { name: 'hidden', shape: [T, d], concept: 'activations' },
        { name: 'K, V per layer', shape: [T, kvH, h], concept: 'kvCache' },
      ],
      weights: [
        { name: 'q_proj', shape: [c.numHeads * h, d], concept: 'weights' },
        { name: 'k_proj, v_proj', shape: [kvH * h, d], concept: 'weights' },
        { name: 'o_proj', shape: [d, c.numHeads * h], concept: 'weights' },
        { name: 'gate_proj, up_proj', shape: [c.intermediateSize, d], concept: 'weights' },
        { name: 'down_proj', shape: [d, c.intermediateSize], concept: 'weights' },
      ],
      runsOn: 'GPU (Tensor Cores, weights streamed from HBM)',
      learned: true,
      modules: [
        { href: '/inference/attention', label: 'Attention' },
        { href: '/inference/transformer-block', label: 'The block' },
        { href: '/inference/kv-cache', label: 'KV cache' },
      ],
    },
    {
      id: 'lmhead',
      n: 6,
      title: 'Final norm + LM head',
      what: 'Only the last position matters for the next token. Its vector is normalized and multiplied by the unembedding matrix: one score (logit) per vocabulary entry.',
      inputs: [{ name: 'last hidden', shape: [1, d], concept: 'activations' }],
      outputs: [{ name: 'logits', shape: [1, c.vocabSize], concept: 'activations' }],
      weights: [{ name: 'lm_head', shape: [c.vocabSize, d], concept: 'weights' }],
      runsOn: 'GPU',
      learned: true,
      modules: [{ href: '/inference/logits-sampling', label: 'Logits and sampling' }],
    },
    {
      id: 'sample',
      n: 7,
      title: 'Sampling',
      what: 'Softmax turns logits into probabilities; temperature, top-k, and top-p reshape them; one token ID is drawn. No learned weights here, just your settings.',
      inputs: [{ name: 'logits', shape: [1, c.vocabSize], concept: 'activations' }],
      outputs: [{ name: 'next_id', shape: [1], concept: 'tokens' }],
      weights: [],
      runsOn: 'GPU (usually)',
      learned: false,
      modules: [{ href: '/inference/logits-sampling', label: 'Logits and sampling' }],
    },
    {
      id: 'detok',
      n: 8,
      title: 'Detokenize + stream',
      what: 'The ID is turned back into a text piece and streamed to your screen (for example over server-sent events).',
      example: '[ID] -> " The"',
      inputs: [{ name: 'next_id', shape: [1], concept: 'tokens' }],
      outputs: [{ name: 'text piece', shape: ['chars'], concept: 'tokens' }],
      weights: [],
      runsOn: 'CPU',
      learned: false,
      modules: [{ href: '/inference/request-lifecycle', label: 'The life of a request' }],
    },
    {
      id: 'loop',
      n: 9,
      title: 'Loop (decode)',
      what: 'The new token is fed back in. Steps 4 to 8 run again for that one token only, reading earlier tokens’ K and V from the cache instead of recomputing them. Repeats until an end token (<|eot_id|>) or the max token limit.',
      inputs: [{ name: 'next_id', shape: [1], concept: 'tokens' }],
      outputs: [{ name: 'KV cache grows by', shape: [c.numLayers, 2, kvH, h], concept: 'kvCache' }],
      weights: [],
      runsOn: 'GPU, one pass per output token',
      learned: false,
      modules: [
        { href: '/inference/decode', label: 'Decode' },
        { href: '/inference/kv-cache', label: 'KV cache' },
      ],
    },
  ]
}

/** Which panels run in each phase. */
export const PHASE_STATIONS: Record<Phase, JourneyStation[]> = {
  prefill: ['prompt', 'template', 'tokenize', 'embed', 'blocks', 'lmhead', 'sample', 'detok'],
  decode: ['embed', 'blocks', 'lmhead', 'sample', 'detok', 'loop'],
}
