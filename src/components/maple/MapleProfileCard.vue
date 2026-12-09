<script setup lang="ts">
import { ref, watch } from 'vue'

import {
  formatCombatPower,
  type MapleProfile,
  type MapleProfileSource,
} from '@/domain/maple/MapleProfile'
import { NexonMapleClient } from '@/infrastructure/nexon/NexonMapleClient'

const props = defineProps<{ characterName: string; source?: MapleProfileSource }>()

const profile = ref<MapleProfile | null>(null)
const status = ref<'loading' | 'ready' | 'error'>('loading')
const error = ref('')

/** API 데이터 기준 날짜 (예: "2026-12-09T00:00+09:00" → "12월 9일 기준") */
function dateLabel(date: string | null): string {
  if (!date) return '최신 데이터'
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date)
  return m ? `${Number(m[2])}월 ${Number(m[3])}일 기준` : '최신 데이터'
}

async function load() {
  status.value = 'loading'
  error.value = ''
  try {
    profile.value = await (props.source ?? new NexonMapleClient()).fetchProfile(props.characterName)
    status.value = 'ready'
  } catch (e) {
    error.value = e instanceof Error ? e.message : '캐릭터 정보를 불러오지 못했습니다.'
    status.value = 'error'
  }
}

watch(() => props.characterName, load, { immediate: true })
</script>

<template>
  <section class="profile" aria-label="캐릭터 정보">
    <div v-if="status === 'loading'" class="skeleton">캐릭터 정보를 불러오는 중…</div>

    <div v-else-if="status === 'error'" class="error" role="alert">
      <span>{{ error }}</span>
      <button type="button" @click="load">다시 시도</button>
    </div>

    <template v-else-if="profile">
      <div class="avatar">
        <img v-if="profile.imageUrl" :src="profile.imageUrl" :alt="`${profile.name} 캐릭터 이미지`" />
      </div>
      <div class="info">
        <div class="title">
          <strong class="name">{{ profile.name }}</strong>
          <span class="world">{{ profile.world }}<template v-if="profile.guild">@{{ profile.guild }}</template></span>
        </div>
        <dl>
          <div><dt>직업</dt><dd>{{ profile.job }}</dd></div>
          <div>
            <dt>레벨</dt>
            <dd>Lv.{{ profile.level }} <span class="exp">({{ profile.expRate }}%)</span></dd>
          </div>
          <div v-if="profile.unionLevel !== null">
            <dt>유니온</dt><dd>{{ profile.unionLevel.toLocaleString('ko-KR') }}</dd>
          </div>
          <div v-if="profile.combatPower !== null">
            <dt>전투력</dt><dd class="power">{{ formatCombatPower(profile.combatPower) }}</dd>
          </div>
        </dl>
        <p class="credit">
          <span class="date">{{ dateLabel(profile.date) }}</span>
          · Data based on NEXON Open API
        </p>
      </div>
    </template>
  </section>
</template>

<style scoped>
.profile {
  display: flex;
  gap: 20px;
  align-items: center;
  padding: 16px 20px;
  background: #fff;
  border: 1px solid #e3e6ef;
  border-radius: 12px;
}
.skeleton,
.error {
  flex: 1;
  color: #8a90a2;
  font-size: 0.9rem;
}
.error {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #b42318;
}
.error button {
  padding: 4px 10px;
  border: 1px solid #b42318;
  border-radius: 6px;
  background: #fff;
  color: #b42318;
}
.avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 180px;
  height: 180px;
  flex-shrink: 0;
  overflow: hidden;
  border: 1px solid #e3e6ef;
  border-radius: 12px;
  background: #fafbfd;
}
/* API 이미지는 작은 캔버스(약 96px)에 여백이 많아서, 픽셀이 뭉개지지 않게 확대해 가운데를 보여준다 */
.avatar img {
  width: 96px;
  height: 96px;
  transform: scale(3);
  image-rendering: pixelated;
}
.info {
  flex: 1;
}
.title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.name {
  font-size: 1.3rem;
}
.world {
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 0.8rem;
  font-weight: 600;
}
dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 24px;
  margin: 0;
}
dl div {
  display: flex;
  gap: 10px;
  font-size: 0.9rem;
}
dt {
  min-width: 56px;
  color: #8a90a2;
}
dd {
  margin: 0;
  font-weight: 600;
}
.power {
  color: var(--accent-strong);
}
.exp {
  color: #5b6275;
  font-weight: 400;
}
.credit {
  margin: 10px 0 0;
  color: #b0b5c3;
  font-size: 0.7rem;
}
.credit .date {
  color: #8a90a2;
  font-weight: 600;
}
@media (max-width: 560px) {
  .profile {
    flex-direction: column;
    align-items: flex-start;
  }
  dl {
    grid-template-columns: 1fr;
  }
}
</style>
