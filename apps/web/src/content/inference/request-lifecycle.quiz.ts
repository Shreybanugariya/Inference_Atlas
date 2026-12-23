import type { QuizQuestion } from '@/components/lesson/Quiz'

export const quiz: QuizQuestion[] = [
  {
    id: 'router-purpose',
    q: 'Your chat has 12 earlier turns. Why does it matter which replica the router picks?',
    options: ['Some replicas run a different model', 'Only the replica that still holds those turns in its KV cache can skip re-reading them', 'Replicas closer to you have lower token prices', 'It does not matter; all replicas share one cache'],
    answer: 1,
    explain: 'KV caches live in each replica\u2019s GPU memory. Landing on the replica that has your prefix turns a long prefill into a short one.',
  },
  {
    id: 'first-token-where',
    q: 'With disaggregated serving, which pool produces the first token of the answer?',
    options: ['The decode pool', 'The prefill pool, as the last step of its pass', 'The router', 'The API server'],
    answer: 1,
    explain: 'The prefill pass ends with logits for the next token, so the first token comes out of prefill. The decode pool takes over from the second token, using the transferred KV cache.',
  },
  {
    id: 'goodput-is-metric',
    q: 'Where does goodput fit in the request path?',
    options: ['It is a load balancer before the router', 'It is a stage after decode that speeds up streaming', 'It is not a stage: it is measured afterwards from each request\u2019s TTFT and TPOT against the targets', 'It is the batch size of the decode pool'],
    answer: 2,
    explain: 'Goodput is a metric: the rate of requests that met every latency target. Monitoring computes it; requests never pass through it.',
  },
  {
    id: 'slow-first-token',
    q: 'TTFT is slow but streaming is fast. Which change helps most?',
    options: ['Speculative decoding', 'Prefix caching with KV-aware routing', 'A larger output token limit', 'Lower temperature'],
    answer: 1,
    explain: 'TTFT is queue plus prefill. Prefix caching shrinks prefill to the new part of the prompt. Speculative decoding speeds up the tokens after the first one.',
  },
]
