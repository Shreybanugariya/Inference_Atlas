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

## Phase 0.5: UI and interactivity pass (done)

| Item | Status |
|------|--------|
| Light / dark / system theme (palette inversion, no-flash script) | done |
| Sidebar track switcher, "soon" tags, hide-planned toggle | done |
| Pipeline strip wraps instead of scrolling | done |
| Home: hero illustration, today + continue, due-for-review card, stats + 26-week heatmap | done |
| Spaced repetition (Leitner) and `/review` page | done |
| Lesson: sticky table of contents, reading progress, section ticks, quiz count | done |
| Lesson footer: previous/next cards, track progress and time left | done |
| Glossary (35 terms), `<Term>` hover cards, `/glossary`, Cmd/Ctrl+K and `/` search | done |
| Logo, favicon, link-preview image (`public/og.png`) | done |
| Journey: type your own prompt (real cl100k tokens), model picker, links only to ready lessons, Loop panel highlighted | done |
| `Predict` (guess, then reveal) component; three predictions in memory-math | done |
| Shared "your setup" (`lib/workbench.ts`) across journey and memory-math | done |
| Explain-back key-point checklist | done |

## Phase 0.6: review fixes and guided journey (done)

| Item | Status |
|------|--------|
| Guided journey (bbycroft-style): schematic + chapter list + narrative with Continue/Skip on the left, animated canvas on the right; 11 chapters | done |
| Prefill and decode animation driven by `engines/journey-tour` frames (StepPlayer), KV cache filling per layer, attention reads highlighted | done |
| Hardware overlay: HBM capacity bar, bytes per pass, SM activity, ideal time and bound, GPU picker (H100 SXM, H200 SXM) | done |
| `data/hardware.ts` with verified H100 SXM and H200 SXM specs; `SourcedValue` + unverified badge | done |
| Part ids match titles (test enforces); roadmap headings renumbered | done |
| Predict answers and lesson numbers from `engines/memory-math/lessonNumbers.ts` | done |
| Leitner promotes only when due; early right answers change nothing; wrong resets | done |
| Setup store moved into `ProgressData.setup`, validated (unknown model id falls back) | done |
| Phone: compact three-step hero, collapsible "On this page", tour canvas scrolls sideways | done |
| Hero overlaps fixed; planned lessons hidden by default with "+N coming soon" | done |
| First visit hides stats and review; review page offers "Practise a lesson" | done |
| Warm cream light theme (in the spirit of learn-arduino) | done |
| `notebooks/` with `inference_memory_math.ipynb` and a Colab link from the lesson | done |

## Phase 0.7: review round 3 (done)

| Item | Status |
|------|--------|
| FLOPs = 2 x matmul parameters (embedding lookup excluded); tests updated (8B decode 15.01 GFLOPs, 1k-token prefill 15.17 ms on H100) | done |
| PCIe stored per direction (`pcieGBsPerDirection: 64`); datasheet's 128 GB/s is both directions | done |
| `kvShrinkFromWeightQuant` computed from two memory plans (BF16 vs INT4 weights) | done |
| Tour: canvas first on phones and scrolled into view on Continue; story text above a collapsible map on desktop | done |
| Tour canvas: 6 prompt columns, slots for upcoming output tokens, KV panel placed right after the grid | done |
| Hardware overlay on automatically from "On the hardware" onward (user toggle overrides) | done |
| Journey intro copy updated for the guided tour | done |
| `inference/nn-basics` lesson: engine + 11 tests, 4 vizzes, 3 predictions, quiz, notebook | done |
| Delete the legacy setup migration in `lib/workbench.ts` | todo after 2027-01-31 |

## Interactivity backlog (needs engines that do not exist yet)

| Item | Build it with | Notes |
|------|---------------|-------|
| GPU picker sandbox: model + GPU + traffic -> memory, TTFT, tokens/s, cost per 1M tokens | after decode, prefill, roofline, cost-per-token | Needs verified GPU specs in `data/hardware.ts` and the prefill/decode engines. Page `/sandbox`. |
| "Break it" mode: push a setup until OOM, missed SLO, or queue overflow, and show what broke | memory-math (OOM, partly there), latency-metrics, continuous-batching | Shared `BreakIt` wrapper around any engine with failure thresholds. |
| On-call scenarios per lesson: symptom -> choose a fix -> simulated result | after continuous-batching and scheduling | Needs a small discrete-event serving simulator (`engines/serving-sim`). |
| Live mini model: tiny GPT-2 in the browser, hover real attention weights and logits | attention, logits-sampling | `@huggingface/transformers`, load on click with a size warning. |
| Batch-size slider on the journey hardware overlay (shows decode turning compute-bound) | with decode lesson | Engine already supports it via `passCost`; needs batch in frames. |
| Learn-arduino style lesson layout (big visual + tabbed Overview / Numbers / Code / Quiz) | when 3+ lessons exist | Try on one lesson first; keep the scroll layout as fallback. |

## Build queue

Inference Engineering is the main track and is taught in depth. Hardware lessons are slotted
in where an inference lesson needs them. Fine-tuning and DDIA come after the inference core.

| # | Module | Status |
|---|--------|--------|
| 1 | inference/memory-math | done |
| 1a | inference/nn-basics | done |
| 1b | inference/training-vs-inference | next |
| 2 | inference/tokenization | todo |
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
| 20a | inference/kv-eviction | todo |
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
| 45a | inference/kv-aware-routing | todo |
| 45b | inference/model-loading | todo |
| 46 | inference/serving-engines | todo |
| 46a | inference/reasoning-models | todo |
| 46b | inference/multimodal-inference | todo |
| 46c | inference/offline-batch-inference | todo |
| 46d | inference/rag-serving | todo |
| 47 | hardware/apple-silicon | todo |
| 48 | hardware/grace-hopper | todo |
| 49 | hardware/unified-memory-compare | todo |
| 50 | inference/local-inference | todo |
| 51 | hardware/mig-streams-mps | todo |
| 51a | hardware/amd-instinct | todo |
| 51b | hardware/google-tpu | todo |
| 51c | hardware/groq-cerebras | todo |
| 52 | inference/benchmarking | todo |
| 53 | inference/slos-capacity | todo |
| 54 | inference/cost-per-token | todo |
| 55 | inference/observability | todo |
| 56 | inference/triton-intro | todo |
| 57 | inference/distillation-pruning | todo |
| 58+ | Fine-tuning track, then DDIA track (see below) | todo |

## Inference module specs

### Start here: neural network foundations
- **nn-basics** (answers "where do neural networks come into play"). Viz 1: one neuron,
  inputs x weights + bias -> activation, with sliders. Viz 2: a layer of neurons is one
  matrix multiply (draw the weight matrix, highlight a row per neuron). Viz 3: stack two
  layers, show why the activation function matters (without it, two layers collapse into
  one matrix). Viz 4: backprop at a glance on a 2-2-1 network, one gradient step. Close by
  mapping each part to the LLM: embedding = lookup into a weight matrix, attention and MLP
  projections = layers, LM head = final layer. Engine: tiny MLP forward and backward,
  tested against hand-computed gradients.
- **training-vs-inference**. Viz: memory bars per parameter: BF16 inference 2 bytes vs
  mixed-precision Adam training 16 bytes (BF16/FP16 weights 2, gradients 2, FP32 master
  weights 4, Adam first and second moments 4 + 4), plus stored activations that grow with
  batch and sequence length. Forward-only vs forward + backward FLOPs (about 2N vs 6N per
  token). Source: ZeRO paper (arXiv 1910.02054) for the 16-bytes breakdown; verify.
  Note: the owner's draft said "about 4x"; the standard figure is 8x before activations.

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
- **kv-eviction**. Viz: a full cache deciding what to drop. Sliding window (drop oldest)
  vs StreamingLLM (keep the first few "attention sink" tokens plus a recent window) vs H2O
  (keep heavy hitters by accumulated attention). Show attention mass piling onto token 0.
  Sources to verify: StreamingLLM (arXiv 2309.17453), H2O (arXiv 2306.14048).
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
- **kv-aware-routing**. Viz: several replicas with their KV cache contents; a router that
  is round-robin vs least-loaded vs prefix-aware; cache hit rate and TTFT per policy.
  Autoscaling on queue depth vs KV utilization; cold start timeline (pull image, load
  weights, warm up). Mention llm-d and NVIDIA Dynamo; verify their current features.
- **model-loading**. Viz: load pipeline disk -> page cache -> pinned memory -> PCIe -> HBM;
  pickle vs safetensors (zero-copy, no code execution), mmap, sharding, parallel download;
  load time calculator. Verify real timings from sources before quoting any.
- **multi-lora-serving**, **moe-inference**, **long-context**, **serving-engines**,
  **local-inference**: specs to be expanded when each becomes `next`.

### J. Workloads
- **reasoning-models**. Calculator: same question with 300 vs 8,000 output tokens; decode
  time and KV growth dominate; cost split input vs output tokens; effort budgets.
- **multimodal-inference**. Viz: image -> patches -> vision encoder -> image tokens joining
  the text sequence; prefill FLOPs and KV for one image vs a page of text. Use a real
  model's config (verify patch size and tokens per image).
- **offline-batch-inference**. Same model, latency-free: max batch, throughput per GPU,
  cost per 1M tokens vs online serving.
- **rag-serving**. Request timeline: embed query -> vector search -> rerank -> LLM prefill
  with retrieved chunks; latency budget per stage; context length effect on TTFT.

### K. Scaling across GPUs (owner item 5)
- **why-multi-gpu**. Calculator: weights + KV vs HBM; what does not fit and why.
- **parallelism**. Toggle tensor / pipeline / expert / context parallel; activations
  crossing GPUs after attention and MLP (all-reduce) in TP; bubbles in PP; all-to-all in
  EP. Training toggle adds gradient all-reduce (data parallel). Inference exchanges
  activations only.
- **collectives**. Ring all-reduce chunk by chunk; time = data / bandwidth formulas.

### L. Production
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
- **amd-instinct**, **google-tpu**, **groq-cerebras**: same comparison layout as the
  unified-memory lessons (design, memory, bandwidth, superpower, software stack). Every
  spec from vendor sources, checked in the session that builds it.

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
| 2026-12-15 | Light theme by inverting Tailwind scales under `:root[data-theme=light]` | One set of dark-first classes; no `dark:` variants to maintain | Claude |
| 2026-12-15 | Leitner boxes (1, 2, 4, 7, 15, 30 days) for spaced repetition | Simple, deterministic, testable; SM-2 can replace it later | Claude |
| 2026-12-15 | Quizzes live in `<slug>.quiz.ts` | Review page needs every question outside the MDX | Claude |
| 2026-12-15 | Shared `workbench` store for setup choices | Numbers flow between lessons | Claude |
| 2026-12-15 | Journey tokenizer is GPT-4 cl100k, labelled as such | Real IDs in the browser at about 1 MB; Llama 3 tokenizer would need a model download | Claude |
| 2026-12-15 | Added foundations (nn-basics, training-vs-inference), workloads, routing, model loading, KV eviction, non-NVIDIA hardware | Owner review found gaps | Claude |
| 2026-12-16 | Journey defaults to a guided tour (split view) with the nine panels as a second tab | Owner wants bbycroft-style interactivity on the page they show people | Claude |
| 2026-12-16 | Journey costs use ideal efficiency: FLOPs = 2N per token, peak = dense BF16, time = max(compute, memory) | Teaches the bound clearly; simplifications labelled in the UI | Claude |
| 2026-12-16 | User setup lives in ProgressData; theme and hide-planned stay device-local | Setup is user data and must sync with the future API | Claude |
| 2026-12-16 | Forward FLOPs count matmul parameters only (no embedding table) | The embedding is a lookup; counting it overstated prefill time by about 7% for 8B | Claude |
| 2026-12-16 | Link bandwidths stored per direction | Vendor tables add both directions; load-time math needs one way | Claude |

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
- 2026-12-15, Claude: UI and interactivity pass from the owner's review: light theme,
  track switcher, soon tags, wrapping pipeline strip, new Home (hero, review card, stats,
  heatmap), Leitner review page, lesson TOC with reading progress, prev/next cards, 35-term
  glossary with hover cards, Ctrl+K search, logo and OG image, journey with your own prompt
  and model picker, Predict component, shared setup store, explain-back checklist. Added
  12 modules (foundations, workloads, routing, model loading, KV eviction, AMD/TPU/Groq).
  25 unit tests and 36 Playwright tests pass. Deferred to the interactivity backlog: GPU
  picker sandbox, break-it mode, on-call scenarios, live GPT-2. Next: inference/nn-basics.
- 2026-12-16, Claude: Owner review round 2. Guided journey with schematic, chapters,
  prefill/decode animation, and hardware overlay (new `engines/journey-tour`, tested:
  Llama 3.1 8B decode on H100 SXM is memory-bound at about 4.8 ms per token). Verified
  H100/H200 specs, SourcedValue badge, notebooks folder. Fixed part ids, engine-driven
  lesson numbers, due-only Leitner, setup store through progress layer with validation,
  phone hero and TOC, first-visit home, review practice, cream light theme. 40 unit and 40
  Playwright tests pass. The learn-arduino site is blocked by the org's browser policy, so
  its style was inferred from its page text. Next: inference/nn-basics.
- 2026-12-16, Claude: Review round 3 fixes (FLOPs exclude embedding, PCIe per direction,
  real KV shrink computation, migration flagged for deletion), tour layout (canvas first
  on phones, story above the map on desktop, wider grid, hardware overlay auto-on). Wrote
  `inference/nn-basics`: neuron playground, layer-as-matmul stepper, activation plot, and a
  backprop stepper on a 2-2-1 network (loss 0.72 -> 0.0022, hand-checked). 52 unit and 42
  Playwright tests pass. GitHub repo is public and matches local; Claude still has no push
  access. Next: inference/training-vs-inference.
