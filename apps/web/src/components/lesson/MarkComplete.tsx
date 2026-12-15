import { progress, useProgress } from '@/lib/progress/store'

export function MarkComplete({ moduleId }: { moduleId: string }) {
  const done = Boolean(useProgress().completed[moduleId])
  return (
    <button
      type="button"
      onClick={() => progress.toggleComplete(moduleId)}
      aria-pressed={done}
      className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
        done ? 'border border-emerald-500/60 bg-emerald-500/10 text-emerald-300' : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
      }`}
    >
      {done ? 'Completed. Click to undo' : 'Mark lesson complete'}
    </button>
  )
}
