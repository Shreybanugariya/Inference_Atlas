import { emptyProgress, type ProgressData, type ProgressRepository } from './types'

const KEY = 'inference-atlas:progress:v1'

function read(): ProgressData | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as ProgressData
    return parsed.version === 1 ? { ...emptyProgress(), ...parsed } : null
  } catch {
    return null
  }
}

export const localStorageRepository: ProgressRepository = {
  loadSync: read,
  load: async () => read(),
  save: async (data) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
    } catch {
      // Storage full or blocked (private mode). Progress stays in memory for this visit.
    }
  },
}
