import { describe, expect, it } from 'vitest'

import { combatPowerOf, toMapleProfile } from '../nexonAdapter'
import { formatCombatPower } from '@/domain/maple/MapleProfile'

describe('nexonAdapter', () => {
  it('Nexon 응답을 MapleProfile 로 바꾼다', () => {
    const profile = toMapleProfile(
      {
        date: '2026-12-09T00:00+09:00',
        character_name: '버기찬이',
        world_name: '엘리시움',
        character_class: '캡틴',
        character_level: 289,
        character_exp_rate: '99.869',
        character_guild_name: '녹턴',
        character_image: 'https://open.api.nexon.com/static/maplestory/character/look/X',
      },
      { union_level: 9230 },
      { final_stat: [{ stat_name: '최대 HP', stat_value: '100' }, { stat_name: '전투력', stat_value: '123456789' }] },
    )
    expect(profile).toMatchObject({
      name: '버기찬이',
      world: '엘리시움',
      job: '캡틴',
      level: 289,
      expRate: '99.869',
      guild: '녹턴',
      unionLevel: 9230,
      combatPower: 123456789,
    })
  })

  it('길드·유니온 정보가 없으면 null', () => {
    const profile = toMapleProfile({ character_name: 'a', character_guild_name: null }, null)
    expect(profile.guild).toBeNull()
    expect(profile.unionLevel).toBeNull()
    expect(profile.imageUrl).toBeNull()
    expect(profile.combatPower).toBeNull()
  })

  it('전투력 값이 없거나 숫자가 아니면 null', () => {
    expect(combatPowerOf({ final_stat: [{ stat_name: '전투력', stat_value: null }] })).toBeNull()
    expect(combatPowerOf({ final_stat: [] })).toBeNull()
  })

  it('전투력 한국식 표기', () => {
    expect(formatCombatPower(123456789)).toBe('1억 2345만 6789')
    expect(formatCombatPower(50000000)).toBe('5000만')
    expect(formatCombatPower(0)).toBe('0')
  })
})
