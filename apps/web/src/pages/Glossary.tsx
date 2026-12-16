import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { findModule } from '@/content/curriculum'
import { GLOSSARY } from '@/content/glossary'

export function Glossary() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'center' })
  }, [hash])
  const terms = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term))
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-50">Glossary</h1>
      <p className="mt-2 text-slate-400">Short definitions. Dotted-underlined terms in lessons open these as hover cards.</p>
      <dl className="mt-8 flex flex-col gap-3">
        {terms.map((t) => {
          const [, track = '', slug = ''] = t.href?.split('/') ?? []
          const lesson = t.href ? findModule(track, slug) : undefined
          return (
            <div key={t.id} id={t.id} className={`scroll-mt-24 rounded-xl border p-4 ${hash === `#${t.id}` ? 'border-sky-500/60 bg-sky-500/5' : 'border-slate-800'}`}>
              <dt className="font-semibold text-slate-50">
                {t.term}
                {t.expansion && <span className="font-normal text-slate-400">: {t.expansion}</span>}
              </dt>
              <dd className="mt-1 text-sm text-slate-300">{t.short}</dd>
              {lesson && (
                <dd className="mt-2 text-xs">
                  {lesson.status === 'ready' ? (
                    <Link to={t.href!} className="text-sky-300 hover:underline">
                      Lesson: {lesson.title} &rarr;
                    </Link>
                  ) : (
                    <span className="text-slate-500">Lesson coming: {lesson.title}</span>
                  )}
                </dd>
              )}
            </div>
          )
        })}
      </dl>
    </div>
  )
}
