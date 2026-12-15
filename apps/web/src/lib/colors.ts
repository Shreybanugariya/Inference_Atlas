/**
 * One color per concept, used on every page so the same thing always looks the same.
 * Keep in sync with the --color-* tokens in styles.css.
 */
export const CONCEPT = {
  weights: '#60a5fa', // blue: learned parameters
  activations: '#f59e0b', // amber: tensors flowing through the network
  kvCache: '#34d399', // emerald: cached keys and values
  compute: '#fb7185', // rose: FLOPs, Tensor Cores
  memoryTraffic: '#a78bfa', // violet: bytes moving (HBM, PCIe, NVLink)
  tokens: '#22d3ee', // cyan: token IDs and text
  overhead: '#94a3b8', // slate: framework / runtime overhead
  free: '#1e293b', // dark slate: unused capacity
  danger: '#ef4444', // red: does not fit, error
} as const

export type Concept = keyof typeof CONCEPT
