/** Local calendar date as YYYY-MM-DD. */
export function dayKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function addDays(d: Date, n: number): Date {
  const c = new Date(d)
  c.setDate(c.getDate() + n)
  return c
}

/**
 * Consecutive active days ending today. If today has no activity yet, the streak
 * still counts from yesterday (it is not broken until the day ends).
 */
export function currentStreak(activity: Record<string, number>, today: Date): number {
  let cursor = activity[dayKey(today)] ? today : addDays(today, -1)
  let n = 0
  while (activity[dayKey(cursor)]) {
    n++
    cursor = addDays(cursor, -1)
  }
  return n
}

export function longestStreak(activity: Record<string, number>): number {
  const days = Object.keys(activity).filter((k) => (activity[k] ?? 0) > 0).sort()
  let best = 0
  let run = 0
  let prev: Date | null = null
  for (const k of days) {
    const d = new Date(`${k}T00:00:00`)
    run = prev && dayKey(addDays(prev, 1)) === k ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

/** Weeks x 7 grid of day keys ending this week (Sunday-first columns). */
export function heatmapDays(today: Date, weeks: number): string[][] {
  const end = addDays(today, 6 - today.getDay())
  const start = addDays(end, -(weeks * 7 - 1))
  const cols: string[][] = []
  for (let w = 0; w < weeks; w++) {
    const col: string[] = []
    for (let d = 0; d < 7; d++) col.push(dayKey(addDays(start, w * 7 + d)))
    cols.push(col)
  }
  return cols
}
