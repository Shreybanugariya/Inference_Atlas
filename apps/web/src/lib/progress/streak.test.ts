import { describe, expect, it } from 'vitest'
import { currentStreak, heatmapDays, longestStreak } from './streak'

const today = new Date('2026-12-15T10:00:00')

describe('streaks', () => {
  it('counts consecutive days ending today', () => {
    expect(currentStreak({ '2026-12-13': 1, '2026-12-14': 2, '2026-12-15': 1 }, today)).toBe(3)
  })
  it('is not broken if today has no activity yet', () => {
    expect(currentStreak({ '2026-12-13': 1, '2026-12-14': 1 }, today)).toBe(2)
  })
  it('breaks on a gap', () => {
    expect(currentStreak({ '2026-12-12': 1, '2026-12-15': 1 }, today)).toBe(1)
  })
  it('longest streak across month boundary', () => {
    expect(longestStreak({ '2026-11-29': 1, '2026-11-30': 1, '2026-12-01': 1, '2026-12-05': 1 })).toBe(3)
  })
  it('heatmap grid has weeks x 7 days and includes today', () => {
    const grid = heatmapDays(today, 18)
    expect(grid).toHaveLength(18)
    expect(grid.flat()).toContain('2026-12-15')
  })
})
