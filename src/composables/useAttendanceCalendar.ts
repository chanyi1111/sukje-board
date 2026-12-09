import { computed, onUnmounted, ref, shallowRef, watch, type Ref } from 'vue'

import { attendanceRuleOf, type AttendanceRecord } from '@/domain/attendance/Attendance'
import type { AttendanceRepository } from '@/domain/attendance/AttendanceRepository'
import {
  addDays,
  buildMonthGrid,
  completeStreak,
  dateOfKey,
  keyOf,
} from '@/domain/attendance/calendar'
import type { Character } from '@/domain/character/Character'
import { getGame } from '@/domain/game/games'
import { createResetStrategy } from '@/domain/period/ResetStrategy'
import { FirestoreAttendanceRepository } from '@/infrastructure/firestore/FirestoreAttendanceRepository'
import { taskEvents } from '@/services/events/taskEvents'
import { useAuthStore } from '@/stores/auth'

let repository: AttendanceRepository | null = null
export function getAttendanceRepository(): AttendanceRepository {
  if (repository === null) repository = new FirestoreAttendanceRepository()
  return repository
}

/** 연속 기록 계산을 위해 보이는 달보다 앞쪽 기록도 함께 불러온다 */
const LOOKBACK_DAYS = 120

/** 캐릭터 한 명의 출석 달력 상태 */
export function useAttendanceCalendar(character: Ref<Character | null>) {
  const auth = useAuthStore()

  const records = shallowRef<Map<string, AttendanceRecord>>(new Map())
  const status = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const error = ref('')
  const view = ref<{ year: number; month: number }>({ year: 2000, month: 1 })

  const basis = computed(() => (character.value ? getGame(character.value.gameId).attendance : 'daily'))
  const rule = computed(() => (character.value ? attendanceRuleOf(getGame(character.value.gameId)) : null))

  /** 지금 시각 기준 현재 주기 키 (게임 초기화 시각 반영) */
  function currentKey(): string {
    return rule.value ? createResetStrategy(rule.value).periodKey(new Date()) : ''
  }

  const grid = computed(() => {
    const weekStart = rule.value?.type === 'weekly' ? rule.value.dayOfWeek : 0
    return buildMonthGrid(view.value.year, view.value.month, basis.value, weekStart)
  })

  const todayKey = ref('')

  const monthStats = computed(() => {
    const keys =
      basis.value === 'daily'
        ? grid.value.rows.flatMap((r) => r.cells.filter((c) => c.inMonth).map((c) => c.key))
        : grid.value.rows.map((r) => r.key)
    const inView = keys.map((k) => records.value.get(k)).filter((r): r is AttendanceRecord => !!r)
    return {
      attended: inView.length,
      completed: inView.filter((r) => r.status === 'complete').length,
      streak: completeStreak(records.value, basis.value, todayKey.value),
    }
  })

  function setViewToCurrent() {
    todayKey.value = currentKey()
    const [y, m] = dateOfKey(todayKey.value).split('-').map(Number)
    view.value = { year: y ?? 2000, month: m ?? 1 }
  }

  async function load() {
    const c = character.value
    const uid = auth.user?.uid
    if (!c || !uid) return
    status.value = 'loading'
    error.value = ''
    todayKey.value = currentKey()
    try {
      const rows = grid.value.rows
      const firstDate = rows[0]?.cells[0]?.date ?? dateOfKey(todayKey.value)
      const lastRow = rows[rows.length - 1]
      const lastDate = lastRow?.cells[6]?.date ?? firstDate
      const from = keyOf(basis.value, addDays(firstDate, -LOOKBACK_DAYS))
      const to = keyOf(basis.value, lastDate)
      const list = await getAttendanceRepository().listRange(uid, c.id, from, to)
      records.value = new Map(list.map((r) => [r.periodKey, r]))
      status.value = 'ready'
    } catch (e) {
      error.value = e instanceof Error ? e.message : '출석 기록을 불러오지 못했습니다.'
      status.value = 'error'
    }
  }

  function moveMonth(delta: number) {
    const total = view.value.year * 12 + (view.value.month - 1) + delta
    view.value = { year: Math.floor(total / 12), month: (total % 12) + 1 }
    load()
  }

  // [Observer] 출석 기록이 바뀌면 달력 칸을 바로 갱신 (다시 불러오지 않음)
  const unsubscribe = taskEvents.on('attendance:recorded', ({ characterId, periodKey, record }) => {
    if (characterId !== character.value?.id) return
    const next = new Map(records.value)
    if (record) next.set(periodKey, record)
    else next.delete(periodKey)
    records.value = next
    todayKey.value = currentKey()
  })
  onUnmounted(unsubscribe)

  watch(
    character,
    (c) => {
      if (!c) return
      setViewToCurrent()
      load()
    },
    { immediate: true },
  )

  return { records, status, error, view, basis, grid, todayKey, monthStats, load, moveMonth }
}
