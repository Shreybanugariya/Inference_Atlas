import type { QuizAttempt } from './progress/types'
import { dayKey } from './progress/streak'

/**
 * Spaced repetition with Leitner boxes. Rules:
 * - First answer: right -> box 1, wrong -> box 0.
 * - Later answers count only when the card is due. A right answer on or after the due day
 *   moves the card up one box. A right answer before the due day changes nothing
 *   (cramming does not promote).
 * - A wrong answer, at any time, sends the card back to box 0, due tomorrow.
 * Only questions you have answered at least once are scheduled.
 */
export const BOX_INTERVAL_DAYS = [1, 2, 4, 7, 15, 30] as const

export interface CardState {
  key: string // moduleId::questionId
  moduleId: string
  questionId: string
  box: number
  lastAt: string // last attempt that changed the schedule
  dueOn: string // YYYY-MM-DD
}

function addDays(d: Date, n: number): Date {
  const c = new Date(d)
  c.setDate(c.getDate() + n)
  return c
}

const intervalFor = (box: number) => BOX_INTERVAL_DAYS[box] ?? 1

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
    const first = list[0]!
    let box = first.correct ? 1 : 0
    let lastAt = first.at
    let dueOn = dayKey(addDays(new Date(first.at), intervalFor(box)))
    for (const a of list.slice(1)) {
      const day = dayKey(new Date(a.at))
      if (!a.correct) {
        box = 0
      } else if (day >= dueOn) {
        box = Math.min(box + 1, BOX_INTERVAL_DAYS.length - 1)
      } else {
        continue // early right answer: no change
      }
      lastAt = a.at
      dueOn = dayKey(addDays(new Date(a.at), intervalFor(box)))
    }
    out.push({ key, moduleId: first.moduleId, questionId: first.questionId, box, lastAt, dueOn })
  }
  return out
}

export function dueCards(attempts: QuizAttempt[], today: Date): CardState[] {
  const t = dayKey(today)
  return cardStates(attempts)
    .filter((c) => c.dueOn <= t)
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.box - b.box)
}
