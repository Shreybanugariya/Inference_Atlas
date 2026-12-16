import { describe, expect, it } from 'vitest'
import { cardStates, dueCards } from './review'
import type { QuizAttempt } from './progress/types'

const a = (questionId: string, correct: boolean, at: string): QuizAttempt => ({ moduleId: 'inference/memory-math', questionId, correct, at })

describe('Leitner review', () => {
  it('first correct answer goes to box 1, due in 2 days', () => {
    const [c] = cardStates([a('q1', true, '2026-12-10T10:00:00')])
    expect(c?.box).toBe(1)
    expect(c?.dueOn).toBe('2026-12-12')
  })
  it('wrong answer resets to box 0, due next day', () => {
    const [c] = cardStates([a('q1', true, '2026-12-01T10:00:00'), a('q1', true, '2026-12-03T10:00:00'), a('q1', false, '2026-12-08T10:00:00')])
    expect(c?.box).toBe(0)
    expect(c?.dueOn).toBe('2026-12-09')
  })
  it('several answers on one day count once', () => {
    const [c] = cardStates([a('q1', true, '2026-12-10T10:00:00'), a('q1', true, '2026-12-10T10:05:00')])
    expect(c?.box).toBe(1)
  })
  it('a right answer before the due day does not promote (no cramming)', () => {
    // box 1 on 12-10, due 12-12; answered right again on 12-11
    const [c] = cardStates([a('q1', true, '2026-12-10T10:00:00'), a('q1', true, '2026-12-11T10:00:00')])
    expect(c?.box).toBe(1)
    expect(c?.dueOn).toBe('2026-12-12')
  })
  it('a right answer on or after the due day promotes', () => {
    const [c] = cardStates([a('q1', true, '2026-12-10T10:00:00'), a('q1', true, '2026-12-13T10:00:00')])
    expect(c?.box).toBe(2)
    expect(c?.dueOn).toBe('2026-12-17')
  })
  it('a wrong answer resets even when early', () => {
    const [c] = cardStates([a('q1', true, '2026-12-10T10:00:00'), a('q1', false, '2026-12-11T10:00:00')])
    expect(c?.box).toBe(0)
    expect(c?.dueOn).toBe('2026-12-12')
  })
  it('due list includes only cards due by today', () => {
    const due = dueCards([a('q1', true, '2026-12-10T10:00:00'), a('q2', false, '2026-12-14T10:00:00'), a('q3', true, '2026-12-15T09:00:00')], new Date('2026-12-15T12:00:00'))
    expect(due.map((d) => d.questionId)).toEqual(['q1', 'q2'])
  })
})
