import type { QuizAttempt } from './progress/types'
import { dayKey } from './progress/streak'

/**
 * Spaced repetition with Leitner boxes. A correct answer moves a question up one box,
 * a wrong answer sends it back to box 0. A question is due when the days since its last
 * attempt reach its box's interval. Only questions you have answered at least once are
 * scheduled.
 */
export const BOX_INTERVAL_DAYS = [1, 2, 4, 7, 15, 30] as const

export interface CardState {
  key: string // moduleId::questionId
  moduleId: string
  questionId: string
  box: number
  lastAt: string
  dueOn: string // YYYY-MM-DD
}

function addDays(d: Date, n: number): Date {
  const c = new Date(d)
  c.setDate(c.getDate() + n)
  return c
}

export function cardStates(attempts: QuizAttempt[]): CardState[] {
  const byKey = new Map<string, QuizAttempt[]>()
  for (const a of attempts) {
    const k = `${a.moduleId}::${a.questionId}`
    const list = byKey.get(k) ?? []
    list.push(a)
    byKey.set(k, list)
  }
  const out: CardState[] = []
  for (const [key, list] of byKey) {
    list.sort((a, b) => a.at.localeCompare(b.at))
    let box = 0
    let lastDay = ''
    for (const a of list) {
      const day = dayKey(new Date(a.at))
      // Several answers on the same day count once: the last one wins.
      if (day === lastDay) box = a.correct ? box : 0
      else box = a.correct ? Math.min(box + 1, BOX_INTERVAL_DAYS.length - 1) : 0
      lastDay = day
    }
    const last = list[list.length - 1]!
    const interval = BOX_INTERVAL_DAYS[box] ?? 1
    out.push({
      key,
      moduleId: last.moduleId,
      questionId: last.questionId,
      box,
      lastAt: last.at,
      dueOn: dayKey(addDays(new Date(last.at), interval)),
    })
  }
  return out
}

export function dueCards(attempts: QuizAttempt[], today: Date): CardState[] {
  const t = dayKey(today)
  return cardStates(attempts)
    .filter((c) => c.dueOn <= t)
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.box - b.box)
}
