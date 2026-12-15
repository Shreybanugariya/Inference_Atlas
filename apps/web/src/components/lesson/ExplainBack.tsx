import { useState } from 'react'
import { progress, useProgress } from '@/lib/progress/store'
import { useLesson } from './LessonContext'

export function ExplainBack({ prompt }: { prompt: string }) {
  const { moduleId } = useLesson()
  const saved = useProgress().notes[moduleId] ?? ''
  const [text, setText] = useState(saved)
  const dirty = text !== saved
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
        className="w-full rounded-md border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-600"
      />
      <div className="mt-2 flex items-center justify-end gap-3 text-xs text-slate-500">
        {dirty ? <span>Unsaved</span> : saved ? <span>Saved on this device</span> : null}
        <button
          type="button"
          disabled={!dirty}
          onClick={() => progress.saveNote(moduleId, text)}
          className="rounded-md bg-sky-500 px-3 py-1.5 text-sm font-medium text-slate-950 disabled:opacity-40"
        >
          Save
        </button>
      </div>
    </div>
  )
}
