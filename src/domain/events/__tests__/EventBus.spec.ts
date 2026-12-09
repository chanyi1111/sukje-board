import { describe, expect, it } from 'vitest'

import { EventBus } from '../EventBus'

interface TestEvents {
  ping: { n: number }
  other: string
}

describe('EventBus (Observer)', () => {
  it('구독한 모든 구독자에게 알린다', async () => {
    const bus = new EventBus<TestEvents>()
    const got: number[] = []
    bus.on('ping', ({ n }) => void got.push(n))
    bus.on('ping', ({ n }) => void got.push(n * 10))
    await bus.emit('ping', { n: 2 })
    expect(got).toEqual([2, 20])
  })

  it('다른 이벤트 구독자는 호출되지 않는다', async () => {
    const bus = new EventBus<TestEvents>()
    let called = false
    bus.on('other', () => void (called = true))
    await bus.emit('ping', { n: 1 })
    expect(called).toBe(false)
  })

  it('구독 해제하면 더 이상 알림을 받지 않는다', async () => {
    const bus = new EventBus<TestEvents>()
    let count = 0
    const off = bus.on('ping', () => void count++)
    await bus.emit('ping', { n: 1 })
    off()
    await bus.emit('ping', { n: 1 })
    expect(count).toBe(1)
    expect(bus.listenerCount('ping')).toBe(0)
  })

  it('한 구독자가 실패해도 나머지는 실행되고, 실패는 모아서 돌려준다', async () => {
    const bus = new EventBus<TestEvents>()
    let ok = false
    bus.on('ping', () => {
      throw new Error('boom')
    })
    bus.on('ping', () => void (ok = true))
    const errors = await bus.emit('ping', { n: 1 })
    expect(ok).toBe(true)
    expect(errors).toHaveLength(1)
  })
})
