import type { LlamaStyleConfig } from './types'

// Values copied from each model's config.json on the Hugging Face Hub.
// Cross-check: the parameter counts computed from these configs (see engines/memory-math)
// match the published sizes (8.03B, 70.55B, 7.24B).
export const MODELS: LlamaStyleConfig[] = [
  {
    id: 'llama-3.1-8b',
    name: 'Llama 3.1 8B',
    hiddenSize: 4096,
    intermediateSize: 14336,
    numLayers: 32,
    numHeads: 32,
    numKvHeads: 8,
    headDim: 128,
    vocabSize: 128256,
    tiedEmbeddings: false,
    maxContext: 131072,
    source: 'https://huggingface.co/unsloth/Meta-Llama-3.1-8B/blob/main/config.json',
    note: 'Mirror of meta-llama/Llama-3.1-8B (gated).',
    verifiedOn: '2026-12-15',
    verified: true,
  },
  {
    id: 'llama-3.1-70b',
    name: 'Llama 3.1 70B',
    hiddenSize: 8192,
    intermediateSize: 28672,
    numLayers: 80,
    numHeads: 64,
    numKvHeads: 8,
    headDim: 128,
    vocabSize: 128256,
    tiedEmbeddings: false,
    maxContext: 131072,
    source: 'https://huggingface.co/unsloth/Meta-Llama-3.1-70B/blob/main/config.json',
    note: 'Mirror of meta-llama/Llama-3.1-70B (gated).',
    verifiedOn: '2026-12-15',
    verified: true,
  },
  {
    id: 'mistral-7b-v0.1',
    name: 'Mistral 7B v0.1',
    hiddenSize: 4096,
    intermediateSize: 14336,
    numLayers: 32,
    numHeads: 32,
    numKvHeads: 8,
    headDim: 128,
    vocabSize: 32000,
    tiedEmbeddings: false,
    maxContext: 32768,
    source: 'https://huggingface.co/mistralai/Mistral-7B-v0.1/blob/main/config.json',
    verifiedOn: '2026-12-15',
    verified: true,
  },
]

export function getModel(id: string): LlamaStyleConfig {
  const m = MODELS.find((x) => x.id === id)
  if (!m) throw new Error(`Unknown model ${id}`)
  return m
}
