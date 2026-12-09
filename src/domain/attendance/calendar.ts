import type { AttendanceBasis, AttendanceRecord } from './Attendance'
import type { DayOfWeek } from '@/domain/game/types'

const DAY_MS = 24 * 60 * 60 * 1000
export const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'] as const

/** 'YYYY-MM-DD' ↔ UTC 자정 ms (날짜만 다루므로 시간대 영향 없음) */
export function dateToMs(date: string): number {
  return Date.parse(`${date}T00:00:00Z`)
}
export function msToDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}
export function addDays(date: string, days: number): string {
  return msToDate(dateToMs(date) + days * DAY_MS)
}

/** periodKey(D2026-12-10 / W2026-12-10) ↔ 날짜 */
export function keyOf(basis: AttendanceBasis, date: string): string {
  return `${basis === 'daily' ? 'D' : 'W'}${date}`
}
export function dateOfKey(periodKey: string): string {
  return periodKey.slice(1)
}

export interface CalendarCell {
  date: string
  day: number
  inMonth: boolean
  /** 일일 출석이면 그날의 periodKey */
  key: string
}

export interface CalendarRow {
  /** 주간 출석이면 그 주의 periodKey, 일일이면 첫 칸 날짜 기반 키 */
  key: string
  cells: CalendarCell[]
}

export interface MonthGrid {
  year: number
  month: number // 1~12
  weekdays: string[]
  rows: CalendarRow[]
}

/**
 * 한 달 달력 칸 만들기
 * - 일일 출석: 일요일부터 시작하는 일반 달력
 * - 주간 출석: 초기화 요일(메이플은 목요일)부터 시작 → 한 줄이 게임의 한 주
 */
export function buildMonthGrid(
  year: number,
  month: number,
  basis: AttendanceBasis,
  weekStart: DayOfWeek = 0,
): MonthGrid {
  const first = `${year}-${String(month).padStart(2, '0')}-01`
  const firstMs = dateToMs(first)
  const lastMs = Date.UTC(year, month, 0) // 다음 달 0일 = 이번 달 마지막 날
  const offset = (new Date(firstMs).getUTCDay() - weekStart + 7) % 7
  let cursor = firstMs - offset * DAY_MS

  const rows: CalendarRow[] = []
  while (cursor <= lastMs) {
    const cells: CalendarCell[] = []
    for (let i = 0; i < 7; i++) {
      const ms = cursor + i * DAY_MS
      const date = msToDate(ms)
      const d = new Date(ms)
      cells.push({
        date,
        day: d.getUTCDate(),
        inMonth: d.getUTCMonth() + 1 === month,
        key: keyOf('daily', date),
      })
    }
    rows.push({ key: keyOf(basis, msToDate(cursor)), cells })
    cursor += 7 * DAY_MS
  }

  const weekdays = Array.from({ length: 7 }, (_, i) => DAY_NAMES[(weekStart + i) % 7] ?? '')
  return { year, month, weekdays, rows }
}

/**
 * 연속 완료 횟수: 현재 주기부터 거꾸로 세되,
 * 현재 주기가 아직 완료 전이면 직전 주기부터 센다 (오늘 아직 안 했다고 기록이 끊기지 않게)
 */
export function completeStreak(
  records: ReadonlyMap<string, AttendanceRecord>,
  basis: AttendanceBasis,
  currentKey: string,
): number {
  const step = basis === 'daily' ? 1 : 7
  let date = dateOfKey(currentKey)
  if (records.get(currentKey)?.status !== 'complete') date = addDays(date, -step)

  let count = 0
  while (records.get(keyOf(basis, date))?.status === 'complete') {
    count++
    date = addDays(date, -step)
  }
  return count
}
