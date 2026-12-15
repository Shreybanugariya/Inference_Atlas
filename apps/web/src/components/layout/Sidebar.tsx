import { useState } from 'react'
import { Link, NavLink, useParams } from 'react-router'
import { TRACKS } from '@/content/curriculum'
import { useProgress } from '@/lib/progress/store'

export function Sidebar() {
  const params = useParams()
  const [openTrack, setOpenTrack] = useState<string>(params.track ?? 'inference')
  const { completed } = useProgress()
  const activeTrack = params.track ?? openTrack

  return (
    <nav className="flex flex-col gap-1 p-4 text-sm" aria-label="Curriculum">
      <Link to="/" className="mb-3 flex items-center gap-2 px-2">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-7 w-7" />
        <span className="font-semibold tracking-tight text-slate-50">Inference Atlas</span>
      </Link>
      <NavItem to="/" end>
        Today
      </NavItem>
      <NavItem to="/journey">Prompt to output journey</NavItem>
      <div className="my-3 border-t border-slate-800" />
      {TRACKS.map((t) => {
        const isOpen = activeTrack === t.id
        const mods = t.parts.flatMap((p) => p.modules)
        const done = mods.filter((m) => completed[`${t.id}/${m.slug}`]).length
        return (
          <div key={t.id} className="mb-1">
            <button
              type="button"
              onClick={() => setOpenTrack(isOpen ? '' : t.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left font-medium text-slate-200 hover:bg-slate-800/60"
            >
              <span>{t.title}</span>
              <span className="font-mono text-[11px] text-slate-500">
                {done}/{mods.length}
              </span>
            </button>
            {isOpen && (
              <div className="mt-1 ml-2 border-l border-slate-800 pl-2">
                {t.parts.map((part) => (
                  <div key={part.id} className="mb-2">
                    <div className="px-2 pt-2 pb-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">{part.title}</div>
                    {part.modules.map((m) => {
                      const id = `${t.id}/${m.slug}`
                      return (
                        <NavLink
                          key={m.slug}
                          to={`/${id}`}
                          className={({ isActive }) =>
                            `flex items-start gap-2 rounded-md px-2 py-1 leading-snug ${isActive ? 'bg-sky-500/10 text-sky-200' : m.status === 'ready' ? 'text-slate-300 hover:bg-slate-800/60' : 'text-slate-500 hover:bg-slate-800/40'}`
                          }
                        >
                          <span
                            className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${completed[id] ? 'bg-emerald-400' : m.status === 'ready' ? 'bg-sky-400' : 'bg-slate-700'}`}
                            aria-hidden
                          />
                          <span>{m.title}</span>
                        </NavLink>
                      )
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
      <div className="mt-4 flex flex-wrap gap-3 px-2 text-[11px] text-slate-500">
        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-sky-400" />ready</span>
        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />done</span>
        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-slate-700" />planned</span>
      </div>
    </nav>
  )
}

function NavItem({ to, end, children }: { to: string; end?: boolean; children: React.ReactNode }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `rounded-md px-2 py-1.5 ${isActive ? 'bg-sky-500/10 text-sky-200' : 'text-slate-300 hover:bg-slate-800/60'}`}>
      {children}
    </NavLink>
  )
}
