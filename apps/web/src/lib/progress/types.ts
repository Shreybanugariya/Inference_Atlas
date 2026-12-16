export interface QuizAttempt {
  moduleId: string
  questionId: string
  correct: boolean
  at: string // ISO timestamp
}

export interface ProgressData {
  version: 1
  completed: Record<string, string> // moduleId -> ISO timestamp
  activity: Record<string, number> // YYYY-MM-DD (local) -> number of learning actions
  quiz: QuizAttempt[]
  notes: Record<string, string> // moduleId -> explain-back text
  lastVisited?: { moduleId: string; at: string }
  /** "Your setup" choices shared across lessons (see lib/workbench.ts). Validated on read. */
  setup?: Record<string, unknown>
  updatedAt: string
}

export function emptyProgress(): ProgressData {
  return { version: 1, completed: {}, activity: {}, quiz: [], notes: {}, updatedAt: new Date(0).toISOString() }
}

/**
 * Storage backend for progress. Today: localStorage. Later: a Node API
 * (see docs/ROADMAP.md, Phase B). The UI only talks to the store, never to a repository.
 */
export interface ProgressRepository {
  loadSync?(): ProgressData | null
  load(): Promise<ProgressData | null>
  save(data: ProgressData): Promise<void>
}
