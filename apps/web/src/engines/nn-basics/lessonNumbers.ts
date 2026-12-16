import { getModel } from '@/data/models'
import { paramBreakdown, totalParams } from '@/engines/memory-math'
import { EXAMPLE, backward221, forward221, sgdStep } from '.'

const l8 = getModel('llama-3.1-8b')
const f = forward221(EXAMPLE.net, EXAMPLE.x, EXAMPLE.target)
const f2 = forward221(sgdStep(EXAMPLE.net, backward221(EXAMPLE.net, EXAMPLE.x, EXAMPLE.target, f), EXAMPLE.lr), EXAMPLE.x, EXAMPLE.target)
const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d

/** Every number the nn-basics lesson states, computed so it cannot drift. */
export const NN = {
  upProjWeights: l8.hiddenSize * l8.intermediateSize,
  hidden: l8.hiddenSize,
  ffn: l8.intermediateSize,
  layers: l8.numLayers,
  /** Weight matrices (not norm vectors) a token passes through: embedding, 7 per layer, LM head. */
  matricesPerToken: 1 + 7 * l8.numLayers + (l8.tiedEmbeddings ? 0 : 1),
  l8Params: totalParams(l8),
  mlpShare: round((paramBreakdown(l8).find((p) => p.key === 'mlp')!.count * l8.numLayers) / totalParams(l8), 2),
  stackedLinearEquivalent: 1,
  lossBefore: round(f.loss, 4),
  lossAfter: round(f2.loss, 4),
} as const
