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
  memoryGB?: number
  memoryBandwidthTBs?: number
  denseBf16Tflops?: number
}
