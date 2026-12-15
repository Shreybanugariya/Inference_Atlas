import { Link, useParams } from 'react-router'
import { findTrack } from '@/content/curriculum'
import { useProgress } from '@/lib/progress/store'
import { NotFound } from './NotFound'

export function TrackPage() {
  const { track = '' } = useParams()
  const t = findTrack(track)
  const { completed } = useProgress()
  if (!t) return <NotFound />
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-50">{t.title}</h1>
      <p className="mt-2 text-slate-400">{t.tagline}</p>
      {t.parts.map((part) => (
        <section key={part.id} className="mt-10">
          <h2 className="text-sm font-semibold tracking-wider text-slate-500 uppercase">{part.title}</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {part.modules.map((m) => {
              const id = `${t.id}/${m.slug}`
              return (
                <li key={m.slug}>
                  <Link
                    to={`/${id}`}
                    className={`block h-full rounded-xl border p-4 transition-colors hover:border-slate-600 ${m.status === 'ready' ? 'border-slate-700 bg-slate-900/60' : 'border-slate-800/80'}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className={`font-medium ${m.status === 'ready' ? 'text-slate-50' : 'text-slate-400'}`}>{m.title}</h3>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          completed[id] ? 'bg-emerald-500/15 text-emerald-300' : m.status === 'ready' ? 'bg-sky-500/15 text-sky-300' : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {completed[id] ? 'done' : m.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-400">{m.summary}</p>
                    <p className="mt-2 text-xs text-slate-500">{m.minutes} min</p>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
