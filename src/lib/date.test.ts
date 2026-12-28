import { describe, expect, it } from 'vitest'
import { localDayKey, streak, weekRange } from './date'

process.env.TZ = 'Asia/Kolkata'

describe('local dates', () => {
  it('uses the local IST calendar day at 00:15', () => {
    const date = new Date(2026, 11, 28, 0, 15)
    expect(localDayKey(date)).toBe('2026-12-28')
  })

  it('counts today, yesterday/today, gaps and no-today streaks', () => {
    expect(streak({ '2026-12-28': { sessions: 1 } }, new Date(2026, 11, 28))).toBe(1)
    expect(streak({
      '2026-12-27': { sessions: 1 },
      '2026-12-28': { sessions: 1 },
    }, new Date(2026, 11, 28))).toBe(2)
    expect(streak({
      '2026-12-25': { sessions: 1 },
      '2026-12-28': { sessions: 1 },
    }, new Date(2026, 11, 28))).toBe(1)
    expect(streak({
      '2026-12-27': { sessions: 1 },
    }, new Date(2026, 11, 28))).toBe(1)
  })

  it('creates a Monday-to-Sunday week range', () => {
    expect(weekRange(new Date(2026, 11, 30))).toEqual({
      start: '2026-12-28',
      end: '2027-01-03',
    })
  })
})
