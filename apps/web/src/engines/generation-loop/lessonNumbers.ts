import { getHardware } from '@/data/hardware'
import { getModel } from '@/data/models'
import { decodeCost } from '@/engines/journey-tour'
import { EFFORT_TOKENS, EXAMPLE_PRICES, requestCost, runLoop, type Effort } from '.'

const m = getModel('llama-3.1-8b')
const hw = getHardware('h100-sxm')
const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d
export const GL_BASE = { inputTokens: 2_000, answerTokens: 500, maxOutputTokens: 32_000, contextWindow: 131_072 }

const at = (e: Effort) => {
  const r = runLoop(m, hw, { ...GL_BASE, reasoningTokens: EFFORT_TOKENS[e] })
  return {
    effort: e,
    reasoning: r.reasoning,
    outputTokens: r.outputTokens,
    firstVisibleS: round(r.firstVisibleMs! / 1000, 2),
    totalS: round(r.totalMs / 1000, 1),
    kvMB: round(r.kvBytesEnd / 1e6, 0),
    costCents: round(requestCost(r, GL_BASE.inputTokens, EXAMPLE_PRICES.inputPerM, EXAMPLE_PRICES.outputPerM) * 100, 2),
  }
}

/** Every number the generation-loop lesson states. */
export const GL = {
  decodeMsPerToken: round(decodeCost(m, hw, GL_BASE.inputTokens, 0).timeMs, 2),
  decodeTokPerSec: Math.round(1000 / decodeCost(m, hw, GL_BASE.inputTokens, 0).timeMs),
  none: at('none'),
  low: at('low'),
  medium: at('medium'),
  high: at('high'),
  noneFirstVisibleMs: round(runLoop(m, hw, { ...GL_BASE, reasoningTokens: 0 }).firstVisibleMs!, 0),
  /** Total-time ratio, high effort vs none, same 500-token answer. */
  highVsNoneTotal: Math.round(at('high').totalS / at('none').totalS),
  highVsNoneCost: round(at('high').costCents / at('none').costCents, 1),
} as const
