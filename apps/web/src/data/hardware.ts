import type { HardwareSpec } from './types'

// Add a spec only after checking it against the vendor datasheet in the same session.
// Fast-moving parts (Rubin, NVLink 6, newest Apple chips) must be re-checked every time
// a lesson that uses them is edited. Unchecked values: verified: false (UI shows a badge).
export const HARDWARE: HardwareSpec[] = [
  {
    id: 'h100-sxm',
    name: 'NVIDIA H100 SXM',
    memoryGB: 80,
    reportedMemoryMiB: 81_559, // nvidia-smi on H100 80GB HBM3 = 85.52 GB (Modal: "Why does an NVIDIA H100 80GB card offer 85.52 GB?")
    memoryBandwidthTBs: 3.35,
    bf16TflopsSparse: 1979,
    fp8TflopsSparse: 3958,
    nvlinkGBsPerDirection: 450, // NVIDIA: 900 GB/s bidirectional per GPU (developer.nvidia.com NVSwitch blog)
    pcieGBsPerDirection: 64, // datasheet: 128 GB/s PCIe Gen5, both directions combined
    source: 'https://www.nvidia.com/en-us/data-center/h100/',
    verifiedOn: '2026-12-16',
    verified: true,
    note: 'Tensor Core figures are quoted "with sparsity" on the datasheet.',
  },
  {
    id: 'h200-sxm',
    name: 'NVIDIA H200 SXM',
    memoryGB: 141,
    memoryBandwidthTBs: 4.8,
    bf16TflopsSparse: 1979,
    fp8TflopsSparse: 3958,
    nvlinkGBsPerDirection: 450, // NVIDIA: 900 GB/s bidirectional per GPU (developer.nvidia.com NVSwitch blog)
    pcieGBsPerDirection: 64, // datasheet: 128 GB/s PCIe Gen5, both directions combined
    source: 'https://www.nvidia.com/en-us/data-center/h200/',
    verifiedOn: '2026-12-16',
    verified: true,
    note: 'NVIDIA marks these specifications as preliminary. Tensor Core figures are with sparsity.',
  },
]

export function getHardware(id: string): HardwareSpec {
  const h = HARDWARE.find((x) => x.id === id)
  if (!h) throw new Error(`Unknown hardware ${id}`)
  return h
}

/** Bytes the driver reports, falling back to the datasheet capacity when not verified. */
export const usableMemoryBytes = (h: HardwareSpec) => (h.reportedMemoryMiB ? h.reportedMemoryMiB * 1024 * 1024 : h.memoryGB * 1e9)

/** Dense (no sparsity) BF16 peak, which is what an LLM forward pass can use. */
export const denseBf16Tflops = (h: HardwareSpec) => h.bf16TflopsSparse / 2
