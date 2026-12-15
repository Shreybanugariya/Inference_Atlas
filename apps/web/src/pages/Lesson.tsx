import { Suspense, lazy, useEffect, type ComponentType } from 'react'
import { Link, useParams } from 'react-router'
import { MDXProvider } from '@mdx-js/react'
import { ALL_MODULES, findModule, moduleHref, neighbours, type ModuleRef } from '@/content/curriculum'
import { LESSONS } from '@/content/lessons'
import { LessonContext } from '@/components/lesson/LessonContext'
import { MarkComplete } from '@/components/lesson/MarkComplete'
import { PipelineMap } from '@/components/lesson/PipelineMap'
import { mdxComponents } from '@/components/lesson/mdxComponents'
import { progress } from '@/lib/progress/store'
import { NotFound } from './NotFound'

// Created once at module load, so React sees a stable component per lesson.
const LAZY_LESSONS: Record<string, ComponentType> = Object.fromEntries(Object.entries(LESSONS).map(([id, load]) => [id, lazy(load)]))

export function Lesson() {
  const { track = '', slug = '' } = useParams()
  const mod = findModule(track, slug)
  const id = `${track}/${slug}`

  useEffect(() => {
    if (mod) progress.visit(id)
  }, [mod, id])

  if (!mod) return <NotFound />
  const Content = LAZY_LESSONS[id]
  const { prev, next } = neighbours(id)

  return (
    <LessonContext.Provider value={{ moduleId: id }}>
      <article className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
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

        <footer className="mt-14 flex flex-col gap-6 border-t border-slate-800 pt-6">
          {Content && <MarkComplete moduleId={id} />}
          <div className="flex justify-between gap-4 text-sm">
            {prev ? (
              <Link to={moduleHref(prev)} className="text-slate-400 hover:text-slate-100">
                &larr; {prev.title}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={moduleHref(next)} className="text-right text-slate-400 hover:text-slate-100">
                {next.title} &rarr;
              </Link>
            )}
          </div>
        </footer>
      </article>
    </LessonContext.Provider>
  )
}

function Planned({ mod }: { mod: ModuleRef }) {
  return (
    <div className="mt-8 rounded-xl border border-dashed border-slate-700 p-6">
      <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Planned</p>
      <p className="mt-2 text-slate-300">This lesson is on the roadmap but not written yet. What it will cover:</p>
      <p className="mt-2 text-slate-100">{mod.summary}</p>
      <p className="mt-4 text-sm text-slate-500">The full spec is in docs/ROADMAP.md.</p>
    </div>
  )
}
