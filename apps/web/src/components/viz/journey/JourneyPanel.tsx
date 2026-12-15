import { Link } from 'react-router'
import { ShapeTag } from '@/components/lesson/ShapeTag'
import { findModule } from '@/content/curriculum'
import type { Panel } from './journeyData'

export function JourneyPanel({ panel, active = true, highlight = false }: { panel: Panel; active?: boolean; highlight?: boolean }) {
  return (
    <article
      className={`flex h-full flex-col rounded-xl border p-4 transition-opacity ${
        highlight ? 'border-cyan-400/70 bg-cyan-400/[0.04]' : 'border-slate-800 bg-slate-950/60'
      } ${active ? '' : 'opacity-35'}`}
      aria-label={`Step ${panel.n}: ${panel.title}`}
    >
      <header className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-slate-200 font-mono text-sm font-bold text-slate-100">{panel.n}</span>
        <div className="min-w-0">
          <h3 className="font-semibold text-slate-50">{panel.title}</h3>
          <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] font-semibold tracking-wide uppercase">
            <span className={`rounded px-1.5 py-0.5 ${panel.learned ? 'bg-blue-500/15 text-blue-300' : 'bg-slate-800 text-slate-400'}`}>
              {panel.learned ? 'Learned weights' : 'No learned weights'}
            </span>
            <span className="rounded bg-violet-500/15 px-1.5 py-0.5 text-violet-300">{panel.runsOn}</span>
          </div>
        </div>
      </header>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">{panel.what}</p>
      {panel.example && <pre className="mt-2 overflow-x-auto rounded-md bg-slate-900 p-2 font-mono text-[11px] leading-snug whitespace-pre-wrap text-cyan-200">{panel.example}</pre>}
      <dl className="mt-3 flex flex-col gap-2 text-xs">
        {panel.inputs.length > 0 && <TensorRow label="In" tensors={panel.inputs} />}
        {panel.weights.length > 0 && <TensorRow label="Parts" tensors={panel.weights} />}
        <TensorRow label="Out" tensors={panel.outputs} />
      </dl>
      <div className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-3 text-xs">
        {panel.modules.map((m) => {
          const [, track = '', slug = ''] = m.href.split('/')
          const ready = findModule(track, slug)?.status === 'ready'
          return (
            <Link key={m.href} to={m.href} className={ready ? 'text-sky-300 hover:underline' : 'text-slate-500 hover:text-slate-300'}>
              {m.label}
              {!ready && ' (planned)'} &rarr;
            </Link>
          )
        })}
      </div>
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
