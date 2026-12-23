/**
 * Single source of truth for navigation, order, and status.
 * Add or reorder modules here; never hardcode lesson links elsewhere.
 * A module becomes `ready` only when content/<track>/<slug>.mdx exists and meets the
 * definition of done in AGENTS.md.
 */

export type TrackId = 'inference' | 'hardware' | 'finetune' | 'ddia'
export type ModuleStatus = 'ready' | 'planned'

export type JourneyStation =
  | 'prompt'
  | 'template'
  | 'tokenize'
  | 'embed'
  | 'blocks'
  | 'lmhead'
  | 'sample'
  | 'detok'
  | 'loop'

export type HardwareStation =
  | 'storage'
  | 'host'
  | 'pcie'
  | 'hbm'
  | 'l2'
  | 'sm'
  | 'tensor'
  | 'nvlink'
  | 'network'

export interface Module {
  slug: string
  title: string
  summary: string
  minutes: number
  status: ModuleStatus
  /** Highlight on the PipelineMap strip. */
  journey?: JourneyStation[]
  hardware?: HardwareStation[]
  prereqs?: string[] // "track/slug"
  /** Which of the owner's original questions this answers. */
  covers?: string
}

export interface Part {
  id: string
  title: string
  modules: Module[]
}

export interface Track {
  id: TrackId
  title: string
  tagline: string
  parts: Part[]
}

const p = (slug: string, title: string, summary: string, minutes: number, extra: Partial<Module> = {}): Module => ({
  slug,
  title,
  summary,
  minutes,
  status: 'planned',
  ...extra,
})

export const TRACKS: Track[] = [
  {
    id: 'inference',
    title: 'Inference Engineering',
    tagline: 'From a prompt to a streamed token, and how to make it fast and cheap at scale.',
    parts: [
      {
        id: 'S',
        title: 'Start here: the basics',
        modules: [
          p('primer', 'Inference in plain words: the core ideas', '28 ideas in plain language, from open weights and the KV cache to batching, parallelism, and goodput, plus how Claude, GPT, and Gemini expose them. One analogy each, a picture and a real number where they help, then all of them on one request path.', 50, {
            status: 'ready',
            journey: ['prompt', 'blocks', 'loop'],
            hardware: ['hbm', 'nvlink'],
            covers: 'The vocabulary every later lesson uses',
          }),
          p('nn-basics', 'What a neural network actually is', 'A neuron, weights, a layer as one matrix multiply, activation functions, and backprop at a glance. Where the neural network sits inside an LLM.', 30, {
            status: 'ready',
            journey: ['embed', 'blocks', 'lmhead'],
            hardware: ['tensor'],
            covers: 'Where neural networks come into play',
          }),
          p('training-vs-inference', 'Training vs inference', 'Forward pass only vs forward plus backward. Gradients, optimizer state, and stored activations: why mixed-precision training with Adam needs about 16 bytes per parameter vs 2 for BF16 inference.', 25, {
            prereqs: ['inference/nn-basics', 'inference/memory-math'],
          }),
        ],
      },
      {
        id: 'A',
        title: 'A. The big picture',
        modules: [
          p('memory-math', 'How much GPU memory does an LLM need?', 'Count parameters from config.json, turn them into bytes, and size the KV cache. The arithmetic every later lesson builds on.', 25, {
            status: 'ready',
            journey: ['embed', 'blocks', 'lmhead'],
            hardware: ['hbm'],
            covers: 'Item 8 (why long prompts eat memory even when weights are quantized), first pass',
          }),
          p('request-lifecycle', 'The life of a request in a production stack', 'From your browser through the API server, KV-aware router, prefill pool, KV transfer, and decode pool, back to a token stream. Where every technique lives and where the milliseconds go.', 35, {
            status: 'ready',
            hardware: ['hbm', 'nvlink', 'network'],
            journey: ['prompt', 'loop'],
            covers: 'Item 1 (how inference works behind the scenes), system view',
          }),
        ],
      },
      {
        id: 'B',
        title: 'B. Text to vectors',
        modules: [
          p('tokenization', 'Tokenization: text to token IDs', 'BPE merge by merge, real tokenizers in the browser, why non-English and code cost more tokens, special tokens and chat templates.', 30, {
            journey: ['template', 'tokenize'],
            covers: 'Item 9',
          }),
          p('embeddings', 'The embedding matrix', 'Token ID as a row index into a learned [vocab x d_model] table. Lookup is indexing, not multiplication. Weight tying.', 25, {
            journey: ['embed'],
            prereqs: ['inference/tokenization'],
            covers: 'Item 10',
          }),
          p('positions-rope', 'Positions and RoPE', 'Why attention needs position, absolute vs rotary, and why relative distance survives the dot product.', 25, {
            journey: ['blocks'],
          }),
        ],
      },
      {
        id: 'C',
        title: 'C. Inside the model',
        modules: [
          p('attention', 'Attention step by step', 'Q, K, V projections, scores, causal mask, softmax, weighted sum, multi-head split. Hover every number.', 35, {
            journey: ['blocks'],
          }),
          p('transformer-block', 'The transformer block and the residual stream', 'RMSNorm, attention, MLP, residual adds. Tensor shapes at every arrow for a real model.', 30, {
            journey: ['blocks'],
          }),
          p('mlp-moe', 'MLP, SwiGLU, and Mixture of Experts', 'Where most parameters live, and how a router sends each token to its top-k experts.', 30, {
            journey: ['blocks'],
          }),
          p('logits-sampling', 'Logits and sampling', 'LM head to vocabulary scores, softmax by hand, temperature, top-k, top-p, min-p, and the weighted random draw on a 0-to-1 line. Seeds and why temperature 0 still varies.', 25, {
            status: 'ready',
            journey: ['lmhead', 'sample', 'detok'],
          }),
          p('generation-loop', 'The generation loop: input, reasoning and output tokens', 'One request as a growing sequence: input read in one prefill pass, hidden reasoning and visible answer tokens written one decode pass each. Stop conditions, and what each part costs in time, KV cache and money, with Claude Opus 5.5 and GPT-6.3 Astra.', 25, {
            status: 'ready',
            journey: ['loop', 'detok'],
            prereqs: ['inference/logits-sampling'],
          }),
        ],
      },
      {
        id: 'D',
        title: 'D. Performance fundamentals',
        modules: [
          p('flops-and-bytes', 'Counting FLOPs and bytes per token', 'The 2N FLOPs rule, attention FLOPs vs context length, bytes read per token. Back-of-envelope math for interviews.', 30, {
            journey: ['blocks'],
            hardware: ['hbm', 'tensor'],
          }),
          p('roofline', 'Arithmetic intensity and the roofline', 'FLOPs per byte decides whether you wait on math or on memory. A live roofline you will reuse everywhere.', 30, {
            hardware: ['hbm', 'tensor'],
          }),
          p('prefill', 'Prefill: reading your prompt (compute-bound)', 'A 10,000-word document becomes one big matrix-matrix multiply across Tensor Cores. Why more FLOPS means lower time to first token.', 35, {
            journey: ['tokenize', 'embed', 'blocks'],
            hardware: ['tensor', 'sm'],
            covers: 'Item 4',
          }),
          p('decode', 'Decode: one token at a time (memory-bound)', 'Every new token re-reads all weights from HBM. Why tokens per second tracks memory bandwidth, and why batching helps.', 30, {
            journey: ['loop'],
            hardware: ['hbm'],
          }),
          p('latency-metrics', 'Latency and throughput metrics', 'TTFT, TPOT, inter-token latency, end-to-end latency, throughput, goodput. Percentiles, not averages.', 20),
        ],
      },
      {
        id: 'E',
        title: 'E. The KV cache',
        modules: [
          p('kv-cache', 'How the KV cache works', 'Why we cache K and V, how it grows per token per layer, and why quantizing weights does not shrink it.', 35, {
            journey: ['blocks', 'loop'],
            hardware: ['hbm'],
            prereqs: ['inference/memory-math', 'inference/attention'],
            covers: 'Item 8',
          }),
          p('gqa-mqa-mla', 'MHA vs MQA vs GQA vs MLA', 'Sharing or compressing K and V across heads. Bytes per token for each, on the same model. DeepSeek MLA latent cache.', 35, {
            journey: ['blocks'],
            prereqs: ['inference/kv-cache'],
            covers: 'Item 8.1',
          }),
          p('paged-attention', 'PagedAttention', 'KV cache as fixed-size pages with a block table, like virtual memory. Fragmentation before and after vLLM.', 30, {
            prereqs: ['inference/kv-cache'],
          }),
          p('prefix-caching', 'Prefix caching and RadixAttention', 'Reusing the KV cache of shared system prompts and multi-turn chats. Cache hit rate as a cost lever.', 25),
          p('kv-eviction', 'KV cache eviction: StreamingLLM, H2O, attention sinks', 'Dropping or keeping tokens once the cache is full. Why the first tokens act as attention sinks, and how this differs from a sliding window.', 25, {
            prereqs: ['inference/kv-cache'],
          }),
          p('kv-offload-quant', 'KV cache quantization and offloading', 'FP8 KV cache, offloading to CPU memory or SSD, and the bandwidth cost of bringing it back.', 25, {
            hardware: ['hbm', 'pcie', 'host'],
          }),
        ],
      },
      {
        id: 'F',
        title: 'F. GPU kernels for inference',
        modules: [
          p('gpu-execution-model', 'The GPU execution model', 'Grids, blocks, warps, SMs, occupancy, and how a kernel launch maps onto hardware.', 30, {
            hardware: ['sm', 'tensor', 'l2'],
          }),
          p('matmul-tiling', 'Matrix multiply: GEMM vs GEMV and tiling', 'Why prefill is GEMM and decode is GEMV. Tiles through shared memory into Tensor Cores.', 35, {
            hardware: ['sm', 'tensor', 'hbm'],
          }),
          p('flash-attention', 'FlashAttention', 'Tiling attention so the score matrix never touches HBM. Online softmax, step by step.', 35, {
            hardware: ['sm', 'hbm'],
            prereqs: ['inference/attention', 'inference/roofline'],
          }),
          p('fusion-cuda-graphs', 'Kernel fusion and CUDA graphs', 'Fewer launches, fewer round trips to HBM. Why small-batch decode is launch-bound.', 25),
          p('triton-intro', 'Writing a kernel with Triton', 'A fused softmax and a tiled matmul in Python, with timings.', 40),
        ],
      },
      {
        id: 'G',
        title: 'G. Making models smaller',
        modules: [
          p('number-formats', 'Number formats: FP32 to FP4', 'Bits for sign, exponent, mantissa. BF16, FP8 (E4M3, E5M2), INT8, INT4, block-scaled formats.', 25),
          p('weight-quantization', 'Weight quantization: GPTQ, AWQ, SmoothQuant', 'Scales, zero points, groups, outliers, and the accuracy vs memory trade-off.', 35, {
            prereqs: ['inference/number-formats'],
          }),
          p('activation-quantization', 'Activation and KV quantization', 'W8A8, FP8 end to end, and when quantization speeds up compute vs only saves memory.', 25),
          p('distillation-pruning', 'Distillation and pruning', 'Smaller students, structured sparsity, and what actually speeds up on real hardware.', 20),
        ],
      },
      {
        id: 'H',
        title: 'H. Decoding faster',
        modules: [
          p('speculative-decoding', 'Speculative decoding', 'A draft model proposes, the target verifies in one pass, and the output distribution stays exact.', 30, {
            journey: ['sample', 'loop'],
          }),
          p('medusa-eagle', 'Self-speculation: Medusa, EAGLE, n-gram lookup', 'Extra heads or feature-level drafts instead of a separate model. Acceptance rate math.', 25),
          p('structured-output', 'Structured output and constrained decoding', 'Masking logits with a grammar so JSON is always valid, and what it costs.', 20, {
            journey: ['sample'],
          }),
        ],
      },
      {
        id: 'I',
        title: 'I. Serving systems',
        modules: [
          p('continuous-batching', 'Static vs continuous batching', 'Requests join and leave a running batch each step. Why this was the biggest serving win.', 30),
          p('scheduling-chunked-prefill', 'Scheduling and chunked prefill', 'Mixing prefill and decode in one step, preemption, and the TTFT vs TPOT tension.', 30),
          p('disaggregated-serving', 'Disaggregated prefill and decode', 'Separate GPU pools for compute-bound prefill and memory-bound decode, and moving the KV cache between them.', 30, {
            hardware: ['nvlink', 'network'],
          }),
          p('multi-lora-serving', 'Serving many LoRA adapters', 'One base model, hundreds of adapters, batched together.', 20),
          p('moe-inference', 'Serving Mixture-of-Experts models', 'Expert parallelism, all-to-all traffic, load imbalance.', 30),
          p('long-context', 'Long-context inference', 'Sliding window, context parallelism, ring attention, and the memory math at 1M tokens.', 30),
          p('kv-aware-routing', 'Routing across replicas', 'KV-cache-aware load balancing (llm-d, NVIDIA Dynamo), prefix-affinity routing, autoscaling signals, and cold starts.', 30, {
            prereqs: ['inference/prefix-caching'],
          }),
          p('model-loading', 'Model formats and fast loading', 'safetensors vs pickle, memory-mapping, sharded checkpoints, and what it takes to load a model from the Hub in seconds instead of minutes.', 25, {
            hardware: ['storage', 'host', 'pcie', 'hbm'],
          }),
          p('serving-engines', 'Serving engines compared', 'vLLM, SGLang, TensorRT-LLM, llama.cpp, Ollama: what each optimizes and when to pick it.', 25),
          p('local-inference', 'Local inference: GGUF, llama.cpp, MLX', 'Running models on laptops and Apple Silicon, quantized formats, and their limits.', 25, {
            prereqs: ['hardware/apple-silicon'],
          }),
        ],
      },
      {
        id: 'J',
        title: 'J. Workloads',
        modules: [
          p('reasoning-models', 'Serving reasoning models', 'Serving-side view of thinking tokens: decode-dominated batches, KV cache held by long reasoning, scheduling and routing for reasoning effort. Builds on the generation loop.', 25, {
            journey: ['loop'],
          }),
          p('multimodal-inference', 'Multimodal inference', 'A vision encoder turns an image into hundreds of tokens. What that does to prefill time, the KV cache, and cost.', 25, {
            journey: ['tokenize', 'embed'],
          }),
          p('offline-batch-inference', 'Offline and batch inference', 'Batch APIs and throughput-only jobs: no latency target, huge batches, and very different hardware math.', 20),
          p('rag-serving', 'RAG in the inference path', 'Embedding models, vector search, and rerankers before the LLM call: their latency budget and how to serve them.', 25),
        ],
      },
      {
        id: 'K',
        title: 'K. Scaling across GPUs',
        modules: [
          p('why-multi-gpu', 'When one GPU is not enough', 'Weights plus KV cache vs HBM size, and the options when it does not fit.', 20, {
            covers: 'Item 5',
          }),
          p('parallelism', 'Splitting a model across GPUs', 'Tensor parallelism step by step on Llama 3.1 70B (columns, rows, two all-reduces per layer), plus pipeline, expert, and data parallelism.', 40, {
            status: 'ready',
            hardware: ['nvlink', 'network'],
            covers: 'Item 5',
          }),
          p('collectives', 'Collectives: all-reduce, all-gather, all-to-all', 'Ring all-reduce chunk by chunk, NCCL, and the bandwidth each needs.', 30, {
            hardware: ['nvlink', 'network'],
          }),
        ],
      },
      {
        id: 'L',
        title: 'L. Running it in production',
        modules: [
          p('benchmarking', 'Benchmarking an inference server', 'Load shapes, warmup, measuring TTFT and TPOT correctly, common mistakes.', 25),
          p('slos-capacity', 'SLOs, goodput, and capacity planning', 'How many GPUs for N users at a latency target. Autoscaling on queue depth vs KV usage.', 30),
          p('cost-per-token', 'Cost per million tokens', 'From GPU hourly price, throughput, and utilization to dollars per million tokens.', 20),
          p('observability', 'Observability for LLM serving', 'The metrics that matter: KV usage, queue time, batch size, preemptions, cache hits.', 20),
        ],
      },
    ],
  },
  {
    id: 'hardware',
    title: 'Hardware for AI',
    tagline: 'What actually happens inside CPUs, GPUs, memory, and the wires between them.',
    parts: [
      {
        id: 'A',
        title: 'A. Single machine',
        modules: [
          p('cpu-vs-gpu', 'CPU vs GPU from the inside', 'Few big cores and deep caches vs thousands of lanes and Tensor Cores. A matmul on each.', 35, {
            hardware: ['host', 'sm', 'tensor'],
            covers: 'Item 2',
          }),
          p('pcie-data-path', 'Getting data onto the GPU: PCIe', 'Disk to RAM to PCIe to HBM to registers, bandwidth at every hop, model load time by PCIe generation.', 25, {
            hardware: ['storage', 'host', 'pcie', 'hbm'],
            covers: 'Item 2',
          }),
          p('memory-wall', 'The memory wall', 'Compute grew far faster than memory bandwidth. The memory hierarchy as a pyramid, and idle ALUs waiting for data.', 30, {
            hardware: ['hbm', 'l2', 'sm'],
            covers: 'Item 2.1',
          }),
          p('mig-streams-mps', 'MIG vs CUDA streams vs MPS', 'Running several models on one GPU: hard partitions vs time sharing. Isolation vs utilization.', 25, {
            hardware: ['sm', 'hbm'],
            covers: 'Item 7',
          }),
        ],
      },
      {
        id: 'B',
        title: 'B. Unified memory',
        modules: [
          p('apple-silicon', 'Apple Silicon M1 to M4', 'CPU, GPU, and Neural Engine sharing one memory pool on one package. Why big models fit, and why they run slower.', 30, {
            covers: 'Item 3.1',
          }),
          p('grace-hopper', 'NVIDIA Grace Hopper GH200', 'Grace CPU and Hopper GPU joined by NVLink-C2C into one coherent address space.', 30, {
            hardware: ['host', 'hbm', 'nvlink'],
            covers: 'Item 3.2',
          }),
          p('unified-memory-compare', 'Unified memory compared', 'Physical design, memory pool, bandwidth, and the superpower of each.', 20, {
            covers: 'Item 3',
          }),
        ],
      },
      {
        id: 'C',
        title: 'C. Many GPUs',
        modules: [
          p('nvlink-nvswitch', 'NVLink and NVSwitch', 'PCIe-only vs NVLink boards, how NVSwitch chips wire 8 GPUs, rack-scale NVLink domains.', 35, {
            hardware: ['nvlink'],
            covers: 'Item 6, 6.1',
          }),
          p('gpu-generations', 'Hopper, Blackwell, Rubin', 'What changed each generation: Tensor Cores, HBM, NVLink, low-precision formats. Specs verified against NVIDIA sources.', 30, {
            covers: 'Item 6',
          }),
          p('infiniband-rdma', 'InfiniBand, RoCE, and RDMA', 'NICs writing straight into remote memory, GPUDirect RDMA, scale-up vs scale-out networks.', 30, {
            hardware: ['network'],
            covers: 'Item 6.2',
          }),
          p('what-is-h100', 'What an H100 or B200 actually is', 'The chip vs SXM and PCIe cards vs HGX boards vs DGX systems.', 15, {
            covers: 'Item 6.2',
          }),
        ],
      },
      {
        id: 'D',
        title: 'D. Beyond NVIDIA',
        modules: [
          p('amd-instinct', 'AMD Instinct (MI300X, MI355X)', 'Chiplets, large HBM capacity, ROCm, and how AMD accelerators compare for inference.', 25),
          p('google-tpu', 'Google TPUs', 'Systolic arrays, pods and the inter-chip interconnect, and why TPUs suit large-batch serving.', 25),
          p('groq-cerebras', 'Groq and Cerebras', 'SRAM-heavy and wafer-scale designs that trade capacity for very fast decode.', 20),
        ],
      },
    ],
  },
  {
    id: 'finetune',
    title: 'Fine-tuning',
    tagline: 'Every step from dataset to a served model, with runnable notebooks.',
    parts: [
      {
        id: 'A',
        title: 'A. Decide and prepare',
        modules: [
          p('when-to-finetune', 'Fine-tune vs prompt vs RAG', 'A decision diagram with real examples.', 15),
          p('base-model', 'Picking a base model', 'Model cards, licenses, sizes, base vs instruct.', 20),
          p('dataset', 'Building the dataset', 'JSONL formats, cleaning, chat templates, loss masking, train and eval splits.', 30),
        ],
      },
      {
        id: 'B',
        title: 'B. Train',
        modules: [
          p('lora-qlora', 'Full fine-tune vs LoRA vs QLoRA', 'Frozen weights plus low-rank adapters, with a memory calculator per method.', 30),
          p('qlora-handson', 'Hands-on: QLoRA SFT with TRL and PEFT', 'A complete Colab run on a small model, plus the Unsloth variant.', 45),
          p('training-loop', 'Reading a training run', 'Loss curves, learning rate schedules, GPU memory breakdown.', 25),
        ],
      },
      {
        id: 'C',
        title: 'C. Ship',
        modules: [
          p('evaluation', 'Evaluating your model', 'Held-out sets, LLM-as-judge, lm-evaluation-harness.', 25),
          p('merge-quantize-push', 'Merge, quantize, push to the Hub', 'Merging adapters, GGUF and AWQ exports, model cards.', 25),
          p('serve-finetuned', 'Serving your fine-tuned model', 'vLLM, llama.cpp, Ollama, and multi-LoRA serving.', 20),
          p('preference-tuning', 'Preference tuning: DPO and GRPO', 'What changes after SFT, conceptually and in TRL.', 25),
        ],
      },
    ],
  },
  {
    id: 'ddia',
    title: 'Designing Data-Intensive Applications',
    tagline: 'The ideas behind databases and distributed systems, as interactive diagrams in our own words.',
    parts: [
      {
        id: 'A',
        title: 'A. Foundations',
        modules: [
          p('reliability-scalability', 'Reliability, scalability, maintainability', 'Load parameters, latency percentiles, and fan-out.', 20),
          p('data-models', 'Data models and query languages', 'Relational, document, graph, and when each fits.', 25),
          p('storage-engines', 'Storage engines: LSM-trees vs B-trees', 'Animated writes, SSTables, compaction, page splits.', 35),
          p('encoding-evolution', 'Encoding and schema evolution', 'Forward and backward compatibility across services.', 20),
        ],
      },
      {
        id: 'B',
        title: 'B. Distributed data',
        modules: [
          p('replication', 'Replication', 'Leader-follower, multi-leader, leaderless with quorum knobs. Inject failures.', 35),
          p('partitioning', 'Partitioning', 'Hash vs range, consistent hashing, rebalancing, hot spots.', 30),
          p('transactions', 'Transactions and isolation levels', 'An anomaly playground: dirty reads, lost updates, write skew.', 35),
          p('distributed-trouble', 'The trouble with distributed systems', 'Clock skew, partitions, process pauses.', 25),
          p('consensus', 'Consistency and consensus', 'Linearizability and Raft leader election, step by step.', 35),
        ],
      },
      {
        id: 'C',
        title: 'C. Derived data, and bridges to AI',
        modules: [
          p('batch-stream', 'Batch and stream processing', 'MapReduce dataflow, event time vs processing time, windows.', 30),
          p('bridge-kv-cache', 'Bridge: the KV cache as a cache-eviction problem', 'LRU, prefix trees, and admission control applied to LLM serving.', 20),
          p('bridge-serving', 'Bridge: model serving as a distributed system', 'Load balancing, backpressure, and failure handling for GPU fleets.', 20),
          p('bridge-vector-db', 'Bridge: vector databases as storage engines', 'HNSW and IVF indexes through a DDIA lens.', 25),
        ],
      },
    ],
  },
]

export interface ModuleRef extends Module {
  id: string // "track/slug"
  track: Track
  part: Part
}

export const ALL_MODULES: ModuleRef[] = TRACKS.flatMap((track) =>
  track.parts.flatMap((part) => part.modules.map((m) => ({ ...m, id: `${track.id}/${m.slug}`, track, part }))),
)

export function findModule(trackId: string, slug: string): ModuleRef | undefined {
  return ALL_MODULES.find((m) => m.track.id === trackId && m.slug === slug)
}

export function findTrack(trackId: string): Track | undefined {
  return TRACKS.find((t) => t.id === trackId)
}

export function moduleHref(m: { track: Track; slug: string } | ModuleRef): string {
  return `/${m.track.id}/${m.slug}`
}

export function neighbours(id: string): { prev?: ModuleRef; next?: ModuleRef } {
  const i = ALL_MODULES.findIndex((m) => m.id === id)
  const sameTrack = (m?: ModuleRef) => (m && m.track.id === ALL_MODULES[i]?.track.id ? m : undefined)
  return { prev: sameTrack(ALL_MODULES[i - 1]), next: sameTrack(ALL_MODULES[i + 1]) }
}

/**
 * The Core path: the shortest route from zero to a complete picture of how LLMs work and
 * how they are served. Shown on the home page next to Today's lesson.
 */
export const CORE_PATH: string[] = [
  'inference/primer',
  'inference/nn-basics',
  'inference/tokenization',
  'inference/embeddings',
  'inference/attention',
  'inference/transformer-block',
  'inference/mlp-moe',
  'inference/logits-sampling',
  'inference/generation-loop',
  'inference/training-vs-inference',
  'inference/memory-math',
  'inference/prefill',
  'inference/decode',
  'inference/kv-cache',
  'inference/request-lifecycle',
  'inference/parallelism',
]
