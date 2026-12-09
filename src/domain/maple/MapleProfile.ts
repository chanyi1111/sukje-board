/** 메이플스토리 캐릭터 소개 카드에 보여줄 정보 (Nexon Open API 기반) */
export interface MapleProfile {
  name: string
  world: string
  job: string
  level: number
  /** 경험치 % (예: "99.869") */
  expRate: string
  guild: string | null
  imageUrl: string | null
  unionLevel: number | null
  /** 전투력 (최종 스탯의 '전투력') */
  combatPower: number | null
  /** API 데이터 기준 시각 */
  date: string | null
}

/** 캐릭터 정보 조회 계약 — 화면은 Nexon API 를 직접 모른다 */
export interface MapleProfileSource {
  fetchProfile(characterName: string): Promise<MapleProfile>
}

/** 전투력을 한국식 단위로 (예: 123456789 → "1억 2345만 6789") */
export function formatCombatPower(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '-'
  const eok = Math.floor(value / 100_000_000)
  const man = Math.floor((value % 100_000_000) / 10_000)
  const rest = Math.floor(value % 10_000)
  const parts: string[] = []
  if (eok > 0) parts.push(`${eok}억`)
  if (man > 0) parts.push(`${man}만`)
  if (rest > 0 || parts.length === 0) parts.push(String(rest))
  return parts.join(' ')
}

export class MapleProfileError extends Error {
  constructor(
    message: string,
    readonly reason: 'not-found' | 'unavailable' | 'rate-limit' | 'unknown',
  ) {
    super(message)
    this.name = 'MapleProfileError'
  }
}
