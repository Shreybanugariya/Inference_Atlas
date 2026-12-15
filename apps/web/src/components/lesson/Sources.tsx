export interface SourceItem {
  title: string
  url: string
  kind: 'paper' | 'docs' | 'blog' | 'video' | 'repo' | 'model'
  why: string
}

const KIND: Record<SourceItem['kind'], string> = {
  paper: 'Paper',
  docs: 'Docs',
  blog: 'Blog',
  video: 'Video',
  repo: 'Repo',
  model: 'Model',
}

export function Sources({ items }: { items: SourceItem[] }) {
  return (
    <ul className="not-prose my-6 flex flex-col gap-2">
      {items.map((s) => (
        <li key={s.url} className="rounded-lg border border-slate-800 bg-slate-900/40 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">{KIND[s.kind]}</span>
            <a href={s.url} target="_blank" rel="noreferrer" className="font-medium text-sky-300 hover:underline">
              {s.title}
            </a>
          </div>
          <p className="mt-1 text-sm text-slate-400">{s.why}</p>
        </li>
      ))}
    </ul>
  )
}
