<script setup lang="ts">
import { toRef } from 'vue'

import { useAttendanceCalendar } from '@/composables/useAttendanceCalendar'
import type { AttendanceRecord } from '@/domain/attendance/Attendance'
import type { Character } from '@/domain/character/Character'

const props = defineProps<{ character: Character }>()
const cal = useAttendanceCalendar(toRef(props, 'character'))

function recordOf(key: string): AttendanceRecord | undefined {
  return cal.records.value.get(key)
}

function statusClass(key: string): string {
  const r = recordOf(key)
  return r ? `is-${r.status}` : 'is-none'
}

function titleOf(key: string): string {
  const r = recordOf(key)
  if (!r) return '기록 없음'
  return r.status === 'complete' ? `완료 (${r.done}/${r.total})` : `일부 (${r.done}/${r.total})`
}
</script>

<template>
  <section class="attendance" aria-label="출석 달력">
    <header class="cal-header">
      <h2>출석부</h2>
      <div class="nav">
        <button type="button" aria-label="이전 달" @click="cal.moveMonth(-1)">◀</button>
        <span class="month">{{ cal.view.value.year }}년 {{ cal.view.value.month }}월</span>
        <button type="button" aria-label="다음 달" @click="cal.moveMonth(1)">▶</button>
      </div>
    </header>

    <p v-if="cal.status.value === 'error'" class="cal-error" role="alert">
      {{ cal.error.value }}
      <button type="button" @click="cal.load()">다시 시도</button>
    </p>

    <div class="grid" :class="[`basis-${cal.basis.value}`, { loading: cal.status.value === 'loading' }]">
      <div class="weekdays">
        <span v-for="w in cal.grid.value.weekdays" :key="w">{{ w }}</span>
        <span v-if="cal.basis.value === 'weekly'" class="week-col">주간</span>
      </div>

      <!-- 일일 출석: 날짜 칸마다 도장 -->
      <template v-if="cal.basis.value === 'daily'">
        <div v-for="row in cal.grid.value.rows" :key="row.key" class="row">
          <span
            v-for="cell in row.cells"
            :key="cell.date"
            class="cell"
            :class="[
              statusClass(cell.key),
              { out: !cell.inMonth, today: cell.key === cal.todayKey.value },
            ]"
            :title="`${cell.date} · ${titleOf(cell.key)}`"
          >
            <span class="day">{{ cell.day }}</span>
            <span class="stamp" aria-hidden="true" />
          </span>
        </div>
      </template>

      <!-- 주간 출석: 한 줄 = 게임의 한 주, 줄 전체를 칠함 -->
      <template v-else>
        <div
          v-for="row in cal.grid.value.rows"
          :key="row.key"
          class="row week-row"
          :class="[statusClass(row.key), { today: row.key === cal.todayKey.value }]"
          :title="titleOf(row.key)"
        >
          <span v-for="cell in row.cells" :key="cell.date" class="cell" :class="{ out: !cell.inMonth }">
            <span class="day">{{ cell.day }}</span>
          </span>
          <span class="week-badge">
            {{ recordOf(row.key)?.status === 'complete' ? '완료' : recordOf(row.key) ? '일부' : '' }}
          </span>
        </div>
      </template>
    </div>

    <footer class="cal-footer">
      <span class="legend"><i class="dot is-complete" /> 완료</span>
      <span class="legend"><i class="dot is-partial" /> 일부만</span>
      <span class="stats">
        이번 달 출석 <strong>{{ cal.monthStats.value.attended }}</strong>{{ cal.basis.value === 'daily' ? '일' : '주' }}
        · 완료 <strong>{{ cal.monthStats.value.completed }}</strong>
        · 연속 완료 <strong>{{ cal.monthStats.value.streak }}</strong>{{ cal.basis.value === 'daily' ? '일' : '주' }}
        <template v-if="cal.monthStats.value.streak >= 3"> 🔥</template>
      </span>
    </footer>
  </section>
</template>

<style scoped>
.attendance {
  padding: 16px 20px;
  background: #fff;
  border: 1px solid #e3e6ef;
  border-radius: 12px;
}
.cal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
h2 {
  margin: 0;
  padding-left: 10px;
  border-left: 3px solid var(--accent);
  font-size: 1rem;
}
.nav {
  display: flex;
  align-items: center;
  gap: 8px;
}
.nav button {
  padding: 2px 8px;
  border: 1px solid #d0d4e0;
  border-radius: 6px;
  background: #fff;
  font-size: 0.8rem;
}
.nav button:hover {
  border-color: var(--accent);
  color: var(--accent-strong);
}
.month {
  min-width: 96px;
  text-align: center;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.grid.loading {
  opacity: 0.5;
}
.weekdays,
.row {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}
.basis-weekly .weekdays,
.basis-weekly .row {
  grid-template-columns: repeat(7, 1fr) 52px;
}
.weekdays {
  margin-bottom: 4px;
  color: #8a90a2;
  font-size: 0.75rem;
  text-align: center;
}
.row {
  margin-bottom: 4px;
}
.cell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  height: 44px;
  border-radius: 8px;
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
}
.cell.out .day {
  color: #c4c8d4;
}
/* 일일 출석 도장 */
.stamp {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.basis-daily .cell.is-complete {
  background: var(--accent-soft);
}
.basis-daily .cell.is-complete .stamp {
  background: var(--accent);
}
.basis-daily .cell.is-partial .stamp {
  border: 2px solid var(--accent);
  background: linear-gradient(90deg, var(--accent) 50%, transparent 50%);
}
.basis-daily .cell.today {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
  font-weight: 700;
}
/* 주간 출석: 줄 전체 색칠 */
.week-row {
  border-radius: 8px;
}
.week-row .cell {
  height: 36px;
}
.week-row.is-complete {
  background: var(--accent);
  color: #fff;
}
.week-row.is-complete .cell.out .day {
  color: rgb(255 255 255 / 0.55);
}
.week-row.is-partial {
  background: var(--accent-soft);
}
.week-row.today {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
.week-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 700;
}
.week-row.is-partial .week-badge {
  color: var(--accent-strong);
}
.cal-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 10px;
  color: #5b6275;
  font-size: 0.8rem;
}
.legend {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.dot.is-complete {
  background: var(--accent);
}
.dot.is-partial {
  border: 2px solid var(--accent);
  background: linear-gradient(90deg, var(--accent) 50%, transparent 50%);
}
.stats {
  margin-left: auto;
}
.stats strong {
  color: var(--accent-strong);
}
.cal-error {
  margin: 0 0 8px;
  color: #b42318;
  font-size: 0.85rem;
}
.cal-error button {
  margin-left: 8px;
  padding: 2px 8px;
  border: 1px solid #b42318;
  border-radius: 6px;
  background: #fff;
  color: #b42318;
}
</style>
