import type { QuizQuestion } from '@/components/lesson/Quiz'

export const quiz: QuizQuestion[] = [
  {
    id: 'kv-vs-weight-precision',
    q: 'You quantize Llama 3.1 8B weights from BF16 to INT4 and keep the KV cache in BF16. What happens to the KV cache size for a 32k-token request?',
    options: ['It shrinks 4x', 'It shrinks 2x', 'It stays the same', 'It grows because of dequantization buffers'],
    answer: 2,
    explain: 'KV bytes per token depend on layers, KV heads, head size, and the KV cache precision. Weight precision is not in the formula.',
  },
  {
    id: 'gqa-ratio',
    q: 'Llama 3.1 8B has 32 query heads and 8 KV heads. Compared with the same model using full multi-head attention (32 KV heads), its KV cache is:',
    options: ['The same size', '4x smaller', '8x smaller', '32x smaller'],
    answer: 1,
    explain: 'KV size scales with num_key_value_heads: 8 instead of 32 is 4x smaller. This is the point of grouped-query attention.',
  },
  {
    id: 'where-params-live',
    q: "Where do most of Llama 3.1 8B's parameters live?",
    options: ['Attention projections', 'MLP layers', 'Embedding and LM head', 'Norm layers'],
    answer: 1,
    explain: 'The MLPs hold about 5.64B of 8.03B parameters (about 70%). Each layer has three 4096 x 14336 matrices.',
  },
  {
    id: 'context-times-batch',
    q: 'You double the context length and halve the number of concurrent sequences. The KV cache:',
    options: ['Doubles', 'Halves', 'Stays the same', 'Depends on the model'],
    answer: 2,
    explain: 'KV cache is proportional to context length times batch. The product is unchanged.',
  },
]
