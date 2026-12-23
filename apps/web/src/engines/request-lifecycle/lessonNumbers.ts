import { getHardware } from '@/data/hardware'
import { getModel } from '@/data/models'
import { expectedTokensPerStep, simulateRequest, type RequestInput } from '.'

const base: RequestInput = {
  model: getModel('llama-3.1-8b'),
  hw: getHardware('h100-sxm'),
  promptTokens: 6000,
  cachedTokens: 4000,
  outputTokens: 300,
  queueMs: 0,
  prefixCaching: false,
  disaggregated: false,
  speculative: { enabled: false, draftTokens: 4, acceptRate: 0.7, draftCostFraction: 0.1 },
  slo: { ttftMs: 500, tpotMs: 50 },
}
const r = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d
const noCache = simulateRequest(base)
const cache = simulateRequest({ ...base, prefixCaching: true })
const dis = simulateRequest({ ...base, disaggregated: true })
const spec = simulateRequest({ ...base, speculative: { ...base.speculative, enabled: true } })

/** Numbers quoted in the request-lifecycle lesson (8B, H100 SXM, 6,000-token prompt, 4,000 cached). */
export const RL = {
  prefillNoCacheMs: r(noCache.prefillMs, 0),
  prefillCacheMs: r(cache.prefillMs, 0),
  transferMs: r(dis.transferMs, 2),
  transferMB: Math.round(dis.kvTransferBytes / 1e6),
  tpotMs: r(noCache.tpotMs, 2),
  tpotSpecMs: r(spec.tpotMs, 2),
  tokensPerStep: r(expectedTokensPerStep(0.7, 4), 2),
} as const
