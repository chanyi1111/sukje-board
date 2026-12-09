import type { AttendanceRecord } from '@/domain/attendance/Attendance'

/** [Adapter 패턴] Firestore 출석 문서 ↔ AttendanceRecord 변환 */
interface TimestampLike {
  toDate(): Date
}

function toDate(value: unknown): Date {
  if (value instanceof Date) return value
  if (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Partial<TimestampLike>).toDate === 'function'
  ) {
    return (value as TimestampLike).toDate()
  }
  return new Date(0)
}

export function toAttendanceDoc(record: AttendanceRecord) {
  return {
    periodKey: record.periodKey,
    status: record.status,
    done: record.done,
    total: record.total,
    updatedAt: record.updatedAt,
  }
}

export function fromAttendanceDoc(data: Record<string, unknown>): AttendanceRecord {
  const { periodKey, status, done, total, updatedAt } = data
  if (typeof periodKey !== 'string' || (status !== 'complete' && status !== 'partial')) {
    throw new Error('출석 데이터가 올바르지 않습니다.')
  }
  return {
    periodKey,
    status,
    done: typeof done === 'number' ? done : 0,
    total: typeof total === 'number' ? total : 0,
    updatedAt: toDate(updatedAt),
  }
}
