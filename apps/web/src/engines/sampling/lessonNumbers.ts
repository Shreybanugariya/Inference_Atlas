import { SKY_EXAMPLE, runPipeline, softmax } from '.'

const L = [...SKY_EXAMPLE.logits]
const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d
const pct = (x: number | undefined) => round((x ?? 0) * 100, 1)
const at = (s: Partial<Parameters<typeof runPipeline>[1]>) => runPipeline(L, { temperature: 1, topK: 0, topP: 1, minP: 0, ...s })

/** Every number the logits-sampling lesson states, computed from the illustrative example. */
export const SM = {
  blueT1: pct(softmax(L)[0]),
  clearT1: pct(softmax(L)[1]),
  blueT05: pct(at({ temperature: 0.5 }).finalProbs[0]),
  blueT15: pct(at({ temperature: 1.5 }).finalProbs[0]),
  blueTopK3: pct(at({ topK: 3 }).finalProbs[0]),
  keptTopP09: at({ topP: 0.9 }).finalProbs.filter((p) => p > 0).length,
  /** exp() of the first three logits, for the by-hand softmax table. */
  expBlue: round(Math.exp(6.0), 1),
  expClear: round(Math.exp(4.6), 1),
  expFalling: round(Math.exp(3.9), 1),
} as const
