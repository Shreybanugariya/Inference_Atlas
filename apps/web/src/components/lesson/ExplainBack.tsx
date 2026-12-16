import { useState } from 'react'
import { progress, useProgress } from '@/lib/progress/store'
import { useLesson } from './LessonContext'

export interface KeyPoint {
  label: string
  /** Every inner group needs at least one match (case-insensitive substring). */
  match: string[][]
}

export function checkKeyPoints(text: string, points: KeyPoint[]): boolean[] {
  const t = text.toLowerCase()
  return points.map((p) => p.match.every((group) => group.some((w) => t.includes(w.toLowerCase()))))
}

export function ExplainBack({ prompt, keyPoints = [] }: { prompt: string; keyPoints?: KeyPoint[] }) {
  const { moduleId } = useLesson()
  const saved = useProgress().notes[moduleId] ?? ''
  const [text, setText] = useState(saved)
  const dirty = text !== saved
  const hits = checkKeyPoints(saved, keyPoints)
  return (
    <div className="not-prose my-6 rounded-lg border border-slate-800 bg-slate-900/50 p-4">
      <label htmlFor="explain-back" className="mb-2 block text-slate-200">
        {prompt}
      </label>
      <textarea
        id="explain-back"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        placeholder="Write it as if you were explaining it to a junior engineer on your team."
        className="w-full rounded-md border border-slate-700 bg-slate-950 p-3 text-base text-slate-100 placeholder:text-slate-600"
      />
      <div className="mt-2 flex items-center justify-end gap-3 text-xs text-slate-500">
        {dirty ? <span>Unsaved</span> : saved ? <span>Saved on this device</span> : null}
        <button
          type="button"
          disabled={!dirty}
          onClick={() => progress.saveNote(moduleId, text)}
          className="rounded-md bg-sky-500 px-3 py-1.5 text-sm font-medium text-slate-950 disabled:opacity-40"
        >
          {keyPoints.length ? 'Save and check' : 'Save'}
        </button>
      </div>
      {keyPoints.length > 0 && saved && (
        <div className="mt-4 border-t border-slate-800 pt-3">
          <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
            Key points covered: {hits.filter(Boolean).length}/{keyPoints.length}
          </p>
          <ul className="mt-2 flex flex-col gap-1.5 text-sm">
            {keyPoints.map((p, i) => (
              <li key={p.label} className="flex items-start gap-2">
                <span className={`mt-0.5 font-mono ${hits[i] ? 'text-emerald-400' : 'text-slate-600'}`} aria-hidden>
                  {hits[i] ? '\u2713' : '\u25CB'}
                </span>
                <span className={hits[i] ? 'text-slate-200' : 'text-slate-400'}>{p.label}</span>
                <span className="sr-only">{hits[i] ? 'covered' : 'not covered yet'}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">A keyword check, not a grade. If a point is missing, say it in your own words and save again.</p>
        </div>
      )}
    </div>
  )
}
