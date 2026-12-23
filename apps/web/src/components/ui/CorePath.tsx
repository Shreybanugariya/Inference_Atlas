import { Link } from 'react-router'
import { ALL_MODULES, CORE_PATH, moduleHref } from '@/content/curriculum'
import { useProgress } from '@/lib/progress/store'

/** Metro-line view of the Core path with "you are here". */
export function CorePath() {
  const { completed } = useProgress()
  const mods = CORE_PATH.map((id) => ALL_MODULES.find((m) => m.id === id)!).filter(Boolean)
  const here = mods.find((m) => m.status === 'ready' && !completed[m.id])
  const done = mods.filter((m) => completed[m.id]).length
  const ready = mods.filter((m) => m.status === 'ready').length
  return (
    <section className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-5" aria-labelledby="core-path-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="core-path-title" className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
          Core path: how LLMs work and how they are served
        </h2>
        <p className="text-xs text-slate-500">
          {done} of {mods.length} done, {ready} ready
        </p>
      </div>
      <ol className="mt-4 grid gap-x-3 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        {mods.map((m, i) => {
          const isDone = Boolean(completed[m.id])
          const isHere = here?.id === m.id
          const isReady = m.status === 'ready'
          return (
            <li key={m.id} className="flex items-stretch gap-2.5">
              <span className="flex flex-col items-center">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 font-mono text-[10px] font-bold ${
                    isDone ? 'border-emerald-400 bg-emerald-400 text-slate-950' : isHere ? 'border-sky-400 bg-sky-400/20 text-sky-200' : isReady ? 'border-sky-400/60 text-sky-300' : 'border-slate-700 text-slate-600'
                  }`}
                  aria-hidden
                >
                  {isDone ? '\u2713' : i + 1}
                </span>
              </span>
              {isReady ? (
                <Link to={moduleHref(m)} className={`text-sm leading-snug ${isHere ? 'font-semibold text-sky-200' : isDone ? 'text-slate-400' : 'text-slate-200'} hover:underline`}>
                  {m.title}
                  {isHere && <span className="ml-1.5 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200 uppercase">you are here</span>}
                </Link>
              ) : (
                <span className="text-sm leading-snug text-slate-500">
                  {m.title} <span className="text-[10px] uppercase">soon</span>
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
