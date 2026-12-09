import { describe, expect, it } from 'vitest'

import type { AttendanceRecord } from '../Attendance'
import { addDays, buildMonthGrid, completeStreak } from '../calendar'

const rec = (periodKey: string, status: AttendanceRecord['status']): [string, AttendanceRecord] => [
  periodKey,
  { periodKey, status, done: 1, total: 1, updatedAt: new Date(0) },
]

describe('buildMonthGrid', () => {
  it('일일 달력: 2026년 12월은 일요일(11/29)부터 시작, 1일은 화요일', () => {
    const grid = buildMonthGrid(2026, 12, 'daily', 0)
    expect(grid.weekdays[0]).toBe('일')
    expect(grid.rows[0]?.cells[0]?.date).toBe('2026-11-29')
    expect(grid.rows[0]?.cells[2]).toMatchObject({ date: '2026-12-01', inMonth: true, key: 'D2026-12-01' })
    expect(grid.rows[0]?.cells[0]?.inMonth).toBe(false)
    const last = grid.rows[grid.rows.length - 1]
    expect(last?.cells.some((c) => c.date === '2026-12-31')).toBe(true)
  })

  it('주간 달력(메이플): 목요일부터 시작하고, 줄 키는 그 주의 목요일', () => {
    const grid = buildMonthGrid(2026, 12, 'weekly', 4)
    expect(grid.weekdays.slice(0, 2)).toEqual(['목', '금'])
    expect(grid.rows[0]?.key).toBe('W2026-11-26')
    expect(grid.rows[1]?.key).toBe('W2026-12-03')
  })
})

describe('completeStreak', () => {
  it('오늘까지 연속 완료한 일수', () => {
    const records = new Map([
      rec('D2026-12-08', 'complete'),
      rec('D2026-12-09', 'complete'),
      rec('D2026-12-10', 'complete'),
    ])
    expect(completeStreak(records, 'daily', 'D2026-12-10')).toBe(3)
  })

  it('오늘 아직 안 했으면 어제부터 센다 (기록이 끊기지 않음)', () => {
    const records = new Map([rec('D2026-12-08', 'complete'), rec('D2026-12-09', 'complete')])
    expect(completeStreak(records, 'daily', 'D2026-12-10')).toBe(2)
  })

  it('일부만 한 날에서 끊긴다', () => {
    const records = new Map([rec('D2026-12-08', 'complete'), rec('D2026-12-09', 'partial')])
    expect(completeStreak(records, 'daily', 'D2026-12-10')).toBe(0)
  })

  it('주간은 7일 간격으로 센다', () => {
    const records = new Map([rec('W2026-11-26', 'complete'), rec('W2026-12-03', 'complete')])
    expect(completeStreak(records, 'weekly', 'W2026-12-10')).toBe(2)
  })

  it('addDays 는 월 경계를 넘는다', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
  })
})
