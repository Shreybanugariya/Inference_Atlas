import type { HardwareSpec, LlamaStyleConfig } from '@/data/types'
import { kvBytesPerToken } from '@/engines/memory-math'
import { decodeCost, prefillCost } from '@/engines/journey-tour'

/**
 * One request, start to finish: the input sequence is read in one prefill pass, then the
 * model generates reasoning tokens (hidden) and answer tokens (streamed), one decode pass
 * each, until it emits the end token or hits a limit.
 *
 * Timing uses an open-weight stand-in (Llama 3.1 8B on one GPU, batch 1, ideal efficiency),
 * because closed providers do not publish their model sizes or hardware. The token rules
 * (reasoning billed as output, counted against the output cap, hidden from the user) are the
 * ones Anthropic and OpenAI document for their reasoning models.
 */
export interface LoopInput {
  /** Everything sent in: system prompt, chat template, earlier turns, your message. */
  inputTokens: number
  /** How many reasoning tokens the model would write before answering. */
  reasoningTokens: number
  /** How long the answer would be if nothing cut it short (the model then emits the end token). */
  answerTokens: number
  /** The request's output cap: reasoning + answer together (Claude max_tokens, OpenAI max_output_tokens). */
  maxOutputTokens: number
  /** The model's context window: input + everything generated must fit. */
  contextWindow: number
}

export type StopReason = 'end-token' | 'max-tokens' | 'context-full' | 'input-too-long'

export interface LoopResult {
  stop: StopReason
  /** Reasoning tokens actually generated. */
  reasoning: number
  /** Answer tokens actually generated (what the user sees). */
  answer: number
  /** Hit the cap before a single visible token. */
  emptyAnswer: boolean
  /** Billed and generated, hidden or not. */
  outputTokens: number
  prefillMs: number
  /** Time until the first token the user can see (after all reasoning). */
  firstVisibleMs: number | null
  totalMs: number
  /** KV cache for this one request when it finishes. */
  kvBytesEnd: number
  /** Sequence length (tokens in context) when it finishes. */
  finalLength: number
  /** Cumulative time at which generated token i (0-based) is ready. Length = outputTokens. */
  tokenTimesMs: number[]
}

export function runLoop(model: LlamaStyleConfig, hw: HardwareSpec, i: LoopInput): LoopResult {
  const kvTok = kvBytesPerToken(model, 'bf16')
  if (i.inputTokens >= i.contextWindow) {
    return {
      stop: 'input-too-long',
      reasoning: 0,
      answer: 0,
      emptyAnswer: true,
      outputTokens: 0,
      prefillMs: 0,
      firstVisibleMs: null,
      totalMs: 0,
      kvBytesEnd: 0,
      finalLength: i.inputTokens,
      tokenTimesMs: [],
    }
  }
  const wanted = i.reasoningTokens + i.answerTokens
  const room = i.contextWindow - i.inputTokens
  const limit = Math.min(i.maxOutputTokens, room)
  const generated = Math.min(wanted, limit)
  const stop: StopReason = generated === wanted ? 'end-token' : i.maxOutputTokens <= room ? 'max-tokens' : 'context-full'
  const reasoning = Math.min(i.reasoningTokens, generated)
  const answer = generated - reasoning

  // The prefill pass reads the whole input and produces the first generated token.
  const prefillMs = prefillCost(model, hw, i.inputTokens).timeMs
  const tokenTimesMs: number[] = []
  let t = prefillMs
  for (let k = 0; k < generated; k++) {
    if (k > 0) t += decodeCost(model, hw, i.inputTokens, k).timeMs
    tokenTimesMs.push(t)
  }
  return {
    stop,
    reasoning,
    answer,
    emptyAnswer: answer === 0,
    outputTokens: generated,
    prefillMs,
    firstVisibleMs: answer > 0 ? tokenTimesMs[reasoning]! : null,
    totalMs: generated > 0 ? tokenTimesMs[generated - 1]! : prefillMs,
    kvBytesEnd: (i.inputTokens + generated) * kvTok,
    finalLength: i.inputTokens + generated,
    tokenTimesMs,
  }
}

/** Price of one request. Output tokens include hidden reasoning tokens. */
export function requestCost(r: Pick<LoopResult, 'outputTokens'>, inputTokens: number, inputPerM: number, outputPerM: number): number {
  return (inputTokens * inputPerM + r.outputTokens * outputPerM) / 1e6
}

/**
 * Illustrative reasoning lengths per effort level. Real counts vary request by request and
 * are reported after the fact (Anthropic: usage.output_tokens_details.thinking_tokens;
 * OpenAI: usage.output_tokens_details.reasoning_tokens).
 */
export const EFFORT_TOKENS = { none: 0, low: 1_000, medium: 4_000, high: 16_000 } as const
export type Effort = keyof typeof EFFORT_TOKENS

/** Example prices in USD per million tokens, for the arithmetic only. Not any vendor's price list. */
export const EXAMPLE_PRICES = { inputPerM: 3, outputPerM: 15 } as const
