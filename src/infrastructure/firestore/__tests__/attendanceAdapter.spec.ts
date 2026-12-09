import { describe, expect, it } from 'vitest'

import { fromAttendanceDoc, toAttendanceDoc } from '../attendanceAdapter'

describe('attendanceAdapter', () => {
  it('저장 문서 ↔ AttendanceRecord', () => {
    const updatedAt = new Date('2026-12-10T05:00:00Z')
    const record = { periodKey: 'D2026-12-10', status: 'complete' as const, done: 9, total: 9, updatedAt }
    const doc = toAttendanceDoc(record)
    expect(fromAttendanceDoc({ ...doc, updatedAt: { toDate: () => updatedAt } })).toEqual(record)
  })

  it('알 수 없는 상태는 오류', () => {
    expect(() => fromAttendanceDoc({ periodKey: 'D2026-12-10', status: 'great' })).toThrow()
  })
})
