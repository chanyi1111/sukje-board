import {
  MapleProfileError,
  type MapleProfile,
  type MapleProfileSource,
} from '@/domain/maple/MapleProfile'
import {
  toMapleProfile,
  type NexonCharacterBasic,
  type NexonStat,
  type NexonUnion,
} from './nexonAdapter'

/** 같은 출처의 /nexon 경로 → (개발: Vite 프록시 / 배포: nginx) → open.api.nexon.com */
const BASE = '/nexon/maplestory/v1'
const CACHE_TTL_MS = 60 * 60 * 1000 // 1시간 (호출 횟수 절약)
const CACHE_PREFIX = 'maple-profile:v2:' // 저장 형식이 바뀌면 버전을 올려 예전 캐시를 무시

async function getJson<T>(path: string): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, { headers: { accept: 'application/json' } })
  } catch {
    throw new MapleProfileError('캐릭터 정보 서버에 연결할 수 없습니다.', 'unavailable')
  }
  if (res.status === 429) {
    throw new MapleProfileError('조회 요청이 많습니다. 잠시 후 다시 시도해주세요.', 'rate-limit')
  }
  if (res.status === 400 || res.status === 404) {
    throw new MapleProfileError(
      '캐릭터를 찾을 수 없어요. 게임 닉네임과 같은 이름인지 확인해주세요.',
      'not-found',
    )
  }
  if (!res.ok) {
    throw new MapleProfileError('캐릭터 정보를 불러오지 못했습니다.', 'unavailable')
  }
  // 프록시 설정이 없으면 서버가 JSON 대신 웹페이지(index.html)를 돌려준다
  const type = res.headers.get('content-type') ?? ''
  if (!type.includes('application/json')) {
    throw new MapleProfileError(
      '캐릭터 정보 서버 연결 설정을 확인해주세요. (/nexon 프록시)',
      'unavailable',
    )
  }
  return (await res.json()) as T
}

function readCache(name: string): MapleProfile | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + name)
    if (!raw) return null
    const { at, profile } = JSON.parse(raw) as { at: number; profile: MapleProfile }
    return Date.now() - at < CACHE_TTL_MS ? profile : null
  } catch {
    return null
  }
}

function writeCache(name: string, profile: MapleProfile): void {
  try {
    localStorage.setItem(CACHE_PREFIX + name, JSON.stringify({ at: Date.now(), profile }))
  } catch {
    /* 저장 공간이 없거나 막힌 환경이면 캐시 없이 동작 */
  }
}

/** MapleProfileSource 를 Nexon Open API 로 구현 */
export class NexonMapleClient implements MapleProfileSource {
  async fetchProfile(characterName: string): Promise<MapleProfile> {
    const name = characterName.trim()
    const cached = readCache(name)
    if (cached) return cached

    const { ocid } = await getJson<{ ocid: string }>(
      `/id?character_name=${encodeURIComponent(name)}`,
    )
    const q = `ocid=${encodeURIComponent(ocid)}`
    const [basic, union, stat] = await Promise.all([
      getJson<NexonCharacterBasic>(`/character/basic?${q}`),
      // 유니온·스탯 정보는 없어도 카드는 보여준다
      getJson<NexonUnion>(`/user/union?${q}`).catch(() => null),
      getJson<NexonStat>(`/character/stat?${q}`).catch(() => null),
    ])

    const profile = toMapleProfile(basic, union, stat)
    writeCache(name, profile)
    return profile
  }
}
