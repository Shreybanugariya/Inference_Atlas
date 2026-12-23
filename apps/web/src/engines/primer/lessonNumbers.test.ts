import { describe, expect, it } from 'vitest'
import { PR } from './lessonNumbers'

describe('primer numbers', () => {
  it('match the values the primer was written with', () => {
    // weights: 8,030,261,248 x 2 B = 16.06 GB; x 0.5 B = 4.02 GB
    expect(PR.bf16GB).toBe(16.06)
    expect(PR.int4GB).toBe(4.02)
    expect(PR.kvPerTokenKiB).toBe(128)
    // 131,072 B x 8,192 x 32 = 34.36 GB
    expect(PR.kv32x8kGB).toBe(34.4)
    // (16.06e9 + 131,072 x 1,000) / 3.35e12 = 4.83 ms -> about 207 tokens/s
    expect(PR.decodeMs).toBe(4.5)
    expect(PR.decodeTokPerSec).toBe(221)
    // 2 x 7.505e9 x 2,000 / 989.5e12 = 30.3 ms
    expect(PR.prefill2kMs).toBe(29)
    expect(PR.ridge).toBe(295)
    // 15.01 GFLOP / (16.06 GB + 131 MB) = 0.93 FLOPs per byte
    expect(PR.decodeIntensity).toBe(1.03)
    // bytes = 16.06e9 + 131,072 x 32,000 = 20.25e9 -> 6.046 ms per pass; 32 / 6.046 ms = 5,293 tokens/s
    expect(PR.batch32TokPerSec).toBe(5582)
  })
})
