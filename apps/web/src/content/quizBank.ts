import type { QuizQuestion } from '@/components/lesson/Quiz'

// Every content/<track>/<slug>.quiz.ts exports `quiz`. The review page and the Today page
// read them from here; lessons import their own file directly.
const banks = import.meta.glob<{ quiz: QuizQuestion[] }>('./*/*.quiz.ts', { eager: true })

export const QUIZ_BANK: Record<string, QuizQuestion[]> = Object.fromEntries(
  Object.entries(banks).map(([path, mod]) => [path.replace(/^\.\//, '').replace(/\.quiz\.ts$/, ''), mod.quiz]),
)

export function findQuestion(moduleId: string, questionId: string): QuizQuestion | undefined {
  return QUIZ_BANK[moduleId]?.find((q) => q.id === questionId)
}

export function questionCount(moduleId: string): number {
  return QUIZ_BANK[moduleId]?.length ?? 0
}
