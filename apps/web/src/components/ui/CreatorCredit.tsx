const CREATOR = {
  name: 'Shrey Banugaria',
  linkedin: 'https://in.linkedin.com/in/shrey-banugaria',
  github: 'https://github.com/Shreybanugariya/Inference_Atlas',
}

const linkClass =
  'flex flex-1 items-center justify-center gap-1.5 rounded-md border border-slate-700 px-2 py-1.5 text-xs text-slate-300 hover:border-slate-500 hover:text-slate-100'

/** "Created by" card at the foot of the side menu, with LinkedIn and the open-source repo. */
export function CreatorCredit() {
  return (
    <div className="mt-4 rounded-lg border border-slate-800 bg-slate-900/40 p-3">
      <p className="text-[11px] text-slate-500">Created by</p>
      <p className="text-sm font-medium text-slate-100">{CREATOR.name}</p>
      <div className="mt-2 flex gap-2">
        <a href={CREATOR.linkedin} target="_blank" rel="noreferrer" className={linkClass} aria-label={`${CREATOR.name} on LinkedIn`}>
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
            <circle cx="8" cy="5.5" r="2.5" />
            <path d="M3 14c.6-2.8 2.6-4.3 5-4.3s4.4 1.5 5 4.3" strokeLinecap="round" />
          </svg>
          LinkedIn
        </a>
        <a href={CREATOR.github} target="_blank" rel="noreferrer" className={linkClass} aria-label="Source code on GitHub (open source)">
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5" />
          </svg>
          GitHub
        </a>
      </div>
      <p className="mt-2 text-[11px] leading-snug text-slate-500">
        Open source. Found a mistake or want to add a lesson?{' '}
        <a href={`${CREATOR.github}/issues`} target="_blank" rel="noreferrer" className="text-sky-300 hover:underline">
          Open an issue or PR
        </a>
        .
      </p>
    </div>
  )
}
