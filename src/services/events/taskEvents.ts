import type { AttendanceRecord, AttendanceSource } from '@/domain/attendance/Attendance'
import type { Character } from '@/domain/character/Character'
import { EventBus } from '@/domain/events/EventBus'

/** 숙제 보드에서 발생하는 이벤트 표 (이름 → 전달 데이터) */
export interface TaskEvents {
  /** 숙제 체크·보스 목록 변경 등으로 보드 상태가 바뀜 (저장 성공 후 발행) */
  'board:changed': {
    uid: string
    character: Character
    items: readonly AttendanceSource[]
    at: Date
  }
  /** 출석 기록이 저장되거나(record) 지워짐(null) */
  'attendance:recorded': {
    characterId: string
    periodKey: string
    record: AttendanceRecord | null
  }
}

/** 앱 전체가 공유하는 숙제 이벤트 버스 */
export const taskEvents = new EventBus<TaskEvents>()
