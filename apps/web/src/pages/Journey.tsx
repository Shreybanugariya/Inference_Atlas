import { Link } from 'react-router'
import { useDeferredValue, useState } from 'react'
import { MODELS, getModel } from '@/data/models'
import { SelectKnob } from '@/components/lesson/Knob'
import { updateWorkbench, useWorkbench } from '@/lib/workbench'
import { useTokens } from '@/lib/tokenizer'
import { Callout } from '@/components/lesson/Callout'
import { StepPlayer } from '@/components/lesson/StepPlayer'
import { JourneyPanel } from '@/components/viz/journey/JourneyPanel'
import { GuidedTour, ILLUSTRATIVE_OUTPUT } from '@/components/viz/journey/GuidedTour'
import { PHASE_STATIONS, buildPanels, type Phase } from '@/components/viz/journey/journeyData'
import { CONCEPT } from '@/lib/colors'
import { totalParams } from '@/engines/memory-math'

const DEFAULT_PROMPT = 'Why is the sky blue?'

export function Journey() {
  const [view, setView] = useState<'tour' | 'panels'>('tour')
  const [phase, setPhase] = useState<Phase>('prefill')
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT)
  const deferredPrompt = useDeferredValue(prompt.slice(0, 2000))
  const { tokens } = useTokens(deferredPrompt || ' ')
  const out = useTokens(ILLUSTRATIVE_OUTPUT).tokens
  const { modelId } = useWorkbench()
  const model = getModel(modelId)
  const panels = buildPanels(model, phase, deferredPrompt, tokens ?? undefined)
  const running = PHASE_STATIONS[phase]
  const walkSteps = panels.map((p) => ({ caption: `${p.n}. ${p.title}: ${p.what}`, panel: p }))

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <p className="text-xs font-semibold tracking-wider text-cyan-400 uppercase">Assembly guide</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
        From your prompt to my output
      </h1>
      <p className="mt-3 max-w-3xl text-slate-300">
        Follow your prompt through the model step by step: the guided tour explains each part and
        then animates prefill and decode on a GPU. The nine-panel view is the same journey as an
        IKEA-style reference sheet. Shapes are real for the model you pick, and both views use your
        prompt.
      </p>
      <p className="mt-2 text-sm text-slate-400">
        New to terms like KV cache or prefill?{' '}
        <Link to="/inference/primer" className="text-sky-300 hover:underline">
          Read the 12-idea primer first
        </Link>
        .
      </p>

      <div className="mt-6 grid gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4 md:grid-cols-[1fr_16rem]">
        <div>
          <label htmlFor="journey-prompt" className="text-sm text-slate-400">
            Your prompt
          </label>
          <textarea
            id="journey-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
            maxLength={2000}
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 p-2.5 text-base text-slate-100"
          />
          <p className="mt-1 text-xs text-slate-500">
            {tokens
              ? `${tokens.length} tokens, ${prompt.length} characters`
              : 'Loading tokenizer...'}
            . Try a sentence in Hindi or Gujarati, or some code: the token count jumps.
          </p>
        </div>
        <SelectKnob
          label="Model (carries across lessons)"
          value={modelId}
          onChange={(v) => updateWorkbench({ modelId: v })}
          options={MODELS.map((m) => ({ value: m.id, label: m.name }))}
        />
      </div>

      <div
        className="mt-6 inline-flex rounded-lg border border-slate-700 p-1"
        role="tablist"
        aria-label="View"
      >
        {(
          [
            ['tour', 'Guided tour'],
            ['panels', 'All nine panels'],
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={`rounded-md px-4 py-1.5 text-sm ${view === v ? 'bg-sky-500 font-medium text-slate-950' : 'text-slate-300 hover:text-slate-100'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {view === 'tour' ? (
        <div className="mt-4">
          <GuidedTour
            model={model}
            promptTokens={tokens ?? []}
            outTokenPieces={out ? out.map((t) => t.text) : null}
          />
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div
              className="inline-flex rounded-lg border border-slate-700 p-1"
              role="radiogroup"
              aria-label="Phase"
            >
              {(['prefill', 'decode'] as const).map((ph) => (
                <button
                  key={ph}
                  type="button"
                  role="radio"
                  aria-checked={phase === ph}
                  onClick={() => setPhase(ph)}
                  className={`rounded-md px-3 py-1.5 text-sm ${phase === ph ? 'bg-slate-100 font-medium text-slate-900' : 'text-slate-300 hover:text-slate-100'}`}
                >
                  {ph === 'prefill' ? 'Prefill (first pass)' : 'Decode (every next token)'}
                </button>
              ))}
            </div>
            <Legend />
          </div>

          <p className="mt-3 max-w-3xl text-sm text-slate-400">
            {phase === 'prefill'
              ? 'Prefill: all T prompt tokens go through steps 1 to 8 together, as big matrix-matrix multiplies. Limited by compute (FLOPS). Sets time to first token.'
              : 'Decode: one new token per pass through steps 4 to 9, reusing the KV cache. Every pass reads all the weights from memory for a single token. Limited by memory bandwidth. Sets tokens per second.'}
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {panels.map((p) => (
              <JourneyPanel
                key={p.id}
                panel={p}
                active={running.includes(p.id)}
                phaseNote={
                  running.includes(p.id)
                    ? undefined
                    : phase === 'prefill'
                      ? 'Next: decode phase'
                      : 'Prefill only'
                }
              />
            ))}
          </div>
        </>
      )}

      {view === 'panels' && (
        <>
          <h2 className="mt-14 text-2xl font-semibold text-slate-50">Walk through it</h2>
          <p className="mt-2 text-slate-400">
            One panel at a time. Use Space and the arrow keys once the player is focused.
          </p>
          <StepPlayer steps={walkSteps} label="Prompt to output walkthrough" intervalMs={4500}>
            {(step) => (
              <div className="flex flex-col gap-4">
                <ol className="flex flex-wrap gap-1.5" aria-hidden>
                  {panels.map((p) => (
                    <li
                      key={p.id}
                      className={`flex h-7 min-w-7 items-center justify-center rounded-full border px-2 font-mono text-xs ${
                        p.n === step.panel.n
                          ? 'border-cyan-400 bg-cyan-400/15 text-cyan-100'
                          : p.n < step.panel.n
                            ? 'border-slate-600 text-slate-300'
                            : 'border-slate-800 text-slate-600'
                      }`}
                    >
                      {p.n}
                    </li>
                  ))}
                </ol>
                <JourneyPanel panel={step.panel} highlight />
              </div>
            )}
          </StepPlayer>
        </>
      )}

      <div className="max-w-3xl">
        <Callout type="intuition" title="Where is the neural network?">
          Steps 4, 5, and 6 use learned weights: the embedding matrix, the {model.numLayers}{' '}
          transformer blocks, and the LM head. Step 5 is what people mean by "the neural network",
          and it holds most of the parameters (
          {(
            (totalParams(model) -
              (model.tiedEmbeddings ? 1 : 2) * model.vocabSize * model.hiddenSize) /
            1e9
          ).toFixed(2)}
          B of {(totalParams(model) / 1e9).toFixed(2)}B for {model.name}). The tokenizer, the chat
          template, sampling, and detokenizing are ordinary code with no learned weights.
        </Callout>
      </div>
    </div>
  )
}

function Legend() {
  const items = [
    ['Tokens / text', CONCEPT.tokens],
    ['Weights', CONCEPT.weights],
    ['Activations', CONCEPT.activations],
    ['KV cache', CONCEPT.kvCache],
  ] as const
  return (
    <ul className="flex flex-wrap gap-3 text-xs text-slate-400">
      {items.map(([label, color]) => (
        <li key={label} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
          {label}
        </li>
      ))}
    </ul>
  )
}
