# 숙제보드 (sukje-board)

게임 "숙제"(일일·주간 반복 콘텐츠)를 캐릭터별로 체크하고, 게임마다 다른 초기화 시각에 맞춰 자동으로 새 주기로 넘어가는 웹 서비스입니다.
메이플스토리(주간 콘텐츠)와 트릭컬 리바이브(일일 콘텐츠)를 지원합니다.

- 배포 주소: http://s.jedutools.io:22083
- 기술: Vue 3 + TypeScript + Vite / Pinia / Vue Router / Firebase Authentication + Cloud Firestore / Vitest / GitHub Actions / JCloud(Ubuntu 24.04 + nginx)

## 주요 기능

| 기능 | 설명 |
|---|---|
| 로그인 | 이메일·비밀번호 회원가입, 로그인, 로그아웃. 로그인하지 않으면 숙제 화면에 들어갈 수 없음 |
| 캐릭터 관리 | 게임별 캐릭터 등록·이름 수정·삭제 (같은 게임 안 이름 중복 불가) |
| 숙제 보드 | 게임 정의에 따라 체크형 / 횟수형(+1·-1) / 값 기록형 / 묶음형 숙제 표시 |
| 자동 초기화 | 트릭컬 매일 04:00, 트릭컬 주간퀘 매주 월 04:00, 메이플 매주 목 00:00 기준으로 주기 계산. 주기가 바뀌면 체크가 초기화되어 보이고 지난 기록은 보관 |
| 주간 보스 | 캐릭터마다 보스 이름 + 난이도 등록 (최대 12개, 같은 보스 난이도 중복 불가), 순서 변경, 보스별 체크 |
| 출석부 | 숙제를 체크하면 자동으로 출석 도장 (트릭컬은 하루 단위, 메이플은 주 단위), 연속 완료 표시 |
| 게임별 테마 | 메이플 주황, 트릭컬 초록 포인트 색 |
| 메이플 캐릭터 정보 | 캐릭터 이름(게임 닉네임)으로 Nexon Open API 조회 → 이미지·월드·길드·직업·레벨·유니온·전투력·기준일 카드 |

### 서비스 규칙

1. 같은 게임 안에서 캐릭터 이름 중복 금지
2. 횟수형 숙제는 0 미만·최대 횟수 초과 불가 (화면 + Security Rules)
3. 주기 경계: 트릭컬 03:59 기록은 전날, 04:00부터 새 날 / 메이플 수요일 23:59는 지난주, 목요일 00:00부터 새 주
4. 화면을 띄워 둔 사이 초기화 시각이 지나면 지난 주기 숙제는 잠김 상태가 되어 저장 거절
5. 주간 보스는 캐릭터당 12개까지, 같은 보스는 하나의 난이도로만 등록
6. 캐릭터를 삭제하면 체크 기록·보스 목록·출석 기록도 함께 삭제

## 실행 방법

필요 환경: Node.js 22.18 이상 또는 24.12 이상

```bash
npm install
```

프로젝트 루트에 `.env.local` 을 만들고 Firebase 웹 앱 설정값을 넣습니다. (Firebase 콘솔 → 프로젝트 설정 → 내 앱)
이 파일은 `.gitignore`(`*.local`)로 저장소에 올라가지 않습니다.

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=

# Nexon Open API 키 — VITE_ 를 붙이지 않는다 (브라우저 번들에 들어가지 않고 개발 서버 프록시에서만 사용)
NEXON_API_KEY=
```

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 (http://localhost:5173) |
| `npm run build` | 타입 검사 + 배포용 빌드 (`dist/`) |
| `npm run type-check` | 타입 검사만 |
| `npm run test:unit -- --run` | 단위 테스트 1회 실행 |
| `npm run lint` | 린트 |

## Firebase 설정

1. Firebase 프로젝트 생성 → 웹 앱 추가 → 설정값을 `.env.local` 에 입력
2. Authentication → 로그인 방법 → **이메일/비밀번호** 사용 설정
3. Authentication → 설정 → 승인된 도메인에 배포 도메인(`s.jedutools.io`) 추가
4. Firestore Database 생성 (프로덕션 모드, `asia-northeast3`)
5. Firestore → 규칙 탭에 저장소의 [`firestore.rules`](./firestore.rules) 내용을 붙여 넣고 게시

### 데이터 구조

```
users/{uid}/characters/{characterId}                  gameId, name, createdAt
  ├─ checks/{periodKey}_{taskId}                       taskId, periodKey, count, value, updatedAt
  ├─ bosses/{bossId}                                   name, difficulty, order, createdAt
  └─ attendance/{periodKey}                            periodKey, status, done, total, updatedAt
```

- `periodKey`: `D2026-12-10`(일일 주기), `W2026-12-10`(주간 주기, 그 주 초기화 요일의 날짜)
- 숙제 목록·초기화 규칙은 사용자 데이터가 아니라 코드의 게임 정의(`src/domain/game/games.ts`)에 있습니다.

### 접근 권한 (Security Rules 요약)

| 경로 | 비로그인 | 본인 | 다른 사용자 |
|---|---|---|---|
| `users/{uid}/**` 읽기 | 거절 | 허용 | 거절 |
| 캐릭터 생성·수정 | 거절 | 필드 검증 후 허용 (게임 2종, 이름 1~20자, 게임·생성일 변경 불가) | 거절 |
| 체크 기록 쓰기 | 거절 | 문서 id = `periodKey_taskId`, 횟수 범위 검증 후 허용 | 거절 |
| 보스 쓰기 | 거절 | 이름 1~20자, 난이도 5종만 허용 | 거절 |
| 출석 쓰기 | 거절 | 문서 id = periodKey, 상태 complete/partial만 허용 | 거절 |

※ 캐릭터당 보스 12개 제한은 Rules로 문서 개수를 셀 수 없어 앱(`BossService`)에서 검사합니다.
※ 횟수형 숙제의 최대 횟수(`maxCountFor`)는 `games.ts` 와 같은 값으로 유지해야 합니다.

## 배포 (JCloud)

JCloud 인스턴스(Ubuntu 24.04)에서 nginx 가 빌드 결과물을 제공합니다.

| 내부 포트 | 외부 주소 | 용도 |
|---|---|---|
| 7777 | s.jedutools.io:12083 | SSH |
| 80 | s.jedutools.io:22083 | 웹 (nginx) |

```bash
# 1) 로컬에서 빌드 (.env.local 값이 빌드 결과물에 포함됨)
npm run build

# 2) 업로드
scp -i <키.pem> -P 12083 -r dist/* ubuntu@s.jedutools.io:/var/www/sukje-board/
```

서버의 nginx 설정 (`/etc/nginx/sites-available/sukje-board`):

```nginx
server {
    listen 80;
    server_name _;
    root /var/www/sukje-board;
    index index.html;

    # Nexon Open API 프록시: 키는 서버 설정에만 두고 브라우저에는 노출하지 않음
    location /nexon/ {
        proxy_pass https://open.api.nexon.com/;
        proxy_set_header Host open.api.nexon.com;
        proxy_set_header x-nxopen-api-key "<Nexon API 키>";
        proxy_ssl_server_name on;
    }

    # Vue Router 주소(/characters/...)에서 새로고침해도 404가 나지 않도록 index.html 로 넘김
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Nexon Open API 호출 경로: 브라우저 `/nexon/...` → (개발: Vite `server.proxy` / 배포: nginx) → `https://open.api.nexon.com/...`
응답은 브라우저에 1시간 캐시하여 호출 횟수를 줄입니다.

SSH 키·비밀번호, 테스트 계정 정보는 저장소에 넣지 않고 LMS 제출란에 작성합니다.

## 코드 구조

화면 → 처리 규칙 → 데이터 접근 순서로 역할을 나눴습니다.

```
src/
├─ views/, components/         화면 (입력·표시)
├─ composables/, stores/       화면 상태 (Pinia, 숙제 보드, 출석 달력)
├─ services/                   처리 규칙 (검사·계산·이벤트) — Firebase 를 직접 모름
├─ domain/                     순수 모델·규칙·인터페이스 (게임 정의, 숙제, 주기, 보스, 출석, 이벤트)
└─ infrastructure/             Firebase 연결·Firestore 저장소·문서 변환
```

### 적용한 디자인 패턴 (9종)

| 패턴 | 적용 기능 | 위치 |
|---|---|---|
| Singleton | Firebase 연결을 하나만 만들어 공유 | `src/infrastructure/firebase/FirebaseClient.ts` |
| Repository | 저장소 계약과 Firestore 구현 분리 (테스트는 메모리 구현) | `src/domain/**/…Repository.ts`, `src/infrastructure/firestore/Firestore…Repository.ts` |
| Adapter | Firestore 문서 ↔ 도메인 모델, Firebase Auth ↔ AuthService | `src/infrastructure/firestore/*Adapter.ts`, `src/services/auth/FirebaseAuthService.ts` |
| Strategy | 초기화 규칙 (매일 / 매주) 주기 계산 | `src/domain/period/ResetStrategy.ts` |
| Factory | 숙제 정의 → 체크형·횟수형·값형·묶음형 객체 생성 | `src/domain/task/TaskFactory.ts` |
| Template Method | 숙제 처리 흐름 고정 (상태 검사 → 유형별 계산 → 범위 검사) | `src/domain/task/Task.ts` (`apply`) |
| State | 숙제 상태(미완료·진행중·완료·잠김)별 허용 동작 | `src/domain/task/TaskState.ts` |
| Composite | 주간 보스 묶음 ↔ 보스별 하위 숙제 | `src/domain/task/Task.ts` (`GroupTask`) |
| Observer | 숙제 변경 → 출석 자동 기록 → 달력 갱신 | `src/domain/events/EventBus.ts`, `src/services/attendance/AttendanceRecorder.ts` |

※ Adapter 는 Nexon API 응답 → `MapleProfile` 변환(`src/infrastructure/nexon/nexonAdapter.ts`)에도 같은 방식으로 적용했습니다.

## 테스트와 CI

- 단위 테스트: 각 폴더의 `__tests__/*.spec.ts` (주기 경계, 숙제 상태 전이, 서비스 규칙, 문서 변환, 이벤트 버스, 출석 계산 등)
- GitHub Actions(`.github/workflows/ci.yml`): `main` push·PR 마다 `npm ci` → `npm run build`(타입 검사 포함) → `npm run test:unit -- --run`

## 개발 과정

- 기능 단위로 Issue → Branch → Pull Request(`Closes #번호`) → CI 통과 후 병합
- 외부 자료·AI 활용: Vue/Vite 프로젝트 템플릿(create-vue)으로 시작했고, 설계 논의와 코드 초안 작성에 AI(Claude)를 활용했습니다. AI가 작성한 코드는 직접 실행·타입 검사·단위 테스트·배포 환경 확인으로 검증했고, 오류(예: `ref()` 로 감싼 클래스 타입 오류, 주간퀘 초기화 규칙 오류)는 원인을 찾아 `fix` 커밋으로 수정했습니다. 자세한 구분은 보고서에 정리합니다.
