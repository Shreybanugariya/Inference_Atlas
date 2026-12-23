import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ALL_MODULES, TRACKS, moduleHref } from '@/content/curriculum'
import { HeroArt, HeroArtCompact } from '@/components/ui/HeroArt'
import { CorePath } from '@/components/ui/CorePath'
import { progress, useProgress } from '@/lib/progress/store'
import { cardStates, dueCards } from '@/lib/review'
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
  const due = dueCards(data.quiz, today)
  const scheduled = cardStates(data.quiz)
  const nextDue = scheduled.map((c) => c.dueOn).sort()[0]
  const lessonsDone = Object.keys(data.completed).length
  const answered = new Set(data.quiz.map((a) => `${a.moduleId}::${a.questionId}`)).size
  // First visit: lead with the lesson and the journey; stats appear once there is something to show.
  const isNew = !last && data.quiz.length === 0 && lessonsDone === 0 && Object.keys(data.activity).length === 0

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
      <p className="text-xs font-semibold tracking-wider text-sky-400 uppercase">{today.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">From silicon to sentence</h1>
      <p className="mt-3 max-w-2xl text-slate-400">Inference engineering, GPU hardware, fine-tuning, and data-intensive systems, one interactive lesson at a time.</p>

      <Link to="/journey" className="mt-6 block rounded-2xl border border-slate-800 bg-slate-950/50 p-3 transition-colors hover:border-cyan-500/50 sm:p-5" aria-label="Open the prompt to output journey">
        <div className="hidden sm:block">
          <HeroArt />
        </div>
        <div className="sm:hidden">
          <HeroArtCompact />
        </div>
        <p className="mt-2 text-sm text-slate-400">
          <span className="font-medium text-cyan-300">Start here:</span> the nine steps from your text to a streamed token, with real tensor shapes &rarr;
        </p>
      </Link>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <section className={`flex flex-col rounded-xl border border-sky-500/30 bg-sky-500/[0.04] p-5 ${isNew ? 'md:col-span-3' : 'md:col-span-2'}`}>
          <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Today&rsquo;s lesson</h2>
          {todays ? (
            <>
              <p className="mt-2 text-xl font-semibold text-slate-50">{todays.title}</p>
              <p className="mt-1 text-sm text-slate-400">{todays.summary}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link to={moduleHref(todays)} className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400">
                  {todays.status === 'ready' ? `Start (${todays.minutes} min)` : 'See what is coming'}
                </Link>
              </div>
            </>
          ) : (
            <p className="mt-2 text-slate-300">Everything written so far is done. New lessons appear here as they ship.</p>
          )}
          {last && (
            <p className="mt-auto pt-4 text-sm text-slate-400">
              Continue where you left off:{' '}
              <Link to={moduleHref(last)} className="text-sky-300 hover:underline">
                {last.title}
              </Link>
              {data.completed[last.id] && <span className="text-emerald-400"> (done)</span>}
            </p>
          )}
        </section>

        {!isNew && <section className="flex flex-col rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/[0.04] p-5">
          <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Due for review</h2>
          <p className="mt-2 font-mono text-4xl text-slate-50">
            {due.length}
            <span className="ml-2 text-base text-slate-500">{due.length === 1 ? 'card' : 'cards'}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {scheduled.length === 0
              ? 'Quiz answers come back on a schedule: 1, 2, 4, 7, 15, then 30 days.'
              : due.length === 0
                ? `Nothing due. Next card on ${nextDue}.`
                : `${scheduled.length} cards in rotation.`}
          </p>
          {due.length > 0 && (
            <Link to="/review" className="mt-auto rounded-lg bg-fuchsia-500 px-4 py-2 text-center text-sm font-semibold text-slate-950 hover:bg-fuchsia-400">
              Review now
            </Link>
          )}
        </section>}
      </div>

      <CorePath />

      {!isNew && <section className="mt-4 flex flex-col gap-6 rounded-xl border border-slate-800 bg-slate-950/60 p-5 lg:flex-row lg:items-center">
        <div className="grid shrink-0 grid-cols-4 gap-4 lg:grid-cols-2 lg:gap-x-8">
          <Stat label="Streak" value={streak} unit={streak === 1 ? 'day' : 'days'} />
          <Stat label="Longest" value={best} unit="days" />
          <Stat label="Lessons" value={lessonsDone} unit="done" />
          <Stat label="Questions" value={answered} unit="answered" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="mb-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">Last 26 weeks</h2>
          <Heatmap activity={data.activity} today={today} />
        </div>
      </section>}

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

function Stat({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div>
      <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">{label}</p>
      <p className="font-mono text-2xl text-slate-50">
        {value}
        <span className="ml-1 text-xs text-slate-500">{unit}</span>
      </p>
    </div>
  )
}

function Heatmap({ activity, today }: { activity: Record<string, number>; today: Date }) {
  const cols = heatmapDays(today, 26)
  const todayKey = dayKey(today)
  const level = (n: number) => (n === 0 ? 'bg-slate-800/70' : n < 2 ? 'bg-emerald-900' : n < 4 ? 'bg-emerald-700' : 'bg-emerald-400')
  return (
    <div className="overflow-x-auto" dir="rtl">
      <div className="grid w-full min-w-[26rem] grid-flow-col grid-rows-7 gap-[3px]" dir="ltr" role="img" aria-label="Learning activity heatmap">
        {cols.flat().map((k) => (
          <div
            key={k}
            title={`${k}: ${activity[k] ?? 0} actions`}
            className={`aspect-square rounded-[3px] ${k > todayKey ? 'bg-transparent' : level(activity[k] ?? 0)} ${k === todayKey ? 'ring-1 ring-sky-400' : ''}`}
          />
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
