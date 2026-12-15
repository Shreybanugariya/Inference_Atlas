import type { ReactNode } from 'react'

const STYLES = {
  intuition: { label: 'Intuition', cls: 'border-sky-500/50 bg-sky-500/5', dot: 'bg-sky-400' },
  gotcha: { label: 'Gotcha', cls: 'border-amber-500/50 bg-amber-500/5', dot: 'bg-amber-400' },
  numbers: { label: 'Numbers', cls: 'border-emerald-500/50 bg-emerald-500/5', dot: 'bg-emerald-400' },
  interview: { label: 'Interview angle', cls: 'border-fuchsia-500/50 bg-fuchsia-500/5', dot: 'bg-fuchsia-400' },
  simplified: { label: 'Simplified', cls: 'border-slate-500/50 bg-slate-500/5', dot: 'bg-slate-400' },
} as const

export function Callout({ type = 'intuition', title, children }: { type?: keyof typeof STYLES; title?: string; children: ReactNode }) {
  const s = STYLES[type]
  return (
    <aside className={`not-prose my-6 rounded-lg border-l-4 px-4 py-3 ${s.cls}`}>
      <div className="mb-1 flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-300 uppercase">
        <span className={`h-2 w-2 rounded-full ${s.dot}`} />
        {title ?? s.label}
      </div>
      <div className="text-[0.95rem] leading-relaxed text-slate-200 [&_p]:my-1.5">{children}</div>
    </aside>
  )
}
