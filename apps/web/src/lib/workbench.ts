import { useMemo } from 'react'
import { MODELS } from '@/data/models'
import type { Dtype } from '@/engines/memory-math'
import { progress, useProgress } from './progress/store'

/**
 * "Your setup": choices that carry from lesson to lesson (model, precision, GPU memory,
 * context, batch). Stored inside ProgressData.setup, so it goes through the progress
 * repository and will sync with the Node API in Phase B. Every value is validated on
 * read: an unknown model id or a malformed number falls back to the default.
 */
export interface Workbench {
  modelId: string
  weightDtype: Dtype
  kvDtype: Dtype
  gpuMemoryGB: number
  contextTokens: number
  batch: number
  overheadGB: number
}

export const WORKBENCH_DEFAULTS: Workbench = {
  modelId: 'llama-3.1-8b',
  weightDtype: 'bf16',
  kvDtype: 'bf16',
  gpuMemoryGB: 80,
  contextTokens: 8192,
  batch: 1,
  overheadGB: 2,
}

const WEIGHT_DTYPES: Dtype[] = ['fp32', 'bf16', 'fp8', 'int4']
const KV_DTYPES: Dtype[] = ['bf16', 'fp8']

function num(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : fallback
}

export function sanitizeWorkbench(raw: Record<string, unknown> | undefined): Workbench {
  const r = raw ?? {}
  const d = WORKBENCH_DEFAULTS
  return {
    modelId: typeof r.modelId === 'string' && MODELS.some((m) => m.id === r.modelId) ? r.modelId : d.modelId,
    weightDtype: WEIGHT_DTYPES.includes(r.weightDtype as Dtype) ? (r.weightDtype as Dtype) : d.weightDtype,
    kvDtype: KV_DTYPES.includes(r.kvDtype as Dtype) ? (r.kvDtype as Dtype) : d.kvDtype,
    gpuMemoryGB: num(r.gpuMemoryGB, 8, 640, d.gpuMemoryGB),
    contextTokens: num(r.contextTokens, 512, 131072, d.contextTokens),
    batch: num(r.batch, 1, 256, d.batch),
    overheadGB: num(r.overheadGB, 0, 10, d.overheadGB),
  }
}

export function updateWorkbench(patch: Partial<Workbench>) {
  progress.updateSetup(patch)
}

export function resetWorkbench() {
  progress.resetSetup()
}

export function useWorkbench(): Workbench {
  const setup = useProgress().setup
  return useMemo(() => sanitizeWorkbench(setup), [setup])
}

// One-time migration from the pre-progress-store key (local builds before 2026-12-16).
// TEMPORARY: delete this block after 2027-01-31 (tracked in docs/ROADMAP.md). It is the only
// direct localStorage read of user data outside lib/progress.
try {
  const legacy = localStorage.getItem('inference-atlas:workbench:v1')
  if (legacy && !progress.get().setup) progress.updateSetup(JSON.parse(legacy) as Record<string, unknown>)
  if (legacy) localStorage.removeItem('inference-atlas:workbench:v1')
} catch {
  // ignore
}
