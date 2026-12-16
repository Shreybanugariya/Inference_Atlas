/** Every fact on the site carries where it came from and when someone last checked it. */
export interface Sourced {
  source: string
  verifiedOn: string // YYYY-MM-DD
  verified: boolean
  note?: string
}

/** Llama-style decoder: RMSNorm, GQA attention without bias, SwiGLU MLP. */
export interface LlamaStyleConfig extends Sourced {
  id: string
  name: string
  hiddenSize: number // d_model
  intermediateSize: number // d_ff
  numLayers: number
  numHeads: number
  numKvHeads: number
  headDim: number
  vocabSize: number
  tiedEmbeddings: boolean
  maxContext: number
}

export interface HardwareSpec extends Sourced {
  id: string
  name: string
  memoryGB: number
  memoryBandwidthTBs: number
  /** As NVIDIA's table quotes it: with 2:4 structured sparsity. Dense is half. */
  bf16TflopsSparse: number
  fp8TflopsSparse: number
  nvlinkGBs?: number
  /** One direction. NVIDIA's tables add both directions together (e.g. 128 GB/s for Gen5 x16). */
  pcieGBsPerDirection?: number
}
