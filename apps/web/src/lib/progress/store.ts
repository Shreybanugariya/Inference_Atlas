import { useSyncExternalStore } from 'react'
import { localStorageRepository } from './localStorageRepository'
import { dayKey } from './streak'
import { emptyProgress, type ProgressData, type ProgressRepository } from './types'

let repo: ProgressRepository = localStorageRepository
let state: ProgressData = repo.loadSync?.() ?? emptyProgress()
const listeners = new Set<() => void>()

function commit(next: ProgressData) {
  state = { ...next, updatedAt: new Date().toISOString() }
  listeners.forEach((l) => l())
  void repo.save(state)
}

function bumpActivity(d: ProgressData): Record<string, number> {
  const k = dayKey(new Date())
  return { ...d.activity, [k]: (d.activity[k] ?? 0) + 1 }
}

export const progress = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  /** Swap the backend (e.g. to the Node API) and hydrate from it. */
  async useRepository(next: ProgressRepository) {
    repo = next
    const loaded = await repo.load()
    if (loaded) commit(loaded)
  },
  visit(moduleId: string) {
    commit({ ...state, lastVisited: { moduleId, at: new Date().toISOString() } })
  },
  toggleComplete(moduleId: string) {
    const completed = { ...state.completed }
    if (completed[moduleId]) delete completed[moduleId]
    else completed[moduleId] = new Date().toISOString()
    commit({ ...state, completed, activity: bumpActivity(state) })
  },
  recordQuiz(moduleId: string, questionId: string, correct: boolean) {
    commit({
      ...state,
      quiz: [...state.quiz, { moduleId, questionId, correct, at: new Date().toISOString() }],
      activity: bumpActivity(state),
    })
  },
  saveNote(moduleId: string, text: string) {
    const isFirstNote = !state.notes[moduleId]
    commit({
      ...state,
      notes: { ...state.notes, [moduleId]: text },
      activity: isFirstNote && text.trim() ? bumpActivity(state) : state.activity,
    })
  },
  updateSetup(patch: Record<string, unknown>) {
    commit({ ...state, setup: { ...(state.setup ?? {}), ...patch } })
  },
  resetSetup() {
    commit({ ...state, setup: {} })
  },
  exportJson: () => JSON.stringify(state, null, 2),
  importJson(json: string) {
    const parsed = JSON.parse(json) as ProgressData
    if (parsed.version !== 1) throw new Error('Unsupported progress file version')
    commit({ ...emptyProgress(), ...parsed })
  },
}

export function useProgress(): ProgressData {
  return useSyncExternalStore(progress.subscribe, progress.get, progress.get)
}
