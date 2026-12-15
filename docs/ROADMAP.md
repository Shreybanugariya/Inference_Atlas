# Inference Atlas: roadmap

One module per session where possible. Each module is one page that follows the lesson
template in `AGENTS.md`. Status values: `todo`, `next`, `in progress`, `done`, `blocked`.
Exactly one item in the build queue is `next`.

## The journey from prompt to output (corrected cycle)

The owner's first draft, "Prompt -> Tokenizer -> Embedding -> Model Processing -> Output",
is right in outline but misses the loop. An LLM produces **one token per pass** and feeds
it back in.

```
 1. Prompt text            "Why is the sky blue?"
 2. Chat template          <|begin_of_text|><|start_header_id|>user<|end_header_id|>...
 3. Tokenizer (BPE)        text -> token IDs  [10445, 374, 279, 13180, 6437, 30]
                           (user text only, GPT-4 cl100k IDs, verified with gpt-tokenizer;
                           template special tokens add more IDs). NOT a neural network.
 4. Embedding lookup       ID -> row of the embedding matrix (vocab x d_model)
 5. Transformer blocks     repeated N times (32 for Llama 3.1 8B):
      a. RMSNorm
      b. Self-attention    Q, K, V projections; RoPE; scores; softmax; weighted sum;
                           K and V are saved to the KV cache
      c. Residual add
      d. RMSNorm
      e. MLP / MoE         SwiGLU: gate, up, down projections
      f. Residual add
 6. Final norm + LM head   last position's vector x unembedding -> one logit per vocab entry
 7. Sampling               softmax, temperature, top-k / top-p -> ONE token ID
 8. Detokenize + stream    ID -> text piece, sent to the screen
 9. Loop                   feed the new token back to step 4 (that token only), reuse the
                           KV cache, until an end token or the max length
```

Steps 3-7 on the whole prompt at once are **prefill** (compute-bound, sets time to first
token). Each pass of step 9 is a **decode** step (memory-bandwidth-bound, sets tokens per
second). Large learned weight matrices are used in steps 4, 5b, 5e, and 6; the norms also
have small learned scale vectors. The tokenizer and sampler have no learned weights.

The `/journey` page (done) draws this as an IKEA-style guide with real shapes for
Llama 3.1 8B and a prefill / decode toggle. Later: a hardware overlay (where each step runs).

## Phase 0: foundation (done)

| ID | Item | Status |
|----|------|--------|
| 0.1 | pnpm workspace, Vite + React + TS + Tailwind v4 + MDX + KaTeX + Shiki, ESLint, Prettier, Vitest, Playwright | done |
| 0.2 | `content/curriculum.ts` registry, sidebar, `/:track` and `/:track/:slug` routes | done |
| 0.3 | Lesson components: `PipelineMap`, `ShapeTag`, `RangeKnob`, `SelectKnob`, `Calculator`, `Callout`, `NumbersTable`, `Quiz`, `ExplainBack`, `Sources`, `MarkComplete` | done |
| 0.4 | `StepPlayer` (play, step, scrub, speed, caption, keyboard, reduced motion) | done |
| 0.5 | Progress store behind `ProgressRepository`, localStorage backend, streaks, heatmap, JSON export/import, Today page | done |
| 0.6 | `lib/colors.ts` concept colors, dark theme | done |
| 0.7 | `data/models.ts` (Llama 3.1 8B, 70B, Mistral 7B, verified against config.json) and `data/hardware.ts` schema | done |
| 0.8 | First real module: `inference/memory-math` with engine, 10 hand-checked tests, two vizzes | done |
| 0.9 | `/journey` page, 9 panels, prefill/decode toggle, walkthrough | done |
| 0.10 | Deploy: `vercel.json`, `render.yaml`, `Dockerfile` + `deploy/nginx.conf` | done |
| 0.11 | Unverified badge component for `verified: false` data values | todo (build with the first module that uses `data/hardware.ts`) |

## Build queue

Inference Engineering is the main track and is taught in depth. Hardware lessons are slotted
in where an inference lesson needs them. Fine-tuning and DDIA come after the inference core.

| # | Module | Status |
|---|--------|--------|
| 1 | inference/memory-math | done |
| 2 | inference/tokenization | next |
| 3 | inference/embeddings | todo |
| 4 | inference/positions-rope | todo |
| 5 | inference/attention | todo |
| 6 | inference/transformer-block | todo |
| 7 | inference/mlp-moe | todo |
| 8 | inference/logits-sampling | todo |
| 9 | inference/flops-and-bytes | todo |
| 10 | hardware/cpu-vs-gpu | todo |
| 11 | hardware/memory-wall | todo |
| 12 | inference/roofline | todo |
| 13 | inference/prefill | todo |
| 14 | inference/decode | todo |
| 15 | inference/latency-metrics | todo |
| 16 | inference/request-lifecycle | todo |
| 17 | inference/kv-cache | todo |
| 18 | inference/gqa-mqa-mla | todo |
| 19 | inference/paged-attention | todo |
| 20 | inference/prefix-caching | todo |
| 21 | inference/continuous-batching | todo |
| 22 | inference/scheduling-chunked-prefill | todo |
| 23 | hardware/pcie-data-path | todo |
| 24 | inference/kv-offload-quant | todo |
| 25 | inference/gpu-execution-model | todo |
| 26 | inference/matmul-tiling | todo |
| 27 | inference/flash-attention | todo |
| 28 | inference/fusion-cuda-graphs | todo |
| 29 | inference/number-formats | todo |
| 30 | inference/weight-quantization | todo |
| 31 | inference/activation-quantization | todo |
| 32 | inference/speculative-decoding | todo |
| 33 | inference/medusa-eagle | todo |
| 34 | inference/structured-output | todo |
| 35 | inference/why-multi-gpu | todo |
| 36 | inference/parallelism | todo |
| 37 | inference/collectives | todo |
| 38 | hardware/nvlink-nvswitch | todo |
| 39 | hardware/infiniband-rdma | todo |
| 40 | hardware/gpu-generations | todo |
| 41 | hardware/what-is-h100 | todo |
| 42 | inference/disaggregated-serving | todo |
| 43 | inference/moe-inference | todo |
| 44 | inference/long-context | todo |
| 45 | inference/multi-lora-serving | todo |
| 46 | inference/serving-engines | todo |
| 47 | hardware/apple-silicon | todo |
| 48 | hardware/grace-hopper | todo |
| 49 | hardware/unified-memory-compare | todo |
| 50 | inference/local-inference | todo |
| 51 | hardware/mig-streams-mps | todo |
| 52 | inference/benchmarking | todo |
| 53 | inference/slos-capacity | todo |
| 54 | inference/cost-per-token | todo |
| 55 | inference/observability | todo |
| 56 | inference/triton-intro | todo |
| 57 | inference/distillation-pruning | todo |
| 58+ | Fine-tuning track, then DDIA track (see below) | todo |

## Inference module specs

Each spec lists the main visualization, what it must teach, and the engine to build.
"Owner item N" refers to the owner's original list of questions.

### A. The big picture
- **memory-math** (done). Param count from config.json, bytes per dtype, KV per token,
  memory planner. Engine: `engines/memory-math`.
- **request-lifecycle** (owner item 1, system view). Viz: a request animated through API
  gateway, tokenizer, queue, scheduler, batcher, GPU, detokenizer, SSE stream, with a time
  bar showing where milliseconds go. Teaches queueing vs compute time, why TTFT includes
  queue wait. Engine: simple discrete-event timeline.

### B. Text to vectors
- **tokenization** (owner item 9). Viz: type text, see BPE tokens live (`gpt-tokenizer`,
  o200k and cl100k) with IDs and colors; compare a character-level baseline; step through
  BPE merges on a tiny corpus (engine implements BPE training on 3 sentences). Show chat
  template wrapping and special tokens. Teaches why "strawberry" letter counting is hard,
  why Hindi/Gujarati and code cost more tokens, token count vs cost. Code:
  `AutoTokenizer.from_pretrained`, `encode`, `decode`, `apply_chat_template` with output.
- **embeddings** (owner item 10). Viz: token ID highlights a row in a [vocab x d_model]
  grid, the row becomes a vector bar chart; matrix size in MB for real models (from
  memory-math); 2D projection of ~200 word embeddings (precomputed JSON from GPT-2, PCA),
  projector-style hover. Teaches lookup is indexing (equivalent to one-hot times matrix),
  weight tying, why embeddings cluster by meaning.
- **positions-rope**. Viz: pairs of dimensions as 2D vectors rotating by position at
  different frequencies; dot product of q at position m and k at position n depends only
  on m - n. Engine: RoPE on small vectors, tested for the relative-position property.

### C. Inside the model
- **attention**. Viz (transformer-explainer style): 6 tokens, d=8 toy numbers, Q/K/V
  matrices, QK^T score heatmap, scaling, causal mask, softmax rows, weighted sum, multi-head
  split and concat. Hover any cell to see its dot product. Engine: exact toy attention with
  tests. Optional: real GPT-2 attention patterns precomputed.
- **transformer-block**. Viz: residual stream as a conveyor belt; RMSNorm, attention, add,
  RMSNorm, MLP, add, with Llama 3.1 8B shapes on every arrow; pre-norm vs post-norm toggle.
- **mlp-moe**. Viz: SwiGLU gate x up -> down with shapes; MoE router scoring 8 experts,
  top-2 selection per token, load per expert bar; active vs total parameters (memory still
  holds all experts).
- **logits-sampling**. Viz: top-20 next-token probabilities; temperature, top-k, top-p,
  min-p sliders reshape the distribution live; seeded draws. Teaches greedy vs sampling,
  why temperature 0 is not always deterministic on GPUs (batch-dependent kernels).

### D. Performance fundamentals
- **flops-and-bytes**. 2 FLOPs per parameter per token, attention FLOPs growing with
  context, bytes read per decode step. Calculator for any model in `data/models.ts`.
  Engine extends memory-math.
- **roofline**. Interactive roofline chart (d3): x = arithmetic intensity, y = achievable
  FLOPS; drag a point; hardware ceilings from `data/hardware.ts` (verified specs only).
  Builds the shared `RooflineChart` used by prefill, decode, flash-attention.
- **prefill** (owner item 4). Viz: paste a 10,000-word document; tokens become a [T x d]
  matrix; tiles flow into a grid of Tensor Cores; knob for number of Tensor Cores / FLOPS
  -> TTFT estimate; point on the roofline in the compute-bound region. Engine: FLOPs for
  prefill, TTFT = FLOPs / (peak x MFU), MFU as an illustrative knob.
- **decode**. Viz: each step streams all weights from HBM for one token; batch size slider
  moves the roofline point right; tokens/s per user vs total throughput chart. Engine:
  time per step = max(bytes / bandwidth, FLOPs / compute).
- **latency-metrics**. TTFT, TPOT, ITL, E2E latency, throughput, goodput; a simulated
  request trace with p50/p90/p99 markers.

### E. The KV cache
- **kv-cache** (owner item 8). Viz: attention during decode with and without a cache
  (recompute count grows quadratically without); cache grows per token per layer; GPU
  memory bar weights | KV | free with a quantization toggle that shrinks only weights.
  Reuses memory-math engine.
- **gqa-mqa-mla** (owner item 8.1). Viz: same model with MHA, MQA, GQA (groups of 4), and
  MLA side by side; heads drawn as columns sharing K/V; bytes per token and max context on
  an 80 GB budget for each. MLA: show the compressed latent being cached and up-projected.
  Verify DeepSeek-V2/V3 MLA dimensions from their config.json before use.
- **paged-attention**. Viz: contiguous allocation with fragmentation vs fixed-size blocks
  with a block table; requests of random lengths arriving; waste percentage live.
- **prefix-caching**. Viz: radix tree of shared prompts; cache hits light up; cost saved.
- **kv-offload-quant**. FP8 KV; offload tiers HBM -> CPU RAM -> SSD with bandwidth per hop.

### F. GPU kernels
- **gpu-execution-model**. Grid, blocks, warps mapped onto SMs; occupancy slider.
- **matmul-tiling**. GEMM vs GEMV visual; tiles loaded to shared memory, Tensor Core MMA.
- **flash-attention**. Naive attention writes T x T scores to HBM; FlashAttention tiles and
  keeps them on-chip; online softmax step by step (engine verifies it equals naive softmax).
- **fusion-cuda-graphs**. Kernel launch timeline before and after fusion and CUDA graphs.
- **triton-intro**. Notebook: fused softmax and tiled matmul with timings.

### G. Making models smaller
- **number-formats**. Bit layouts for FP32, BF16, FP16, FP8 E4M3/E5M2, INT8, INT4, FP4;
  number line with representable values; error when rounding real weights.
- **weight-quantization**. Per-tensor vs per-channel vs per-group scales; outliers;
  GPTQ, AWQ, SmoothQuant intuition; accuracy vs size chart from cited papers only.
- **activation-quantization**. W8A8 and FP8: when compute gets faster vs only memory.
- **distillation-pruning**. Brief, with what speeds up on real hardware (2:4 sparsity).

### H. Decoding faster
- **speculative-decoding**. Draft proposes k tokens; target verifies in one pass;
  accept/reject animation; expected speedup vs acceptance rate calculator.
- **medusa-eagle**. Extra heads / feature-level drafting; tree attention diagram.
- **structured-output**. Grammar mask over the logits bar chart.

### I. Serving systems
- **continuous-batching**. Static vs continuous batches on a timeline; GPU utilization.
- **scheduling-chunked-prefill**. Prefill chunks interleaved with decode; TTFT vs TPOT
  trade-off slider.
- **disaggregated-serving**. Prefill pool and decode pool; KV transfer over NVLink/RDMA.
- **multi-lora-serving**, **moe-inference**, **long-context**, **serving-engines**,
  **local-inference**: specs to be expanded when each becomes `next`.

### J. Scaling across GPUs (owner item 5)
- **why-multi-gpu**. Calculator: weights + KV vs HBM; what does not fit and why.
- **parallelism**. Toggle tensor / pipeline / expert / context parallel; activations
  crossing GPUs after attention and MLP (all-reduce) in TP; bubbles in PP; all-to-all in
  EP. Training toggle adds gradient all-reduce (data parallel). Inference exchanges
  activations only.
- **collectives**. Ring all-reduce chunk by chunk; time = data / bandwidth formulas.

### K. Production
- **benchmarking**, **slos-capacity**, **cost-per-token**, **observability**: calculators
  and simulated dashboards; specs expanded when `next`.

## Hardware module specs

- **cpu-vs-gpu** (owner item 2): CPU die vs GPU die, a matmul animated on each.
- **pcie-data-path** (owner item 2): disk -> RAM -> PCIe -> HBM -> registers with bandwidth
  per hop; model load time by PCIe generation and lanes.
- **memory-wall** (owner item 2.1): compute vs bandwidth growth over generations; memory
  hierarchy pyramid; ALUs idling.
- **apple-silicon**, **grace-hopper**, **unified-memory-compare** (owner item 3): shared
  layout per system: physical design, memory pool, bandwidth, main superpower.
- **nvlink-nvswitch** (owner items 6, 6.1): HGX board topology, NVSwitch wiring, NVL72.
- **gpu-generations** (owner item 6): Hopper, Blackwell (NVLink 5), Rubin (NVLink 6).
  Verify every number against NVIDIA sources in the session that builds it.
- **infiniband-rdma** (owner item 6.2): TCP path vs RDMA vs GPUDirect RDMA; scale-up vs
  scale-out.
- **what-is-h100** (owner item 6.2): chip vs SXM/PCIe card vs HGX board vs DGX system.
- **mig-streams-mps** (owner item 7): MIG slices vs streams/MPS time sharing timeline.

## Fine-tuning track (after the inference core)

when-to-finetune, base-model, dataset, lora-qlora, qlora-handson (Colab notebook with TRL +
PEFT, plus Unsloth), training-loop, evaluation, merge-quantize-push, serve-finetuned,
preference-tuning. Each step shows goal, input, output, code, common errors, sources.
Sources to verify: Hugging Face PEFT and TRL docs, Unsloth repo, LoRA (arXiv 2106.09685),
QLoRA (arXiv 2305.14314).

## DDIA track

reliability-scalability, data-models, storage-engines, encoding-evolution, replication,
partitioning, transactions, distributed-trouble, consensus, batch-stream, plus bridges to
AI (KV cache as cache eviction, model serving as a distributed system, vector databases).
Interactive node diagrams with `@xyflow/react`, failures you can inject. Own words only.

## Phase B: Node backend (when the owner wants accounts or cross-device sync)

- `apps/api`: Node + Fastify + TypeScript, Postgres (Render Postgres or Neon), Drizzle ORM.
- Auth: GitHub OAuth or email magic link, httpOnly session cookie.
- Endpoints: `GET /me`, `GET /progress`, `PUT /progress` (whole document, last-write-wins
  on `updatedAt`), `POST /quiz-attempts`, `GET /quiz-attempts?moduleId=`.
- Web: `lib/progress/apiRepository.ts` implementing `ProgressRepository`; on first login,
  merge local progress into the server copy.
- Deploy: second service in `render.yaml` (web service) or Vercel functions; CORS limited
  to the site origin.

## Phase C: daily learning and polish

Spaced repetition (SM-2 lite) over stored quiz answers; learning paths as a metro map;
Cmd+K search and glossary hover cards (TTFT, TPOT, HBM, SM, FLOPs, arithmetic intensity);
explain-back journal export; OG images; 3D embedding projector.

## Open questions for the owner

1. Site name and domain (placeholder: "Inference Atlas").
2. Visual style: dark "lab" look is the default now. Keep it, or add a light theme?
3. Fine-tuning hands-on: local GPU, or Colab/cloud only?
4. OK for some pages to download a small model on click (about 100-250 MB) for real
   activations? Default: yes, on click only, with a size warning.
5. DDIA: 1st or 2nd edition chapter structure?
6. When is cross-device sync needed (triggers Phase B)?

## Decision log

| Date | Decision | Reason | By |
|------|----------|--------|----|
| 2026-12-15 | MDX lessons, SVG + motion vizzes, r3f only where 3D adds meaning | Prose and viz in one file | Amp, Claude |
| 2026-12-15 | Pure, unit-tested engines separate from views | Numbers must be correct and reusable | Claude |
| 2026-12-15 | Journey hub built in Phase 0 | Every module plugs into one map | Amp, Claude |
| 2026-12-15 | Switched from Next.js to Vite + React SPA in a pnpm workspace | Owner asked for React with a possible separate Node backend; static build deploys to Vercel, Render, nginx | Claude |
| 2026-12-15 | Progress behind a `ProgressRepository` interface | Swap localStorage for the Node API without touching UI | Claude |
| 2026-12-15 | Inference Engineering is the main track, expanded to 46 modules in 11 parts | Owner wants inference in depth | Claude |
| 2026-12-15 | Shiki and KaTeX run at build time inside MDX | No runtime highlighting cost | Claude |
| 2026-12-15 | Units: weights in GB (1e9), KV per token in KiB, callout explains GiB | Matches how model sizes are quoted | Claude |

## Session log

- 2026-12-15, Amp: Created the first AGENTS.md, CLAUDE.md, and roadmap (Next.js plan).
- 2026-12-15, Claude: Review pass on both files (engines, content rules, statuses).
- 2026-12-15, Claude: Owner switched to React + future Node backend and asked for deep
  inference coverage. Rebuilt as Vite + React 19 + TS + Tailwind v4 + React Router 7 in a
  pnpm workspace. Phase 0 done: shell, registry (4 tracks, inference expanded to 46
  modules), lesson components, StepPlayer, progress store with repository interface,
  streak heatmap, journey page, deploy configs. First lesson `inference/memory-math` is
  ready (engine + 10 tests, param walkthrough, memory planner). Model configs verified
  against Hugging Face config.json; all lesson links checked. lint, typecheck, 15 unit
  tests, build, and 20 Playwright tests (desktop + 375px) pass. Next: tokenization.
