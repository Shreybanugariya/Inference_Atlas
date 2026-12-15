import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ALL_MODULES, TRACKS, moduleHref } from '@/content/curriculum'
import { progress, useProgress } from '@/lib/progress/store'
import { currentStreak, dayKey, heatmapDays, longestStreak } from '@/lib/progress/streak'

export function Home() {
  const data = useProgress()
  const today = new Date()
  const streak = currentStreak(data.activity, today)
  const best = longestStreak(data.activity)
  const last = data.lastVisited ? ALL_MODULES.find((m) => m.id === data.lastVisited!.moduleId) : undefined
  const inferenceModules = ALL_MODULES.filter((m) => m.track.id === 'inference')
  const nextReady = inferenceModules.find((m) => m.status === 'ready' && !data.completed[m.id])
  const nextPlanned = inferenceModules.find((m) => m.status === 'planned')
  const todays = nextReady ?? nextPlanned

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
      <p className="text-xs font-semibold tracking-wider text-sky-400 uppercase">{today.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">From silicon to sentence</h1>
      <p className="mt-3 max-w-2xl text-slate-400">
        Inference engineering, GPU hardware, fine-tuning, and data-intensive systems, one interactive lesson at a time.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <section className="rounded-xl border border-sky-500/30 bg-sky-500/[0.04] p-5 md:col-span-2">
          <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Today&rsquo;s lesson</h2>
          {todays ? (
            <>
              <p className="mt-2 text-xl font-semibold text-slate-50">{todays.title}</p>
              <p className="mt-1 text-sm text-slate-400">{todays.summary}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link to={moduleHref(todays)} className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400">
                  {todays.status === 'ready' ? `Start (${todays.minutes} min)` : 'See what is planned'}
                </Link>
                {last && last.id !== todays.id && (
                  <Link to={moduleHref(last)} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800">
                    Continue: {last.title}
                  </Link>
                )}
              </div>
            </>
          ) : (
            <p className="mt-2 text-slate-300">Everything written so far is done. New lessons appear here as they ship.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-5">
          <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Streak</h2>
          <p className="mt-2 font-mono text-4xl text-slate-50">
            {streak}
            <span className="ml-1 text-base text-slate-500">{streak === 1 ? 'day' : 'days'}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Longest: {best} days. Completing a lesson, answering a quiz, or writing an explain-back counts.</p>
        </section>
      </div>

      <section className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-5">
        <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Last 18 weeks</h2>
        <Heatmap activity={data.activity} today={today} />
      </section>

      <Link to="/journey" className="mt-4 block rounded-xl border border-cyan-500/30 bg-cyan-500/[0.04] p-5 hover:border-cyan-400/60">
        <p className="text-xs font-semibold tracking-wider text-cyan-400 uppercase">Start here</p>
        <p className="mt-1 text-lg font-semibold text-slate-50">The prompt to output assembly guide &rarr;</p>
        <p className="mt-1 text-sm text-slate-400">The nine steps from your text to a streamed token, with real tensor shapes. Every lesson plugs into this map.</p>
      </Link>

      <h2 className="mt-12 text-sm font-semibold tracking-wider text-slate-500 uppercase">Tracks</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {TRACKS.map((t) => {
          const mods = t.parts.flatMap((p) => p.modules)
          const ready = mods.filter((m) => m.status === 'ready').length
          const done = mods.filter((m) => data.completed[`${t.id}/${m.slug}`]).length
          return (
            <Link key={t.id} to={`/${t.id}`} className="rounded-xl border border-slate-800 bg-slate-950/60 p-5 hover:border-slate-600">
              <p className="font-semibold text-slate-50">{t.title}</p>
              <p className="mt-1 text-sm text-slate-400">{t.tagline}</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full bg-emerald-400" style={{ width: `${(done / mods.length) * 100}%` }} />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {done} done, {ready} ready, {mods.length} lessons planned
              </p>
            </Link>
          )
        })}
      </div>

      <ProgressBackup />
    </div>
  )
}

function Heatmap({ activity, today }: { activity: Record<string, number>; today: Date }) {
  const cols = heatmapDays(today, 18)
  const todayKey = dayKey(today)
  const level = (n: number) => (n === 0 ? 'bg-slate-800/70' : n < 2 ? 'bg-emerald-900' : n < 4 ? 'bg-emerald-700' : 'bg-emerald-400')
  return (
    <div className="mt-3 overflow-x-auto">
      <div className="flex gap-1" role="img" aria-label="Learning activity heatmap">
        {cols.map((col, i) => (
          <div key={i} className="flex flex-col gap-1">
            {col.map((k) => (
              <div
                key={k}
                title={`${k}: ${activity[k] ?? 0} actions`}
                className={`h-3 w-3 rounded-[3px] ${k > todayKey ? 'bg-transparent' : level(activity[k] ?? 0)} ${k === todayKey ? 'ring-1 ring-sky-400' : ''}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function ProgressBackup() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const download = () => {
    const blob = new Blob([progress.exportJson()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `inference-atlas-progress-${dayKey(new Date())}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <section className="mt-12 rounded-xl border border-slate-800 p-5 text-sm">
      <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Your progress</h2>
      <p className="mt-2 text-slate-400">Saved in this browser only. Export it to move between devices until accounts arrive.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={download} className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-200 hover:bg-slate-800">
          Export JSON
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-200 hover:bg-slate-800">
          Import JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (!f) return
            try {
              progress.importJson(await f.text())
              setMsg('Imported.')
            } catch (err) {
              setMsg(err instanceof Error ? err.message : 'Import failed.')
            }
            e.target.value = ''
          }}
        />
        {msg && <span className="text-slate-400">{msg}</span>}
      </div>
    </section>
  )
}
