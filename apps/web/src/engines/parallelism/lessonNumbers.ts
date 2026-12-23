import { getHardware } from '@/data/hardware'
import { getModel } from '@/data/models'
import { totalParams, weightBytes } from '@/engines/memory-math'
import { tpLayout, tpPassCost } from '.'

const l70 = getModel('llama-3.1-70b')
const h100 = getHardware('h100-sxm')
const r = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d
const pf = tpPassCost(l70, h100, 4, 2000)
const dc = tpPassCost(l70, h100, 4, 1)

/** Numbers quoted in the parallelism lesson, from the tested engines. */
export const PAR = {
  params70B: r(totalParams(l70) / 1e9, 2),
  weights70GB: r(weightBytes(l70, 'bf16') / 1e9),
  gpuGB: h100.memoryGB,
  perGpuTp2GB: r(tpLayout(l70, 2).weightsGBPerGpu),
  perGpuTp4GB: r(tpLayout(l70, 4).weightsGBPerGpu),
  allReduces: pf.allReduces,
  prefillCommMs: r(pf.commMs),
  prefillComputeMs: r(pf.computeMs),
  prefillCommPct: Math.round(pf.commShare * 100),
  decodeMemMs: r(dc.memoryMs),
  nvlinkOneWay: h100.nvlinkGBsPerDirection ?? 0,
  qHeadsTp4: tpLayout(l70, 4).qHeadsPerGpu,
  kvHeadsTp4: tpLayout(l70, 4).kvHeadsPerGpu,
} as const
