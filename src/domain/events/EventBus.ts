/**
 * [Observer 패턴] 타입 안전한 이벤트 버스 (직접 구현)
 * - Subject: EventBus — 구독자 목록을 관리하고, emit() 으로 모든 구독자에게 알린다.
 * - Observer: on() 으로 등록한 함수들 — 발행하는 쪽은 누가 듣고 있는지 모른다.
 * - 새 반응(출석 기록, 달력 갱신 등)을 추가할 때 발행하는 코드를 고치지 않아도 된다.
 *
 * Events 는 "이벤트 이름 → 전달 데이터 타입" 표. 잘못된 이름이나 데이터는 컴파일 단계에서 걸러진다.
 */
export type Listener<T> = (payload: T) => void | Promise<void>

export class EventBus<Events extends object> {
  private readonly listeners = new Map<keyof Events, Set<Listener<never>>>()

  /** 구독. 반환된 함수를 호출하면 구독 해제 */
  on<K extends keyof Events>(event: K, listener: Listener<Events[K]>): () => void {
    let set = this.listeners.get(event)
    if (!set) {
      set = new Set()
      this.listeners.set(event, set)
    }
    set.add(listener as Listener<never>)
    return () => this.off(event, listener)
  }

  off<K extends keyof Events>(event: K, listener: Listener<Events[K]>): void {
    this.listeners.get(event)?.delete(listener as Listener<never>)
  }

  /**
   * 모든 구독자에게 알린다. 한 구독자가 실패해도 나머지는 계속 실행되고,
   * 실패는 모아서 돌려준다 (발행한 쪽의 원래 작업은 이미 성공했으므로 되돌리지 않는다).
   */
  async emit<K extends keyof Events>(event: K, payload: Events[K]): Promise<unknown[]> {
    const set = this.listeners.get(event)
    if (!set || set.size === 0) return []
    // async 로 감싸서, 동기적으로 throw 하는 구독자도 Promise 실패로 바꿔 모은다
    const results = await Promise.allSettled(
      [...set].map(async (listener) => (listener as Listener<Events[K]>)(payload)),
    )
    return results
      .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
      .map((r) => r.reason)
  }

  listenerCount<K extends keyof Events>(event: K): number {
    return this.listeners.get(event)?.size ?? 0
  }
}
