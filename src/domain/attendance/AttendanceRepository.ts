import type { AttendanceRecord } from './Attendance'

/** [Repository 패턴] 출석 기록 저장소의 계약 (문서 하나 = 주기 하나) */
export interface AttendanceRepository {
  /** fromKey ~ toKey (문자열 순서) 범위의 기록 */
  listRange(uid: string, characterId: string, fromKey: string, toKey: string): Promise<AttendanceRecord[]>
  save(uid: string, characterId: string, record: AttendanceRecord): Promise<void>
  remove(uid: string, characterId: string, periodKey: string): Promise<void>
}
