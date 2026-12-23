import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useReducedMotion } from 'motion/react'
import { HARDWARE, denseBf16Tflops, getHardware } from '@/data/hardware'
import type { HardwareSpec, LlamaStyleConfig } from '@/data/types'
import { buildFrames, decodeCost, prefillCost } from '@/engines/journey-tour'
import { formatBytes, kvBytesPerToken, totalParams, weightBytes } from '@/engines/memory-math'
import { StepPlayer } from '@/components/lesson/StepPlayer'
import { SourcedValue } from '@/components/lesson/SourcedValue'
import { Schematic, type SchematicPart } from './Schematic'
import { SamplingLab } from '@/components/viz/sampling/SamplingLab'
import { TourCanvas, type CanvasMode } from './TourCanvas'

interface Ctx {
  model: LlamaStyleConfig
  hw: HardwareSpec
  T: number
  outTokens: string[]
}

interface Chapter {
  id: string
  title: string
  group: 'Intro' | 'Components' | 'In motion'
  parts: SchematicPart[]
  canvas: CanvasMode
  body: (c: Ctx) => ReactNode
}

const fmtMs = (ms: number) => (ms < 1 ? `${ms.toFixed(3)} ms` : `${ms.toFixed(1)} ms`)

const CHAPTERS: Chapter[] = [
  {
    id: 'intro',
    title: 'Introduction',
    group: 'Intro',
    parts: [],
    canvas: 'intro',
    body: ({ model, T }) => (
      <>
        <p>
          This tour follows your prompt through {model.name}, one component at a time, then runs it in motion. The canvas shows the actual tensors; open &ldquo;Map and all
          chapters&rdquo; below for the model diagram and to jump anywhere. Your prompt is {T} tokens.
        </p>
        <p>
          Columns on the canvas are tokens. Rows are the stages each token passes through. Amber cells are activations being computed right now; green cells are keys and values kept
          in the KV cache.
        </p>
      </>
    ),
  },
  {
    id: 'tokens',
    title: 'Tokens',
    group: 'Components',
    parts: ['tokens'],
    canvas: 'tokens',
    body: ({ T }) => (
      <>
        <p>
          The server wraps your message in a chat template, then the tokenizer splits it into pieces it knows and maps each to an integer ID. Your text became {T} tokens. The
          numbers under each chip are real IDs from GPT-4&rsquo;s cl100k tokenizer; Llama 3 has its own vocabulary, so its IDs differ.
        </p>
        <p>No learned weights are involved yet. Tokenizing is a lookup table and merge rules, run on the CPU.</p>
      </>
    ),
  },
  {
    id: 'embed',
    title: 'Embedding',
    group: 'Components',
    parts: ['embed'],
    canvas: 'embed',
    body: ({ model }) => (
      <>
        <p>
          Each token ID selects one row of the embedding matrix, a [{model.vocabSize.toLocaleString('en-US')} x {model.hiddenSize.toLocaleString('en-US')}] table of learned
          weights. The result is one vector of {model.hiddenSize.toLocaleString('en-US')} numbers per token: the amber row on the canvas.
        </p>
        <p>This is the first time learned weights are used, and it is indexing, not multiplication.</p>
      </>
    ),
  },
  {
    id: 'block',
    title: 'One transformer block',
    group: 'Components',
    parts: ['block', 'norm', 'attn', 'kv', 'mlp', 'residual'],
    canvas: 'block',
    body: ({ model }) => (
      <>
        <p>
          A block is the neural network&rsquo;s repeating unit. RMSNorm rescales each vector. Self-attention projects it into queries, keys, and values ({model.numHeads} query
          heads sharing {model.numKvHeads} KV heads), lets each token look at earlier tokens, and mixes their values. The MLP then transforms each token on its own.
        </p>
        <p>
          Both sublayers add their output back onto the residual stream (the amber line in the diagram). On the way, every layer stores this token&rsquo;s K and V in the KV cache,
          which is why the green cells fill up row by row.
        </p>
      </>
    ),
  },
  {
    id: 'stack',
    title: `The stack of layers`,
    group: 'Components',
    parts: ['block'],
    canvas: 'stack',
    body: ({ model }) => (
      <>
        <p>
          The same block shape repeats {model.numLayers} times with different weights. Shape in equals shape out: [T, {model.hiddenSize.toLocaleString('en-US')}] at every layer.
          These blocks hold {((totalParams(model) - (model.tiedEmbeddings ? 1 : 2) * model.vocabSize * model.hiddenSize) / 1e9).toFixed(2)}B of the model&rsquo;s{' '}
          {(totalParams(model) / 1e9).toFixed(2)}B parameters.
        </p>
        <p>This is what people mean by &ldquo;the neural network&rdquo;: matrix multiplies, an activation function, and a lot of learned numbers.</p>
      </>
    ),
  },
  {
    id: 'head',
    title: 'LM head: one score per token',
    group: 'Components',
    parts: ['lmhead'],
    canvas: 'head',
    body: ({ model }) => (
      <>
        <p>
          Only the last position matters for the next token. Its vector is normalized and multiplied by the LM head, a [{model.hiddenSize.toLocaleString('en-US')} x{' '}
          {model.vocabSize.toLocaleString('en-US')}] matrix, giving {model.vocabSize.toLocaleString('en-US')} scores (logits): one per vocabulary token.
        </p>
        <p>The bar heights on the canvas are illustrative: no model runs in your browser yet. The shapes and costs are real.</p>
      </>
    ),
  },
  {
    id: 'sample',
    title: 'Sampling: temperature, top-k, top-p',
    group: 'Components',
    parts: ['sample'],
    canvas: 'head',
    body: ({ outTokens }) => (
      <>
        <p>
          Softmax turns the scores into probabilities. Temperature sharpens or flattens them, top-k and top-p cut the unlikely tail, and a random number between 0 and 1 picks one
          token in proportion to its probability. Here it picked &ldquo;{outTokens[0]}&rdquo;. Try it yourself (illustrative numbers):
        </p>
        <SamplingLab compact />
        <p>
          <Link to="/inference/logits-sampling" className="text-sky-300 underline">
            Logits and sampling
          </Link>{' '}
          explains every setting.
        </p>
      </>
    ),
  },
  {
    id: 'loop',
    title: 'The loop',
    group: 'Components',
    parts: ['loop', 'sample'],
    canvas: 'loop',
    body: () => (
      <>
        <p>
          The new token is detokenized, streamed to you, and fed back in as the next input. This loop runs once per output token until the model emits an end token or hits the
          length limit.
        </p>
        <p>The second pass is different from the first: only one new column goes through the layers, and it reads the earlier tokens&rsquo; K and V from the cache.</p>
      </>
    ),
  },
  {
    id: 'sequence',
    title: 'Input, reasoning and output tokens',
    group: 'Components',
    parts: ['tokens', 'loop'],
    canvas: 'loop',
    body: () => (
      <>
        <div className="not-prose my-2 flex h-6 overflow-hidden rounded border border-slate-700 text-[10px] font-medium text-slate-950" aria-hidden>
          <div className="flex items-center justify-center bg-cyan-400" style={{ width: '30%' }}>
            input
          </div>
          <div className="flex items-center justify-center bg-violet-400" style={{ width: '50%' }}>
            reasoning (hidden)
          </div>
          <div className="flex items-center justify-center bg-emerald-400" style={{ width: '20%' }}>
            answer
          </div>
        </div>
        <p>
          One request is one growing sequence. Your input (system prompt, history, message) is read in a single prefill pass. A reasoning model such as Claude Opus 5.5 or GPT-6.3
          Astra then writes reasoning tokens through this same loop, one decode pass each, without showing them, and only then the answer you see.
        </p>
        <p>
          Reasoning tokens are billed as output, sit in the KV cache, and all come before your first visible word.{' '}
          <Link to="/inference/generation-loop" className="text-sky-300 underline">
            The generation loop
          </Link>{' '}
          lets you run one request and watch it.
        </p>
      </>
    ),
  },
  {
    id: 'prefill',
    title: 'Prefill in motion',
    group: 'In motion',
    parts: ['embed', 'block', 'lmhead'],
    canvas: 'prefill',
    body: ({ model, hw, T }) => {
      const p = prefillCost(model, hw, T)
      return (
        <>
          <p>
            Press play. All {T} prompt tokens move down the layers together, as one big matrix-matrix multiply. That is {(p.flops / 1e9).toFixed(0)} GFLOPs, and the weights are read
            from memory only once for the whole prompt.
          </p>
          <p>
            Ideal time on {hw.name}: {fmtMs(p.timeMs)}, {p.bound}-bound. Paste a long document into the prompt box and watch prefill become compute-bound: more Tensor Core FLOPS
            means a shorter time to first token.
          </p>
        </>
      )
    },
  },
  {
    id: 'decode',
    title: 'Decode in motion',
    group: 'In motion',
    parts: ['loop', 'attn', 'kv'],
    canvas: 'decode',
    body: ({ model, hw, T }) => {
      const d = decodeCost(model, hw, T, 0)
      return (
        <>
          <p>
            Now one token at a time. Each step pushes a single column through all {model.numLayers} layers, and attention reads every cached K and V (watch the green cells light
            up on each layer).
          </p>
          <p>
            Every step still reads all {formatBytes(weightBytes(model, 'bf16'))} of weights for just {(d.flops / 1e9).toFixed(1)} GFLOPs. On {hw.name} that is about{' '}
            {fmtMs(d.timeMs)} per token, {d.bound}-bound: about {Math.round(1000 / d.timeMs)} tokens per second for one user, at best. Decode speed tracks memory bandwidth, not
            FLOPS.
          </p>
        </>
      )
    },
  },
  {
    id: 'hardware',
    title: 'On the hardware',
    group: 'In motion',
    parts: ['kv', 'block'],
    canvas: 'hardware',
    body: ({ model, hw, T }) => {
      const p = prefillCost(model, hw, T)
      const d = decodeCost(model, hw, T, 0)
      return (
        <>
          <p>
            The band at the bottom is the GPU. Weights sit in HBM and stream to the SMs every pass. In prefill the Tensor Cores are the bottleneck; in decode they mostly wait for
            memory.
          </p>
          <ul>
            <li>
              Memory bandwidth: <SourcedValue value={`${hw.memoryBandwidthTBs} TB/s`} fact={hw} />
            </li>
            <li>
              Dense BF16: <SourcedValue value={`${denseBf16Tflops(hw).toLocaleString('en-US')} TFLOPS`} fact={hw} /> (half the {hw.bf16TflopsSparse.toLocaleString('en-US')} NVIDIA
              quotes with sparsity)
            </li>
            <li>
              Ideal TTFT for your prompt: {fmtMs(p.timeMs)}; ideal decode: {fmtMs(d.timeMs)} per token
            </li>
            <li>KV cache per token: {formatBytes(kvBytesPerToken(model, 'bf16'))} across all layers</li>
          </ul>
          <p className="text-sm text-slate-400">
            Simplified: ideal efficiency (perfect overlap of math and memory), batch of one. Attention compute is included. Real servers batch many users so each weight read serves many tokens.
          </p>
        </>
      )
    },
  },
  {
    id: 'next',
    title: 'Where to go next',
    group: 'In motion',
    parts: [],
    canvas: 'hardware',
    body: () => (
      <>
        <p>Each component has its own lesson. Start with the memory math, which sizes the weights and the KV cache you just watched.</p>
        <p>
          <Link to="/inference/memory-math" className="text-sky-300 underline">
            How much GPU memory does an LLM need? &rarr;
          </Link>
        </p>
      </>
    ),
  },
]

export const ILLUSTRATIVE_OUTPUT = ' Sunlight is a mix of colors, and air scatters blue light the most.'

export function GuidedTour({ model, promptTokens, outTokenPieces }: { model: LlamaStyleConfig; promptTokens: { id: number; text: string }[]; outTokenPieces: string[] | null }) {
  const [idx, setIdx] = useState(0)
  const [hwId, setHwId] = useState('h100-sxm')
  // null = automatic: off for the components chapters, on from "On the hardware" onward.
  const [showHw, setShowHw] = useState<boolean | null>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const reduced = Boolean(useReducedMotion())
  const hw = getHardware(hwId)
  const chapter = CHAPTERS[idx]!
  const T = Math.max(1, promptTokens.length)
  const outTokens = useMemo(() => (outTokenPieces ?? ILLUSTRATIVE_OUTPUT.split(/(?= )/)).slice(0, 6), [outTokenPieces])
  const frames = useMemo(() => buildFrames(model, hw, T, outTokens), [model, hw, T, outTokens])
  const ctx: Ctx = { model, hw, T, outTokens }
  const hwChapter = CHAPTERS.findIndex((c) => c.id === 'hardware')
  const hardwareOn = showHw ?? idx >= hwChapter

  const go = (i: number) => {
    setIdx(Math.max(0, Math.min(CHAPTERS.length - 1, i)))
    // On phones the canvas sits above the story; bring it into view so the change is visible.
    if (window.matchMedia('(max-width: 1023px)').matches) canvasRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.key !== ' ') return
      const t = e.target as HTMLElement | null
      if (t && (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(t.tagName) || t.closest('[aria-label="Tour animation"]'))) return
      e.preventDefault()
      setIdx((i) => Math.min(CHAPTERS.length - 1, i + 1))
      if (window.matchMedia('(max-width: 1023px)').matches) canvasRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const pickPart = (p: SchematicPart) => {
    const i = CHAPTERS.findIndex((c) => c.parts[0] === p || (c.parts.includes(p) && c.group === 'Components'))
    if (i >= 0) go(i)
  }

  const canvasProps = { promptTokens, outTokens, model, hw, showHardware: hardwareOn, reduced }
  const groups = ['Intro', 'Components', 'In motion'] as const

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)]">
      {/* Left: map, chapters, narrative */}
      <div className="order-2 flex flex-col rounded-xl border border-slate-800 bg-slate-950/60 lg:order-1 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)]">
        <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2">
          <button type="button" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label="Previous chapter" className="rounded-md border border-slate-700 px-2.5 py-1 text-slate-200 disabled:opacity-30">
            &lsaquo;
          </button>
          <p className="text-sm text-slate-300">
            Chapter: <span className="font-medium text-slate-50">{chapter.title}</span>
          </p>
          <button
            type="button"
            onClick={() => go(idx + 1)}
            disabled={idx === CHAPTERS.length - 1}
            aria-label="Next chapter"
            className="rounded-md border border-slate-700 px-2.5 py-1 text-slate-200 disabled:opacity-30"
          >
            &rsaquo;
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="lesson px-4 pt-1 pb-2 text-[0.95rem] [&_p]:my-3">{chapter.body(ctx)}</div>
          <details className="group border-t border-slate-800">
            <summary className="cursor-pointer px-4 py-2.5 text-sm text-slate-400 select-none hover:text-slate-200">
              Map and all chapters <span className="text-slate-600">({idx + 1} of {CHAPTERS.length})</span>
            </summary>
          <div className="flex gap-2 border-t border-slate-800 p-3">
            <div className="w-[44%] shrink-0">
              <Schematic active={chapter.parts} numLayers={model.numLayers} onPick={pickPart} />
            </div>
            <nav aria-label="Tour chapters" className="min-w-0 flex-1 text-[13px]">
              {groups.map((g) => (
                <div key={g} className="mb-2">
                  <p className="border-b border-slate-800 pb-0.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">{g}</p>
                  {CHAPTERS.map((c, i) =>
                    c.group === g ? (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => go(i)}
                        aria-current={i === idx ? 'step' : undefined}
                        className={`block w-full rounded px-2 py-1 text-left ${i === idx ? 'bg-sky-500/15 text-sky-100' : 'text-slate-300 hover:bg-slate-800/60'}`}
                      >
                        {c.title}
                      </button>
                    ) : null,
                  )}
                </div>
              ))}
            </nav>
          </div>
          </details>
        </div>
        <div className="flex gap-2 border-t border-slate-800 p-3">
          <button
            type="button"
            onClick={() => go(idx + 1)}
            disabled={idx === CHAPTERS.length - 1}
            className="flex-1 rounded-lg bg-sky-500 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40"
          >
            Continue <span className="font-normal opacity-70">(Space)</span>
          </button>
          <button type="button" onClick={() => go(CHAPTERS.findIndex((c) => c.id === 'prefill'))} className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800">
            Skip to motion
          </button>
        </div>
      </div>

      {/* Right: canvas (first on phones, so Continue changes something you can see) */}
      <div ref={canvasRef} className="order-1 min-w-0 scroll-mt-16 lg:order-2">
        <div className="mb-2 flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2 text-slate-300">
            <input type="checkbox" checked={hardwareOn} onChange={(e) => setShowHw(e.target.checked)} className="accent-sky-400" />
            Hardware overlay
          </label>
          <label className="flex items-center gap-2 text-slate-400">
            GPU
            <select value={hwId} onChange={(e) => setHwId(e.target.value)} className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100">
              {HARDWARE.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="mb-1 text-xs text-slate-500 sm:hidden">Swipe the canvas sideways to see the KV cache.</p>
        {chapter.canvas === 'prefill' || chapter.canvas === 'decode' ? (
          <div aria-label="Tour animation" className="tour-canvas">
            <StepPlayer key={`${chapter.canvas}-${model.id}-${hwId}-${T}`} steps={frames.filter((f) => f.phase === chapter.canvas)} label={chapter.title} intervalMs={650}>
              {(frame) => <TourCanvas mode={chapter.canvas} frame={frame} {...canvasProps} />}
            </StepPlayer>
          </div>
        ) : (
          <div className="tour-canvas rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:p-5">
            <TourCanvas mode={chapter.canvas} frame={null} {...canvasProps} />
          </div>
        )}
      </div>
    </div>
  )
}
