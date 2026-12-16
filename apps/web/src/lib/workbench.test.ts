import { describe, expect, it } from 'vitest'
import { WORKBENCH_DEFAULTS, sanitizeWorkbench } from './workbench'

describe('workbench validation', () => {
  it('falls back when a saved model id no longer exists', () => {
    expect(sanitizeWorkbench({ modelId: 'removed-model' }).modelId).toBe(WORKBENCH_DEFAULTS.modelId)
  })
  it('rejects malformed numbers and unknown dtypes', () => {
    const w = sanitizeWorkbench({ gpuMemoryGB: 'lots', batch: -3, kvDtype: 'int4', contextTokens: Infinity })
    expect(w.gpuMemoryGB).toBe(80)
    expect(w.batch).toBe(1)
    expect(w.kvDtype).toBe('bf16')
    expect(w.contextTokens).toBe(8192)
  })
  it('keeps valid values', () => {
    expect(sanitizeWorkbench({ modelId: 'llama-3.1-70b', weightDtype: 'fp8', batch: 16 })).toMatchObject({ modelId: 'llama-3.1-70b', weightDtype: 'fp8', batch: 16 })
  })
})
