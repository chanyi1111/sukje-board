import { computeAttendance } from '@/domain/attendance/Attendance'
import type { AttendanceRepository } from '@/domain/attendance/AttendanceRepository'
import type { EventBus } from '@/domain/events/EventBus'
import { getGame } from '@/domain/game/games'
import type { TaskEvents } from '@/services/events/taskEvents'

/**
 * [Observer] 'board:changed' 를 구독해서 출석부에 자동으로 도장을 찍는 구독자.
 * 숙제 체크 코드(TaskService, useTaskBoard)는 출석 기능의 존재를 모른다.
 */
export class AttendanceRecorder {
  private unsubscribe: (() => void) | null = null

  constructor(
    private readonly repository: AttendanceRepository,
    private readonly bus: EventBus<TaskEvents>,
  ) {}

  start(): void {
    if (this.unsubscribe) return
    this.unsubscribe = this.bus.on('board:changed', (payload) => this.record(payload))
  }

  stop(): void {
    this.unsubscribe?.()
    this.unsubscribe = null
  }

  async record({ uid, character, items, at }: TaskEvents['board:changed']): Promise<void> {
    const basis = getGame(character.gameId).attendance
    const summary = computeAttendance(items, basis)
    if (!summary) return

    if (summary.status === null) {
      await this.repository.remove(uid, character.id, summary.periodKey)
      await this.bus.emit('attendance:recorded', {
        characterId: character.id,
        periodKey: summary.periodKey,
        record: null,
      })
      return
    }

    const record = {
      periodKey: summary.periodKey,
      status: summary.status,
      done: summary.done,
      total: summary.total,
      updatedAt: at,
    }
    await this.repository.save(uid, character.id, record)
    await this.bus.emit('attendance:recorded', {
      characterId: character.id,
      periodKey: summary.periodKey,
      record,
    })
  }
}
