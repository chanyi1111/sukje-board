import { describe, expect, it } from 'vitest'

import type { TaskDefinition } from '@/domain/game/types'
import { TaskFactory } from '@/domain/task/TaskFactory'
import { computeAttendance, type AttendanceSource } from '../Attendance'

const daily = { type: 'daily', hour: 4 } as const
const weekly = { type: 'weekly', dayOfWeek: 1, hour: 4 } as const

const source = (id: string, done: boolean, reset: TaskDefinition['reset'], periodKey: string): AttendanceSource => {
  const definition: TaskDefinition = { id, name: id, kind: 'check', reset }
  return {
    definition,
    task: TaskFactory.create(definition, { count: done ? 1 : 0, value: null }),
    periodKey,
  }
}

describe('computeAttendance', () => {
  it('일일 숙제를 모두 끝내면 complete', () => {
    const items = [source('a', true, daily, 'D2026-12-10'), source('b', true, daily, 'D2026-12-10')]
    expect(computeAttendance(items, 'daily')).toEqual({
      periodKey: 'D2026-12-10',
      done: 2,
      total: 2,
      status: 'complete',
    })
  })

  it('일부만 끝내면 partial, 하나도 안 했으면 null', () => {
    const partial = [source('a', true, daily, 'D2026-12-10'), source('b', false, daily, 'D2026-12-10')]
    expect(computeAttendance(partial, 'daily')?.status).toBe('partial')
    const none = [source('a', false, daily, 'D2026-12-10')]
    expect(computeAttendance(none, 'daily')?.status).toBeNull()
  })

  it('출석 단위와 다른 주기의 숙제(트릭컬 주간퀘)는 세지 않는다', () => {
    const items = [
      source('a', true, daily, 'D2026-12-10'),
      source('weekly-quest', false, weekly, 'W2026-12-07'),
    ]
    expect(computeAttendance(items, 'daily')).toMatchObject({ status: 'complete', total: 1 })
  })

  it('보스가 0개인 주간 보스(빈 묶음)는 할 일이 없으므로 제외한다', () => {
    const w = { type: 'weekly', dayOfWeek: 4, hour: 0 } as const
    const emptyGroup: AttendanceSource = {
      definition: { id: 'weekly-boss', name: '주간 보스', kind: 'group', reset: w },
      task: TaskFactory.create(
        { id: 'weekly-boss', name: '주간 보스', kind: 'group', reset: w },
        undefined,
        { children: [] },
      ),
      periodKey: 'W2026-12-10',
    }
    const items = [emptyGroup, source('epic', true, w, 'W2026-12-10')]
    expect(computeAttendance(items, 'weekly')).toMatchObject({ status: 'complete', total: 1 })
  })

  it('출석 단위 숙제가 없으면 null', () => {
    expect(computeAttendance([source('a', true, weekly, 'W2026-12-07')], 'daily')).toBeNull()
  })
})
