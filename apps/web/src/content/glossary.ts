/**
 * Short definitions shown in hover cards (<Term id="...">) and on /glossary.
 * Keep each under ~40 words. `href` points to the lesson that teaches it.
 */
export interface GlossaryTerm {
  id: string
  term: string
  expansion?: string
  short: string
  href?: string
}

export const GLOSSARY: GlossaryTerm[] = [
  { id: 'ttft', term: 'TTFT', expansion: 'Time to first token', short: 'Time from sending a request to receiving the first output token. Includes queue wait and the whole prefill pass.', href: '/inference/latency-metrics' },
  { id: 'tpot', term: 'TPOT', expansion: 'Time per output token', short: 'Average time between output tokens after the first one. Set mostly by decode speed, which is limited by memory bandwidth.', href: '/inference/latency-metrics' },
  { id: 'itl', term: 'ITL', expansion: 'Inter-token latency', short: 'The gap between two consecutive streamed tokens. Its spread (p99) matters more to users than its average.', href: '/inference/latency-metrics' },
  { id: 'goodput', term: 'Goodput', short: 'Requests per second that meet every latency target (for example TTFT and TPOT SLOs). Throughput that misses the targets does not count.', href: '/inference/latency-metrics' },
  { id: 'prefill', term: 'Prefill', short: 'The first forward pass over the whole prompt, all tokens in parallel. Large matrix-matrix multiplies, so it is limited by compute. Sets TTFT.', href: '/inference/prefill' },
  { id: 'decode', term: 'Decode', short: 'Generating output one token per forward pass, reusing the KV cache. Each pass reads all weights for very little math, so it is limited by memory bandwidth.', href: '/inference/decode' },
  { id: 'kv-cache', term: 'KV cache', short: 'The key and value vectors of every past token, for every layer, kept in GPU memory so decode does not recompute them. Grows with context length and batch size.', href: '/inference/kv-cache' },
  { id: 'gqa', term: 'GQA', expansion: 'Grouped-query attention', short: 'Several query heads share one key/value head. Llama 3.1 8B has 32 query heads and 8 KV heads, so its KV cache is 4x smaller than full multi-head attention.', href: '/inference/gqa-mqa-mla' },
  { id: 'mqa', term: 'MQA', expansion: 'Multi-query attention', short: 'All query heads share a single key/value head. The smallest KV cache of the classic variants, with some quality cost.', href: '/inference/gqa-mqa-mla' },
  { id: 'mla', term: 'MLA', expansion: 'Multi-head latent attention', short: 'DeepSeek’s attention variant that caches one compressed latent vector per token instead of full keys and values, then expands it when needed.', href: '/inference/gqa-mqa-mla' },
  { id: 'hbm', term: 'HBM', expansion: 'High-bandwidth memory', short: 'Stacked DRAM packaged next to the GPU die. Holds the weights and KV cache. Its bandwidth (TB/s) caps decode speed.', href: '/hardware/memory-wall' },
  { id: 'sm', term: 'SM', expansion: 'Streaming multiprocessor', short: 'The GPU’s repeated compute unit. Each SM has CUDA cores, Tensor Cores, registers, and shared memory. A large GPU has over a hundred.', href: '/inference/gpu-execution-model' },
  { id: 'tensor-core', term: 'Tensor Core', short: 'A unit inside each SM that multiplies small matrix tiles in one instruction. Where almost all LLM FLOPs happen.', href: '/hardware/cpu-vs-gpu' },
  { id: 'flops', term: 'FLOPs / FLOPS', short: 'FLOPs: a count of floating-point operations (work to do). FLOPS: operations per second (speed of the hardware). A forward pass costs about 2 FLOPs per parameter per token.', href: '/inference/flops-and-bytes' },
  { id: 'arithmetic-intensity', term: 'Arithmetic intensity', short: 'FLOPs performed per byte moved from memory. Low intensity means waiting on memory; high intensity means waiting on compute.', href: '/inference/roofline' },
  { id: 'roofline', term: 'Roofline', short: 'A chart of achievable FLOPS against arithmetic intensity. The slanted part is the memory-bandwidth limit, the flat part is the compute limit.', href: '/inference/roofline' },
  { id: 'bf16', term: 'BF16', expansion: 'bfloat16', short: '16-bit float with the same exponent range as FP32 and fewer mantissa bits. 2 bytes per parameter. The default precision for serving most LLMs.', href: '/inference/number-formats' },
  { id: 'fp8', term: 'FP8', short: '8-bit floating point (E4M3 or E5M2). 1 byte per value. Used for weights, activations, or the KV cache on GPUs that support it.', href: '/inference/number-formats' },
  { id: 'quantization', term: 'Quantization', short: 'Storing weights (or activations, or the KV cache) in fewer bits, with scale factors to map them back. Saves memory and bandwidth at some accuracy cost.', href: '/inference/weight-quantization' },
  { id: 'bpe', term: 'BPE', expansion: 'Byte-pair encoding', short: 'Tokenization by repeatedly merging the most frequent adjacent pair of symbols in training text. The result is a vocabulary of subword pieces.', href: '/inference/tokenization' },
  { id: 'token', term: 'Token', short: 'One unit of text the model reads or writes, usually a word piece. A token ID is its row number in the vocabulary.', href: '/inference/tokenization' },
  { id: 'embedding', term: 'Embedding matrix', short: 'A learned [vocab x d_model] table. Each token ID selects one row, which becomes that token’s first vector.', href: '/inference/embeddings' },
  { id: 'd-model', term: 'd_model', expansion: 'hidden size', short: 'The width of every token vector inside the model (4096 for Llama 3.1 8B). Called hidden_size in config.json.', href: '/inference/memory-math' },
  { id: 'rmsnorm', term: 'RMSNorm', short: 'Rescales a vector by its root-mean-square, then multiplies by a learned scale vector. Used before attention and before the MLP in Llama-style models.', href: '/inference/transformer-block' },
  { id: 'swiglu', term: 'SwiGLU', short: 'The MLP used by Llama-style models: two parallel projections (gate and up), one passed through SiLU, multiplied together, then projected down.', href: '/inference/mlp-moe' },
  { id: 'moe', term: 'MoE', expansion: 'Mixture of Experts', short: 'Replaces one MLP with many expert MLPs and a router that sends each token to a few of them. Fewer FLOPs per token, but all experts must sit in memory.', href: '/inference/mlp-moe' },
  { id: 'residual-stream', term: 'Residual stream', short: 'The running vector for each token that every sublayer reads from and adds its output back into.', href: '/inference/transformer-block' },
  { id: 'logits', term: 'Logits', short: 'One raw score per vocabulary entry, produced by the LM head. Softmax turns them into probabilities for sampling.', href: '/inference/logits-sampling' },
  { id: 'continuous-batching', term: 'Continuous batching', short: 'Adding and removing requests from the running batch at every decode step instead of waiting for a whole batch to finish.', href: '/inference/continuous-batching' },
  { id: 'paged-attention', term: 'PagedAttention', short: 'Storing the KV cache in fixed-size blocks with a block table, like virtual memory pages, so memory is not wasted on fragmentation. Introduced by vLLM.', href: '/inference/paged-attention' },
  { id: 'pcie', term: 'PCIe', short: 'The bus between the CPU and add-in cards such as GPUs. Much slower than HBM or NVLink, so data should cross it as rarely as possible.', href: '/hardware/pcie-data-path' },
  { id: 'nvlink', term: 'NVLink', short: 'NVIDIA’s direct GPU-to-GPU link, far faster than PCIe. NVSwitch chips connect many GPUs so each can talk to any other at full speed.', href: '/hardware/nvlink-nvswitch' },
  { id: 'rdma', term: 'RDMA', expansion: 'Remote direct memory access', short: 'A network card reading or writing another machine’s memory without involving either CPU. Used by InfiniBand and RoCE between GPU servers.', href: '/hardware/infiniband-rdma' },
  { id: 'mig', term: 'MIG', expansion: 'Multi-Instance GPU', short: 'Hardware partitioning of one NVIDIA GPU into isolated slices, each with its own compute and memory.', href: '/hardware/mig-streams-mps' },
  { id: 'tensor-parallel', term: 'Tensor parallelism', short: 'Splitting each layer’s weight matrices across GPUs. GPUs exchange partial results (all-reduce) after attention and after the MLP in every layer.', href: '/inference/parallelism' },
  { id: 'neuron', term: 'Neuron', short: 'Multiplies each input by a weight, adds them up with a bias, and passes the sum through an activation function. A layer of neurons is one matrix multiply.', href: '/inference/nn-basics' },
  { id: 'activation-function', term: 'Activation function', short: 'A nonlinear function applied after a layer (ReLU, GELU, SiLU). Without it, stacked layers collapse into a single linear layer.', href: '/inference/nn-basics' },
  { id: 'relu', term: 'ReLU', expansion: 'Rectified linear unit', short: 'max(0, z): passes positive values, zeroes negative ones. The simplest common activation function.', href: '/inference/nn-basics' },
  { id: 'backprop', term: 'Backpropagation', short: 'Applying the chain rule from the loss back through the network to get the gradient of the loss with respect to every weight. Only used in training.', href: '/inference/nn-basics' },
  { id: 'gradient-descent', term: 'Gradient descent', short: 'Updating each weight a small step against its gradient so the loss goes down. The learning rate sets the step size.', href: '/inference/nn-basics' },
  { id: 'parameters', term: 'Parameters', short: 'All learned numbers in a model: weights and biases (and norm scales). "8B" means about 8 billion of them.', href: '/inference/memory-math' },
]

export const GLOSSARY_BY_ID: Record<string, GlossaryTerm> = Object.fromEntries(GLOSSARY.map((t) => [t.id, t]))
