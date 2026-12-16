import { useState } from 'react'
import { progress } from '@/lib/progress/store'
import { useLesson } from './LessonContext'

export interface QuizQuestion {
  id: string
  q: string
  options: string[]
  answer: number
  explain: string
}

export function Quiz({ questions }: { questions: QuizQuestion[] }) {
  return (
    <div className="not-prose my-6 flex flex-col gap-4">
      {questions.map((q, i) => (
        <QuestionCard key={q.id} q={q} n={i + 1} />
      ))}
    </div>
  )
}

export function QuestionCard({ q, n, moduleId: explicitModule, onAnswered }: { q: QuizQuestion; n: number; moduleId?: string; onAnswered?: (correct: boolean) => void }) {
  const lesson = useLesson()
  const moduleId = explicitModule ?? lesson.moduleId
  const [picked, setPicked] = useState<number | null>(null)
  const answered = picked !== null
  return (
    <fieldset className="rounded-lg border border-slate-800 bg-slate-900/50 p-4">
      <legend className="sr-only">Question {n}</legend>
      <p className="mb-3 text-slate-100">
        <span className="mr-2 font-mono text-slate-500">Q{n}.</span>
        {q.q}
      </p>
      <div className="flex flex-col gap-2">
        {q.options.map((opt, i) => {
          const isAnswer = i === q.answer
          const state = !answered ? 'idle' : isAnswer ? 'right' : i === picked ? 'wrong' : 'idle'
          return (
            <button
              key={opt}
              type="button"
              disabled={answered}
              onClick={() => {
                setPicked(i)
                progress.recordQuiz(moduleId, q.id, i === q.answer)
                onAnswered?.(i === q.answer)
              }}
              className={`rounded-md border px-3 py-2 text-left text-sm transition-colors ${
                state === 'right'
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-100'
                  : state === 'wrong'
                    ? 'border-red-500 bg-red-500/10 text-red-100'
                    : 'border-slate-700 text-slate-200 enabled:hover:border-slate-500 enabled:hover:bg-slate-800'
              }`}
            >
              {opt}
            </button>
          )
        })}
      </div>
      {answered && (
        <div className="mt-3 flex items-start justify-between gap-3 text-sm text-slate-300">
          <p>
            <span className={picked === q.answer ? 'text-emerald-400' : 'text-red-400'}>{picked === q.answer ? 'Correct. ' : 'Not quite. '}</span>
            {q.explain}
          </p>
          <button type="button" onClick={() => setPicked(null)} className="shrink-0 text-xs text-slate-500 underline hover:text-slate-300">
            Retry
          </button>
        </div>
      )}
    </fieldset>
  )
}
