import { useSyncExternalStore } from 'react'
import type { Dtype } from '@/engines/memory-math'

/**
 * "Your setup": choices that carry from lesson to lesson (model, precision, GPU memory,
 * context, batch). Any viz can read and update it, so a model picked in one lesson is
 * still selected in the next.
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

const KEY = 'inference-atlas:workbench:v1'
const DEFAULTS: Workbench = {
  modelId: 'llama-3.1-8b',
  weightDtype: 'bf16',
  kvDtype: 'bf16',
  gpuMemoryGB: 80,
  contextTokens: 8192,
  batch: 1,
  overheadGB: 2,
}

function read(): Workbench {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Workbench>) } : DEFAULTS
  } catch {
    return DEFAULTS
  }
}

let state = read()
const listeners = new Set<() => void>()

export function updateWorkbench(patch: Partial<Workbench>) {
  state = { ...state, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // ignore
  }
  listeners.forEach((l) => l())
}

export function resetWorkbench() {
  updateWorkbench(DEFAULTS)
}

export function useWorkbench(): Workbench {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
    () => state,
  )
}
