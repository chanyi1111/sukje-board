import type { MapleProfile } from '@/domain/maple/MapleProfile'

/**
 * [Adapter 패턴] Nexon Open API 응답(snake_case, 여러 엔드포인트) → 앱의 MapleProfile
 */
export interface NexonCharacterBasic {
  date?: string | null
  character_name?: string
  world_name?: string
  character_class?: string
  character_level?: number
  character_exp_rate?: string
  character_guild_name?: string | null
  character_image?: string | null
}

export interface NexonUnion {
  union_level?: number | null
}

export interface NexonStat {
  final_stat?: { stat_name?: string; stat_value?: string | null }[]
}

/** 최종 스탯 목록에서 '전투력' 값을 숫자로 꺼낸다 (값은 "123456789" 같은 문자열) */
export function combatPowerOf(stat: NexonStat | null): number | null {
  const raw = stat?.final_stat?.find((s) => s.stat_name === '전투력')?.stat_value
  if (raw == null) return null
  const value = Number(String(raw).replace(/,/g, ''))
  return Number.isFinite(value) ? value : null
}

export function toMapleProfile(
  basic: NexonCharacterBasic,
  union: NexonUnion | null,
  stat: NexonStat | null = null,
): MapleProfile {
  return {
    name: basic.character_name ?? '',
    world: basic.world_name ?? '',
    job: basic.character_class ?? '',
    level: basic.character_level ?? 0,
    expRate: basic.character_exp_rate ?? '0',
    guild: basic.character_guild_name || null,
    imageUrl: basic.character_image || null,
    unionLevel: union?.union_level ?? null,
    combatPower: combatPowerOf(stat),
    date: basic.date ?? null,
  }
}
