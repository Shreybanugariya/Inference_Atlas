import { Suspense, lazy, useEffect, useRef, type ComponentType } from 'react'
import { Link, useParams } from 'react-router'
import { MDXProvider } from '@mdx-js/react'
import { ALL_MODULES, findModule, moduleHref, neighbours, type ModuleRef } from '@/content/curriculum'
import { LESSONS } from '@/content/lessons'
import { LessonContext } from '@/components/lesson/LessonContext'
import { LessonToc, LessonTocMobile } from '@/components/lesson/LessonToc'
import { MarkComplete } from '@/components/lesson/MarkComplete'
import { PipelineMap } from '@/components/lesson/PipelineMap'
import { mdxComponents } from '@/components/lesson/mdxComponents'
import { progress, useProgress } from '@/lib/progress/store'
import { NotFound } from './NotFound'

// Created once at module load, so React sees a stable component per lesson.
const LAZY_LESSONS: Record<string, ComponentType> = Object.fromEntries(Object.entries(LESSONS).map(([id, load]) => [id, lazy(load)]))

export function Lesson() {
  const { track = '', slug = '' } = useParams()
  const mod = findModule(track, slug)
  const id = `${track}/${slug}`
  const articleRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (mod) progress.visit(id)
  }, [mod, id])

  if (!mod) return <NotFound />
  const Content = LAZY_LESSONS[id]

  return (
    <LessonContext.Provider value={{ moduleId: id }}>
      <div className="mx-auto flex max-w-6xl justify-center gap-10 px-4 py-8 sm:px-8">
        <article ref={articleRef} className="w-full max-w-3xl min-w-0">
          <nav className="text-xs text-slate-500" aria-label="Breadcrumb">
            <Link to={`/${mod.track.id}`} className="hover:text-slate-300">
              {mod.track.title}
            </Link>
            <span className="mx-1.5">/</span>
            <span>{mod.part.title}</span>
          </nav>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">{mod.title}</h1>
          <p className="mt-3 text-lg text-slate-400">{mod.summary}</p>
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
            <span>{mod.minutes} min</span>
            {mod.covers && <span>Answers: {mod.covers}</span>}
            {mod.prereqs && mod.prereqs.length > 0 && (
              <span>
                Before this:{' '}
                {mod.prereqs.map((p, i) => {
                  const m = ALL_MODULES.find((x) => x.id === p)
                  return m ? (
                    <span key={p}>
                      {i > 0 && ', '}
                      <Link to={moduleHref(m)} className="text-sky-300 hover:underline">
                        {m.title}
                      </Link>
                    </span>
                  ) : null
                })}
              </span>
            )}
          </div>

          <h2 className="sr-only">Where you are</h2>
          <PipelineMap journey={mod.journey} hardware={mod.hardware} />
          {Content && <LessonTocMobile articleRef={articleRef} />}

          {Content ? (
            <div className="lesson">
              <MDXProvider components={mdxComponents}>
                <Suspense fallback={<p className="py-10 text-slate-500">Loading lesson...</p>}>
                  <Content />
                </Suspense>
              </MDXProvider>
            </div>
          ) : (
            <Planned mod={mod} />
          )}

          <LessonFooter mod={mod} hasContent={Boolean(Content)} />
        </article>
        {Content && (
          <aside className="hidden w-56 shrink-0 xl:block">
            <LessonToc moduleId={id} articleRef={articleRef} />
          </aside>
        )}
      </div>
    </LessonContext.Provider>
  )
}

function LessonFooter({ mod, hasContent }: { mod: ModuleRef; hasContent: boolean }) {
  const { completed } = useProgress()
  const { prev, next } = neighbours(mod.id)
  const trackMods = ALL_MODULES.filter((m) => m.track.id === mod.track.id)
  const done = trackMods.filter((m) => completed[m.id]).length
  const leftAll = trackMods.filter((m) => !completed[m.id]).reduce((a, m) => a + m.minutes, 0)
  const leftReady = trackMods.filter((m) => !completed[m.id] && m.status === 'ready').reduce((a, m) => a + m.minutes, 0)
  const fmt = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`)

  return (
    <footer className="mt-14 flex flex-col gap-6 border-t border-slate-800 pt-6">
      {hasContent && <MarkComplete moduleId={mod.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        {prev ? <NavCard label="Previous" m={prev} /> : <span className="hidden sm:block" />}
        {next && <NavCard label="Next" m={next} align="right" />}
      </div>
      <div>
        <div className="flex justify-between text-xs text-slate-500">
          <span>
            {mod.track.title}: {done} of {trackMods.length} done
          </span>
          <span>
            {fmt(leftReady)} ready to study, about {fmt(leftAll)} for the whole track
          </span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full bg-emerald-400" style={{ width: `${(done / trackMods.length) * 100}%` }} />
        </div>
      </div>
    </footer>
  )
}

function NavCard({ label, m, align = 'left' }: { label: string; m: ModuleRef; align?: 'left' | 'right' }) {
  const ready = m.status === 'ready'
  return (
    <Link
      to={moduleHref(m)}
      className={`rounded-xl border border-slate-800 p-4 hover:border-slate-600 hover:bg-slate-900/50 ${align === 'right' ? 'sm:text-right' : ''}`}
    >
      <span className="text-xs text-slate-500">
        {align === 'left' ? '← ' : ''}
        {label}
        {align === 'right' ? ' →' : ''}
      </span>
      <span className={`mt-1 block font-medium ${ready ? 'text-slate-100' : 'text-slate-400'}`}>{m.title}</span>
      <span className="mt-1 block text-xs text-slate-500">
        {m.minutes} min{!ready && ' · soon'}
      </span>
    </Link>
  )
}

function Planned({ mod }: { mod: ModuleRef }) {
  return (
    <div className="mt-8 rounded-xl border border-dashed border-slate-700 p-6">
      <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Coming soon</p>
      <p className="mt-2 text-slate-300">This lesson is on the roadmap but not written yet. What it will cover:</p>
      <p className="mt-2 text-slate-100">{mod.summary}</p>
      <p className="mt-4 text-sm text-slate-500">The full spec is in docs/ROADMAP.md.</p>
    </div>
  )
}
