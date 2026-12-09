import { describe, expect, it } from 'vitest'

import type { AttendanceRecord } from '@/domain/attendance/Attendance'
import type { AttendanceRepository } from '@/domain/attendance/AttendanceRepository'
import type { Character } from '@/domain/character/Character'
import { EventBus } from '@/domain/events/EventBus'
import { TaskFactory } from '@/domain/task/TaskFactory'
import type { TaskEvents } from '@/services/events/taskEvents'
import { AttendanceRecorder } from '../AttendanceRecorder'

class InMemoryAttendanceRepository implements AttendanceRepository {
  data = new Map<string, AttendanceRecord>()
  async listRange() {
    return [...this.data.values()]
  }
  async save(_u: string, _c: string, record: AttendanceRecord) {
    this.data.set(record.periodKey, record)
  }
  async remove(_u: string, _c: string, periodKey: string) {
    this.data.delete(periodKey)
  }
}

const trickcal: Character = { id: 'c1', gameId: 'trickcal', name: '버터', createdAt: new Date(0) }
const daily = { type: 'daily', hour: 4 } as const
const item = (id: string, done: boolean) => {
  const definition = { id, name: id, kind: 'check', reset: daily } as const
  return {
    definition,
    task: TaskFactory.create(definition, { count: done ? 1 : 0, value: null }),
    periodKey: 'D2026-12-10',
  }
}

describe('AttendanceRecorder (Observer 구독자)', () => {
  it('board:changed 를 받으면 출석을 저장하고 attendance:recorded 를 발행한다', async () => {
    const bus = new EventBus<TaskEvents>()
    const repo = new InMemoryAttendanceRepository()
    new AttendanceRecorder(repo, bus).start()

    const recorded: (AttendanceRecord | null)[] = []
    bus.on('attendance:recorded', ({ record }) => void recorded.push(record))

    await bus.emit('board:changed', {
      uid: 'u1',
      character: trickcal,
      items: [item('a', true), item('b', false)],
      at: new Date(),
    })
    expect(repo.data.get('D2026-12-10')?.status).toBe('partial')

    await bus.emit('board:changed', {
      uid: 'u1',
      character: trickcal,
      items: [item('a', true), item('b', true)],
      at: new Date(),
    })
    expect(repo.data.get('D2026-12-10')?.status).toBe('complete')
    expect(recorded.map((r) => r?.status)).toEqual(['partial', 'complete'])
  })

  it('체크를 모두 풀면 그날 기록을 지운다', async () => {
    const bus = new EventBus<TaskEvents>()
    const repo = new InMemoryAttendanceRepository()
    const recorder = new AttendanceRecorder(repo, bus)
    recorder.start()

    await bus.emit('board:changed', { uid: 'u1', character: trickcal, items: [item('a', true)], at: new Date() })
    await bus.emit('board:changed', { uid: 'u1', character: trickcal, items: [item('a', false)], at: new Date() })
    expect(repo.data.size).toBe(0)
  })

  it('stop() 후에는 기록하지 않는다', async () => {
    const bus = new EventBus<TaskEvents>()
    const repo = new InMemoryAttendanceRepository()
    const recorder = new AttendanceRecorder(repo, bus)
    recorder.start()
    recorder.stop()
    await bus.emit('board:changed', { uid: 'u1', character: trickcal, items: [item('a', true)], at: new Date() })
    expect(repo.data.size).toBe(0)
  })
})
