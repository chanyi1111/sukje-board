import type { GameDefinition, ResetRule, TaskDefinition } from '@/domain/game/types'
import { GroupTask, type Task } from '@/domain/task/Task'

/** 출석 단위: 트릭컬은 하루, 메이플은 한 주 */
export type AttendanceBasis = 'daily' | 'weekly'

/** complete: 그 주기의 숙제를 모두 완료 / partial: 일부만 */
export type AttendanceStatus = 'complete' | 'partial'

/** 주기(periodKey) 하나의 출석 기록 */
export interface AttendanceRecord {
  periodKey: string
  status: AttendanceStatus
  done: number
  total: number
  updatedAt: Date
}

/** 출석 계산에 필요한 숙제 정보 (TaskItem 의 일부) */
export interface AttendanceSource {
  definition: TaskDefinition
  task: Task
  periodKey: string
}

export interface AttendanceSummary {
  periodKey: string
  done: number
  total: number
  /** null: 아무것도 하지 않음 (기록 삭제) */
  status: AttendanceStatus | null
}

/** 게임의 출석 단위에 해당하는 초기화 규칙 (출석 숙제 중 첫 번째 숙제의 규칙) */
export function attendanceRuleOf(game: GameDefinition): ResetRule {
  const task = game.tasks.find((t) => t.reset.type === game.attendance)
  if (!task) throw new Error(`${game.name} 에는 출석 기준(${game.attendance}) 숙제가 없습니다.`)
  return task.reset
}

/**
 * 지금 숙제 상태로 이번 주기의 출석을 계산한다.
 * - 출석 단위와 같은 초기화 주기를 가진 숙제만 센다 (트릭컬 주간퀘는 일일 출석에 넣지 않음)
 * - 하위 숙제가 없는 묶음(보스 0개)은 할 일이 없으므로 제외한다
 */
export function computeAttendance(
  items: readonly AttendanceSource[],
  basis: AttendanceBasis,
): AttendanceSummary | null {
  const relevant = items.filter(
    (i) =>
      i.definition.reset.type === basis &&
      !(i.task instanceof GroupTask && i.task.children.length === 0),
  )
  const first = relevant[0]
  if (!first) return null

  const periodKey = first.periodKey
  const sameTerm = relevant.filter((i) => i.periodKey === periodKey)
  const total = sameTerm.length
  const done = sameTerm.filter((i) => i.task.isComplete()).length
  const status: AttendanceStatus | null = done === 0 ? null : done === total ? 'complete' : 'partial'
  return { periodKey, done, total, status }
}
