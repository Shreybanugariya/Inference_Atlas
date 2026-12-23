import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { findModule } from '@/content/curriculum'

interface Props {
  id: string
  n: number
  term: string
  oneLiner: ReactNode
  analogy: ReactNode
  why: ReactNode
  deeper?: { href: string; label: string }[]
  children?: ReactNode // the small diagram (optional)
}

/** One core idea, in the same four parts every time: what, like, why, deeper. */
export function ConceptCard({ id, n, term, oneLiner, analogy, why, deeper = [], children }: Props) {
  return (
    <section id={id} className="not-prose my-6 scroll-mt-24 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/60">
      <div className={`grid gap-0 ${children ? 'md:grid-cols-[1fr_minmax(0,17rem)]' : ''}`}>
        <div className="p-4 sm:p-5">
          <p className="font-mono text-xs text-slate-500">{String(n).padStart(2, '0')}</p>
          <h3 className="mt-0.5 text-xl font-semibold text-slate-50">{term}</h3>
          <p className="mt-2 text-[1.02rem] leading-relaxed text-slate-200">{oneLiner}</p>
          <dl className="mt-3 flex flex-col gap-2.5 text-sm leading-relaxed">
            <div className="rounded-lg bg-amber-500/[0.06] px-3 py-2">
              <dt className="text-[10px] font-semibold tracking-wider text-amber-300 uppercase">In the restaurant</dt>
              <dd className="mt-0.5 text-slate-300">{analogy}</dd>
            </div>
            <div className="rounded-lg bg-emerald-500/[0.06] px-3 py-2">
              <dt className="text-[10px] font-semibold tracking-wider text-emerald-300 uppercase">Why it matters</dt>
              <dd className="mt-0.5 text-slate-300">{why}</dd>
            </div>
          </dl>
          {deeper.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {deeper.map((d) => {
                const [, track = '', slug = ''] = d.href.split('/')
                // Pages that are not lessons (like /journey) are always available.
                const mod = slug ? findModule(track, slug) : undefined
                const ready = mod ? mod.status === 'ready' : true
                return ready ? (
                  <Link key={d.href} to={d.href} className="text-sky-300 hover:underline">
                    Go deeper: {d.label} &rarr;
                  </Link>
                ) : (
                  <span key={d.href} className="text-slate-500">
                    Deep dive coming: {d.label}
                  </span>
                )
              })}
            </p>
          )}
        </div>
        {children && <div className="flex items-center justify-center border-t border-slate-800 bg-slate-900/40 p-3 md:border-t-0 md:border-l">{children}</div>}
      </div>
    </section>
  )
}
