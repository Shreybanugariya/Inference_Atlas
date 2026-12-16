import { useEffect, useState, type RefObject } from 'react'
import { questionCount } from '@/content/quizBank'
import { useProgress } from '@/lib/progress/store'

interface Heading {
  id: string
  text: string
}

/** Collects the lesson's h2 headings once the lazy MDX has rendered. */
export function useHeadings(ref: RefObject<HTMLElement | null>): Heading[] {
  const [headings, setHeadings] = useState<Heading[]>([])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => {
      const hs = Array.from(el.querySelectorAll<HTMLHeadingElement>('.lesson > h2[id]')).map((h) => ({ id: h.id, text: h.textContent ?? '' }))
      setHeadings((prev) => (prev.length === hs.length && prev.every((p, i) => p.id === hs[i]?.id) ? prev : hs))
    }
    read()
    const mo = new MutationObserver(read)
    mo.observe(el, { childList: true, subtree: true })
    return () => mo.disconnect()
  }, [ref])
  return headings
}

/** Reading progress (0..1) through the article and the furthest heading scrolled past. */
function useScrollState(ref: RefObject<HTMLElement | null>, headings: Heading[]) {
  const [state, setState] = useState({ progress: 0, activeIdx: -1, maxIdx: -1 })
  useEffect(() => {
    const onScroll = () => {
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const total = rect.height - window.innerHeight
      const progress = total <= 0 ? 1 : Math.min(1, Math.max(0, -rect.top / total))
      let activeIdx = -1
      headings.forEach((h, i) => {
        const node = document.getElementById(h.id)
        if (node && node.getBoundingClientRect().top < window.innerHeight * 0.35) activeIdx = i
      })
      setState((s) => ({ progress, activeIdx, maxIdx: Math.max(s.maxIdx, activeIdx) }))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [ref, headings])
  return state
}

export function LessonToc({ moduleId, articleRef }: { moduleId: string; articleRef: RefObject<HTMLElement | null> }) {
  const headings = useHeadings(articleRef)
  const { progress: pct, activeIdx, maxIdx } = useScrollState(articleRef, headings)
  const data = useProgress()
  const answered = new Set(data.quiz.filter((a) => a.moduleId === moduleId).map((a) => a.questionId)).size
  const totalQ = questionCount(moduleId)
  const noted = Boolean(data.notes[moduleId])

  return (
    <>
      {/* Thin reading bar along the top edge, every screen size */}
      <div className="fixed top-14 right-0 left-0 z-20 h-0.5 bg-transparent lg:top-0 lg:left-72" aria-hidden>
        <div className="h-full bg-sky-400 transition-[width] duration-150" style={{ width: `${pct * 100}%` }} />
      </div>
      {headings.length > 0 && (
        <nav aria-label="On this page" className="sticky top-8 hidden max-h-[calc(100dvh-4rem)] overflow-y-auto xl:block">
          <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">On this page</p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Reading progress">
            <div className="h-full bg-sky-400" style={{ width: `${pct * 100}%` }} />
          </div>
          <p className="mt-1 font-mono text-[10px] text-slate-500">{Math.round(pct * 100)}% read</p>
          <ol className="mt-3 flex flex-col gap-0.5 border-l border-slate-800 text-[13px]">
            {headings.map((h, i) => {
              const isQuiz = /check yourself/i.test(h.text)
              const done = isQuiz ? totalQ > 0 && answered >= totalQ : i < maxIdx
              return (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    onClick={(e) => {
                      e.preventDefault()
                      document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }}
                    className={`-ml-px flex items-center gap-2 border-l py-1 pl-3 ${
                      i === activeIdx ? 'border-sky-400 text-sky-200' : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span className={`w-3 shrink-0 text-[11px] ${done ? 'text-emerald-400' : 'text-transparent'}`} aria-hidden>
                      &#10003;
                    </span>
                    <span className="flex-1">{h.text}</span>
                    {isQuiz && totalQ > 0 && (
                      <span className="font-mono text-[10px] text-slate-500">
                        {answered}/{totalQ}
                      </span>
                    )}
                  </a>
                </li>
              )
            })}
          </ol>
          {noted && <p className="mt-3 pl-3 text-[11px] text-emerald-400/90">&#10003; Explain-back saved</p>}
        </nav>
      )}
    </>
  )
}

/** Phones and tablets: a collapsible "On this page" menu under the pipeline strip. */
export function LessonTocMobile({ articleRef }: { articleRef: RefObject<HTMLElement | null> }) {
  const headings = useHeadings(articleRef)
  if (!headings.length) return null
  return (
    <details className="not-prose my-4 rounded-xl border border-slate-800 bg-slate-950/60 xl:hidden">
      <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-slate-200 select-none">On this page ({headings.length} sections)</summary>
      <ol className="flex flex-col border-t border-slate-800 px-2 py-2 text-sm">
        {headings.map((h) => (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              onClick={(e) => {
                e.preventDefault()
                ;(e.currentTarget.closest('details') as HTMLDetailsElement | null)?.removeAttribute('open')
                document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              className="block rounded-md px-2 py-2 text-slate-300 hover:bg-slate-800/60"
            >
              {h.text}
            </a>
          </li>
        ))}
      </ol>
    </details>
  )
}
