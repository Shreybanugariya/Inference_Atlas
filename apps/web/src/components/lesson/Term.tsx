import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { GLOSSARY_BY_ID } from '@/content/glossary'
import { findModule } from '@/content/curriculum'

const CARD_W = 288

/** A glossary term with a hover/focus/tap card: <Term id="ttft">TTFT</Term>. */
export function Term({ id, children }: { id: string; children?: ReactNode }) {
  const t = GLOSSARY_BY_ID[id]
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const ref = useRef<HTMLButtonElement>(null)
  const cardId = useId()
  const closeTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    window.addEventListener('scroll', close, { passive: true })
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', close)
      window.removeEventListener('resize', close)
    }
  }, [open])

  if (!t) return <>{children}</>

  const show = () => {
    window.clearTimeout(closeTimer.current)
    const r = ref.current?.getBoundingClientRect()
    if (r) setPos({ top: r.bottom + 6, left: Math.max(8, Math.min(r.left, window.innerWidth - CARD_W - 8)) })
    setOpen(true)
  }
  const hide = () => {
    closeTimer.current = window.setTimeout(() => setOpen(false), 120)
  }
  const [, track = '', slug = ''] = t.href?.split('/') ?? []
  const lesson = t.href ? findModule(track, slug) : undefined

  return (
    <>
      <button
        ref={ref}
        type="button"
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={() => (open ? setOpen(false) : show())}
        aria-describedby={open ? cardId : undefined}
        className="cursor-help border-b border-dotted border-sky-400/70 text-inherit"
      >
        {children ?? t.term}
      </button>
      {open && (
        <span
          id={cardId}
          role="tooltip"
          onMouseEnter={() => window.clearTimeout(closeTimer.current)}
          onMouseLeave={hide}
          style={{ top: pos.top, left: pos.left, width: CARD_W }}
          className="fixed z-50 rounded-lg border border-slate-700 bg-slate-900 p-3 text-left text-sm leading-snug font-normal text-slate-200 shadow-xl shadow-black/30"
        >
          <span className="block font-semibold text-slate-50">
            {t.term}
            {t.expansion && <span className="font-normal text-slate-400">: {t.expansion}</span>}
          </span>
          <span className="mt-1 block">{t.short}</span>
          <span className="mt-2 flex gap-3 text-xs">
            {lesson?.status === 'ready' && (
              <Link to={t.href!} className="text-sky-300 hover:underline">
                Lesson &rarr;
              </Link>
            )}
            <Link to={`/glossary#${t.id}`} className="text-slate-400 hover:underline">
              Glossary
            </Link>
          </span>
        </span>
      )}
    </>
  )
}
