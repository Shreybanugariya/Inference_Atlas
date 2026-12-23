import type { QuizQuestion } from '@/components/lesson/Quiz'

export const quiz: QuizQuestion[] = [
  {
    id: 'kv-cache-what',
    q: 'What does the KV cache store?',
    options: ['The model weights in a compressed form', 'Keys and values for every earlier token, in every layer', 'Finished answers to repeat questions', 'The tokenizer vocabulary'],
    answer: 1,
    explain: 'Each layer keeps the key and value vectors of every token so far, so the next token does not recompute them. It grows with context length and the number of users.',
  },
  {
    id: 'prefill-vs-decode',
    q: 'Which phase mostly decides how long you wait for the FIRST word of the answer?',
    options: ['Decode', 'Prefill', 'Detokenizing', 'Sampling'],
    answer: 1,
    explain: 'Prefill reads the whole prompt in one pass; when it finishes, the first token comes out. Decode then produces every later token, one per pass.',
  },
  {
    id: 'quantization-tradeoff',
    q: 'Quantizing weights from BF16 to INT4 mainly buys you:',
    options: ['A smarter model', 'About 4x less memory for the weights, at a small accuracy cost', 'A smaller KV cache', 'Longer context windows for free'],
    answer: 1,
    explain: 'INT4 uses half a byte per weight instead of two. The KV cache is a separate setting and does not shrink.',
  },
  {
    id: 'prefix-vs-paged',
    q: 'Thousands of requests share the same 2,000-token system prompt. Which technique avoids recomputing it for each one?',
    options: ['Prefix caching', 'Tensor parallelism', 'Speculative decoding', 'Quantization'],
    answer: 0,
    explain: 'Prefix caching keeps the KV cache of a shared start and reuses it. PagedAttention is about storing KV cache without wasted space, which makes that sharing easy.',
  },
  {
    id: 'tp-vs-ep',
    q: 'Tensor parallelism and expert parallelism both spread a model over GPUs. What does expert parallelism split?',
    options: ['Every weight matrix into slices', 'Whole experts of a mixture-of-experts model onto different GPUs', 'The prompt into chunks', 'Prefill and decode onto separate pools'],
    answer: 1,
    explain: 'Tensor parallelism slices every matrix; expert parallelism places different experts on different GPUs and routes each token to the experts it needs. Separate prefill and decode pools are disaggregated serving.',
  },
  {
    id: 'goodput',
    q: 'A server handles 100 requests per second, but 30 of them miss the latency target. Its goodput is:',
    options: ['100 requests per second', '70 requests per second', '30 requests per second', 'Undefined without the GPU model'],
    answer: 1,
    explain: 'Goodput counts only requests that met the target. Throughput that misses the SLO does not count.',
  },
  {
    id: 'moe-active',
    q: 'gpt-oss-120b has 117B total parameters and 5.1B active parameters. What does that mean for serving it?',
    options: ['It needs memory for 5.1B parameters', 'It needs memory for all 117B, but each token only does the math of about 5.1B', 'Only 5.1B parameters were trained', 'It runs 23x faster than any dense model'],
    answer: 1,
    explain: 'All experts must sit in memory, but the router sends each token to only a few of them, so the compute per token is that of a much smaller model.',
  },
  {
    id: 'continuous-batching',
    q: 'Why does batching many users together raise total tokens per second so much during decode?',
    options: ['Each user gets a faster GPU', 'One read of the weights from memory serves every request in the batch', 'Batching shrinks the KV cache', 'It skips the prefill'],
    answer: 1,
    explain: 'Decode is memory-bound: the cost is reading the weights. Reading them once for 32 users instead of once per user multiplies throughput until compute becomes the limit.',
  },
  {
    id: 'prompt-caching-api',
    q: 'You want cheaper Claude, GPT, or Gemini calls with prompt caching. How should you order a long prompt?',
    options: ['Put the new question first', 'Put large unchanging content (instructions, documents, tools) first and the changing part last', 'Shuffle it so every request is unique', 'Order does not matter for caching'],
    answer: 1,
    explain: 'Caches match the beginning of the prompt exactly. Anything that changes early breaks the match for everything after it.',
  },
]
