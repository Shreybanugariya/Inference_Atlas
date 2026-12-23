import { describe, expect, it } from 'vitest'
import { HARDWARE, denseBf16Tflops, getHardware } from './hardware'

describe('hardware data', () => {
  it('every spec has a source and a check date', () => {
    for (const h of HARDWARE) {
      expect(h.source).toMatch(/^https:\/\//)
      expect(h.verifiedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })
  it('PCIe is stored one way (half the bidirectional datasheet figure)', () => {
    expect(getHardware('h100-sxm').pcieGBsPerDirection).toBe(64)
  })
  it('NVLink is stored one way: 450 GB/s of the 900 GB/s bidirectional total', () => {
    expect(getHardware('h100-sxm').nvlinkGBsPerDirection).toBe(450)
  })
  it('dense BF16 is half the sparse datasheet number', () => {
    expect(denseBf16Tflops(getHardware('h100-sxm'))).toBeCloseTo(989.5, 1)
  })
})
