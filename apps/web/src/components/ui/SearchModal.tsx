import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ALL_MODULES, moduleHref } from '@/content/curriculum'
import { GLOSSARY } from '@/content/glossary'

interface Item {
  kind: 'Lesson' | 'Term' | 'Page'
  title: string
  detail: string
  href: string
  haystack: string
  soon?: boolean
}

const ITEMS: Item[] = [
  ...[
    { title: 'Today', href: '/' },
    { title: 'Review due cards', href: '/review' },
    { title: 'Prompt to output journey', href: '/journey' },
    { title: 'Glossary', href: '/glossary' },
  ].map((p) => ({ kind: 'Page' as const, title: p.title, detail: '', href: p.href, haystack: p.title.toLowerCase() })),
  ...ALL_MODULES.map((m) => ({
    kind: 'Lesson' as const,
    title: m.title,
    detail: `${m.track.title} / ${m.part.title}`,
    href: moduleHref(m),
    haystack: `${m.title} ${m.summary} ${m.track.title} ${m.slug}`.toLowerCase(),
    soon: m.status !== 'ready',
  })),
  ...GLOSSARY.map((t) => ({
    kind: 'Term' as const,
    title: t.expansion ? `${t.term} (${t.expansion})` : t.term,
    detail: t.short,
    href: `/glossary#${t.id}`,
    haystack: `${t.term} ${t.expansion ?? ''} ${t.short}`.toLowerCase(),
  })),
]

function score(item: Item, terms: string[]): number {
  if (!terms.every((t) => item.haystack.includes(t))) return -1
  const title = item.title.toLowerCase()
  let s = 0
  if (title.startsWith(terms[0]!)) s += 4
  if (terms.every((t) => title.includes(t))) s += 3
  if (item.kind === 'Term' && title.split(' ')[0] === terms[0]) s += 5
  if (!item.soon) s += 1
  return s
}

export function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
    if (!terms.length) return ITEMS.filter((i) => i.kind === 'Page' || (i.kind === 'Lesson' && !i.soon)).slice(0, 8)
    return ITEMS.map((i) => ({ i, s: score(i, terms) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 12)
      .map((x) => x.i)
  }, [q])

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 0)
  }, [open])

  if (!open) return null
  const go = (item?: Item) => {
    if (!item) return
    navigate(item.href)
    setQ('')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-[12vh]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl"
      >
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setActive(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose()
            else if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((a) => Math.min(a + 1, results.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((a) => Math.max(a - 1, 0))
            } else if (e.key === 'Enter') go(results[active])
          }}
          placeholder="Search lessons and terms (try: kv cache, TTFT, HBM)"
          aria-label="Search lessons and terms"
          className="w-full border-b border-slate-800 bg-transparent px-4 py-3.5 text-base text-slate-100 outline-none placeholder:text-slate-500"
        />
        <ul className="max-h-[55vh] overflow-y-auto p-2" role="listbox">
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate-500">Nothing matches yet.</li>}
          {results.map((r, i) => (
            <li key={`${r.kind}-${r.href}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r)}
                className={`flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left ${i === active ? 'bg-slate-800' : ''}`}
              >
                <span className="mt-0.5 w-12 shrink-0 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">{r.kind}</span>
                <span className="min-w-0">
                  <span className={`block text-sm ${r.soon ? 'text-slate-400' : 'text-slate-100'}`}>
                    {r.title}
                    {r.soon && <span className="ml-2 rounded bg-slate-800 px-1 text-[10px] text-slate-500 uppercase">soon</span>}
                  </span>
                  {r.detail && <span className="block truncate text-xs text-slate-500">{r.detail}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-4 border-t border-slate-800 px-4 py-2 text-[11px] text-slate-500">
          <span>&uarr;&darr; to move</span>
          <span>Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  )
}
