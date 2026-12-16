import { useState } from 'react'
import { Link } from 'react-router'
import { ALL_MODULES, moduleHref } from '@/content/curriculum'
import { findQuestion } from '@/content/quizBank'
import { QuestionCard } from '@/components/lesson/Quiz'
import { useProgress } from '@/lib/progress/store'
import { BOX_INTERVAL_DAYS, cardStates, dueCards, type CardState } from '@/lib/review'

export function Review() {
  const data = useProgress()
  // Freeze today's queue when the page opens, so answering a card does not reshuffle it.
  const [queue] = useState<CardState[]>(() => dueCards(data.quiz, new Date()).filter((c) => findQuestion(c.moduleId, c.questionId)))
  const [idx, setIdx] = useState(0)
  const [answered, setAnswered] = useState<boolean | null>(null)
  const [score, setScore] = useState(0)
  const all = cardStates(data.quiz)
  const card = queue[idx]
  const question = card ? findQuestion(card.moduleId, card.questionId) : undefined
  const lesson = card ? ALL_MODULES.find((m) => m.id === card.moduleId) : undefined

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-50">Review</h1>
      <p className="mt-2 text-slate-400">
        Questions you answered in lessons come back on a schedule. Right answers wait longer each time ({BOX_INTERVAL_DAYS.join(', ')} days); a wrong answer comes back tomorrow.
      </p>

      {queue.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-800 p-6 text-slate-300">
          <p className="font-medium text-slate-100">Nothing due today.</p>
          <p className="mt-1 text-sm text-slate-400">
            {all.length === 0 ? 'Answer the quiz at the end of a lesson to start your review deck.' : `${all.length} cards in rotation. Come back tomorrow.`}
          </p>
          <Link to="/" className="mt-4 inline-block text-sm text-sky-300 hover:underline">
            Back to today
          </Link>
        </div>
      ) : card && question ? (
        <div className="mt-8">
          <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
            <span>
              Card {idx + 1} of {queue.length}
            </span>
            {lesson && (
              <Link to={moduleHref(lesson)} className="hover:text-slate-300">
                From: {lesson.title}
              </Link>
            )}
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full bg-fuchsia-400" style={{ width: `${(idx / queue.length) * 100}%` }} />
          </div>
          <QuestionCard
            key={card.key}
            q={question}
            n={idx + 1}
            moduleId={card.moduleId}
            onAnswered={(c) => {
              setAnswered(c)
              if (c) setScore((s) => s + 1)
            }}
          />
          {answered !== null && (
            <button
              type="button"
              onClick={() => {
                setIdx((i) => i + 1)
                setAnswered(null)
              }}
              className="mt-4 rounded-lg bg-fuchsia-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-fuchsia-400"
            >
              {idx + 1 < queue.length ? 'Next card' : 'Finish'}
            </button>
          )}
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-6">
          <p className="text-lg font-semibold text-slate-50">
            Done: {score} of {queue.length} right.
          </p>
          <p className="mt-1 text-sm text-slate-400">Missed cards come back tomorrow. The rest are scheduled further out.</p>
          <Link to="/" className="mt-4 inline-block text-sm text-sky-300 hover:underline">
            Back to today
          </Link>
        </div>
      )}
    </div>
  )
}
