import { useState } from 'react'
import { CreatorCredit } from '@/components/ui/CreatorCredit'
import { Link, NavLink, useParams } from 'react-router'
import { TRACKS, type TrackId } from '@/content/curriculum'
import { useProgress } from '@/lib/progress/store'
import { dueCards } from '@/lib/review'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { Wordmark } from '@/components/ui/Logo'

const HIDE_KEY = 'inference-atlas:hide-planned'
const SHORT: Record<TrackId, string> = { inference: 'Inference', hardware: 'Hardware', finetune: 'Fine-tuning', ddia: 'DDIA' }

/** Planned lessons are hidden by default until more of the course is written. */
function readHide(): boolean {
  try {
    return localStorage.getItem(HIDE_KEY) !== '0'
  } catch {
    return true
  }
}

export function Sidebar({ onSearch }: { onSearch: () => void }) {
  const params = useParams()
  const routeTrack = TRACKS.find((t) => t.id === params.track)?.id
  const [picked, setPicked] = useState<TrackId>('inference')
  const [hidePlanned, setHidePlanned] = useState(readHide)
  const { completed, quiz } = useProgress()
  const due = dueCards(quiz, new Date()).length
  const trackId = routeTrack ?? picked
  const track = TRACKS.find((t) => t.id === trackId)!

  const toggleHide = () => {
    setHidePlanned((h) => {
      try {
        localStorage.setItem(HIDE_KEY, h ? '0' : '1')
      } catch {
        // ignore
      }
      return !h
    })
  }

  return (
    <nav className="flex flex-col gap-1 p-4 text-sm" aria-label="Main">
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <Link to="/">
          <Wordmark />
        </Link>
      </div>
      <button
        type="button"
        onClick={onSearch}
        className="mb-2 flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2 text-left text-slate-500 hover:border-slate-700 hover:text-slate-300"
      >
        <span>Search lessons, terms</span>
        <kbd className="rounded border border-slate-700 px-1.5 font-mono text-[10px]">Ctrl K</kbd>
      </button>
      <NavItem to="/" end>
        Today
      </NavItem>
      <NavItem to="/review">
        <span className="flex w-full items-center justify-between">
          Review
          {due > 0 && <span className="rounded-full bg-fuchsia-500/20 px-2 text-[11px] font-semibold text-fuchsia-300">{due} due</span>}
        </span>
      </NavItem>
      <NavItem to="/journey">Prompt to output journey</NavItem>
      <NavItem to="/glossary">Glossary</NavItem>

      <div className="mt-4 mb-2 grid grid-cols-2 gap-1.5" role="tablist" aria-label="Tracks">
        {TRACKS.map((t) => {
          const mods = t.parts.flatMap((p) => p.modules)
          const done = mods.filter((m) => completed[`${t.id}/${m.slug}`]).length
          const on = t.id === trackId
          return (
            <Link
              key={t.id}
              to={`/${t.id}`}
              role="tab"
              aria-selected={on}
              onClick={() => setPicked(t.id)}
              className={`rounded-lg border px-2.5 py-2 ${on ? 'border-sky-500/60 bg-sky-500/10 text-sky-100' : 'border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'}`}
            >
              <span className="block text-[13px] font-medium">{SHORT[t.id]}</span>
              <span className="block font-mono text-[10px] text-slate-500">
                {done}/{mods.length} done
              </span>
            </Link>
          )
        })}
      </div>

      <div className="flex items-center justify-between px-2 pt-1">
        <span className="text-xs font-semibold text-slate-300">{track.title}</span>
        <button type="button" onClick={toggleHide} aria-pressed={hidePlanned} className="text-[11px] text-slate-500 underline-offset-2 hover:text-slate-300 hover:underline">
          {hidePlanned ? 'Show planned' : 'Hide planned'}
        </button>
      </div>

      <div className="mt-1">
        {hidePlanned && track.parts.every((p) => p.modules.every((m) => m.status !== 'ready')) && (
          <p className="px-2 py-3 text-xs text-slate-500">No lessons in this track are ready yet.</p>
        )}
        {track.parts.map((part) => {
          const mods = hidePlanned ? part.modules.filter((m) => m.status === 'ready') : part.modules
          if (!mods.length) return null
          return (
            <div key={part.id} className="mb-2">
              <div className="px-2 pt-2 pb-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">{part.title}</div>
              {mods.map((m) => {
                const id = `${track.id}/${m.slug}`
                const ready = m.status === 'ready'
                return (
                  <NavLink
                    key={m.slug}
                    to={`/${id}`}
                    className={({ isActive }) =>
                      `flex items-start gap-2 rounded-md px-2 py-1 leading-snug ${
                        isActive ? 'bg-sky-500/10 text-sky-200' : ready ? 'font-medium text-slate-200 hover:bg-slate-800/60' : 'text-slate-500/80 hover:bg-slate-800/30 hover:text-slate-400'
                      }`
                    }
                  >
                    <span
                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${completed[id] ? 'bg-emerald-400' : ready ? 'bg-sky-400' : 'border border-slate-600'}`}
                      aria-hidden
                    />
                    <span className="flex-1">{m.title}</span>
                    {!ready && <span className="mt-0.5 shrink-0 rounded bg-slate-800/80 px-1 text-[9px] font-semibold tracking-wide text-slate-500 uppercase">soon</span>}
                  </NavLink>
                )
              })}
            </div>
          )
        })}
      </div>

      {hidePlanned && (
        <button type="button" onClick={toggleHide} className="mx-2 mt-1 rounded-md border border-dashed border-slate-800 px-2 py-1.5 text-left text-xs text-slate-500 hover:border-slate-700 hover:text-slate-300">
          + {track.parts.reduce((a, p) => a + p.modules.filter((m) => m.status !== 'ready').length, 0)} more lessons coming soon
        </button>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-slate-800 px-1 pt-4">
        <ThemeToggle />
        <span className="flex gap-2 text-[10px] text-slate-500">
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-sky-400" />ready</span>
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />done</span>
        </span>
      </div>
      <CreatorCredit />
    </nav>
  )
}

function NavItem({ to, end, children }: { to: string; end?: boolean; children: React.ReactNode }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `flex rounded-md px-2 py-1.5 ${isActive ? 'bg-sky-500/10 text-sky-200' : 'text-slate-300 hover:bg-slate-800/60'}`}>
      {children}
    </NavLink>
  )
}
