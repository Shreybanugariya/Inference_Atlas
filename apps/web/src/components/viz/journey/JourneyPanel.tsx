import { Link } from 'react-router'
import { ShapeTag } from '@/components/lesson/ShapeTag'
import { findModule } from '@/content/curriculum'
import { CONCEPT } from '@/lib/colors'
import type { Panel } from './journeyData'

const TOKEN_SHADES = ['bg-cyan-500/20', 'bg-sky-500/20', 'bg-emerald-500/20', 'bg-amber-500/20', 'bg-violet-500/20']

export function JourneyPanel({ panel, active = true, highlight = false, phaseNote }: { panel: Panel; active?: boolean; highlight?: boolean; phaseNote?: string }) {
  const isLoop = panel.id === 'loop'
  const readyLinks = panel.modules.filter((m) => {
    const [, track = '', slug = ''] = m.href.split('/')
    return findModule(track, slug)?.status === 'ready'
  })
  return (
    <article
      className={`flex h-full flex-col rounded-xl border p-4 ${
        highlight ? 'border-cyan-400/70 bg-cyan-400/[0.04]' : isLoop ? 'border-emerald-500/50 bg-emerald-500/[0.04]' : active ? 'border-slate-800 bg-slate-950/60' : 'border-dashed border-slate-800 bg-transparent'
      }`}
      aria-label={`Step ${panel.n}: ${panel.title}`}
    >
      <header className="flex items-start gap-3">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 font-mono text-sm font-bold ${
            isLoop ? 'border-emerald-400 text-emerald-300' : active ? 'border-slate-200 text-slate-100' : 'border-slate-600 text-slate-400'
          }`}
        >
          {isLoop ? '↻' : panel.n}
        </span>
        <div className="min-w-0">
          <h3 className={`font-semibold ${active || isLoop ? 'text-slate-50' : 'text-slate-300'}`}>
            {isLoop && <span className="mr-1 font-mono text-sm text-emerald-400">9.</span>}
            {panel.title}
          </h3>
          <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] font-semibold tracking-wide uppercase">
            <span className={`rounded px-1.5 py-0.5 ${panel.learned ? 'bg-blue-500/15 text-blue-300' : 'bg-slate-800 text-slate-400'}`}>
              {panel.learned ? 'Learned weights' : 'No learned weights'}
            </span>
            <span className="rounded bg-violet-500/15 px-1.5 py-0.5 text-violet-300">{panel.runsOn}</span>
            {phaseNote && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300">{phaseNote}</span>}
          </div>
        </div>
      </header>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">{panel.what}</p>
      {panel.example && <pre className="mt-2 overflow-x-auto rounded-md bg-slate-900 p-2 font-mono text-[11px] leading-snug whitespace-pre-wrap text-cyan-200">{panel.example}</pre>}
      {panel.tokens && (
        <div className="mt-2 rounded-md bg-slate-900 p-2">
          <div className="flex flex-wrap gap-1">
            {panel.tokens.slice(0, 48).map((t, i) => (
              <span key={i} className={`rounded px-1 font-mono text-[11px] text-slate-100 ${TOKEN_SHADES[i % TOKEN_SHADES.length]}`} title={`ID ${t.id}`}>
                <span className="whitespace-pre">{t.text.replace(/ /g, '·').replace(/\n/g, '↵')}</span>
                <span className="ml-1 text-[9px] text-slate-400">{t.id}</span>
              </span>
            ))}
            {panel.tokens.length > 48 && <span className="text-[11px] text-slate-500">+{panel.tokens.length - 48} more</span>}
          </div>
          <p className="mt-1.5 font-mono text-[11px]" style={{ color: CONCEPT.tokens }}>
            T = {panel.tokens.length} tokens from your text (the chat template adds a few special tokens)
          </p>
          {panel.tokens.some((t) => t.text.includes('\uFFFD')) && (
            <p className="mt-1 text-[11px] text-slate-400">
              Pieces shown as {'\uFFFD'} are not errors: BPE works on bytes, so one character in scripts like Devanagari can be split across several tokens.
            </p>
          )}
        </div>
      )}
      <dl className="mt-3 flex flex-col gap-2 text-xs">
        {panel.inputs.length > 0 && <TensorRow label="In" tensors={panel.inputs} />}
        {panel.weights.length > 0 && <TensorRow label="Parts" tensors={panel.weights} />}
        <TensorRow label="Out" tensors={panel.outputs} />
      </dl>
      {readyLinks.length > 0 && (
        <div className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-3 text-xs">
          {readyLinks.map((m) => (
            <Link key={m.href} to={m.href} className="text-sky-300 hover:underline">
              {m.label} &rarr;
            </Link>
          ))}
        </div>
      )}
    </article>
  )
}

function TensorRow({ label, tensors }: { label: string; tensors: Panel['inputs'] }) {
  return (
    <div className="flex items-start gap-2">
      <dt className="w-10 shrink-0 pt-0.5 text-slate-500">{label}</dt>
      <dd className="flex flex-wrap gap-1">
        {tensors.map((t) => (
          <ShapeTag key={t.name} name={t.name} shape={t.shape} concept={t.concept} />
        ))}
      </dd>
    </div>
  )
}
