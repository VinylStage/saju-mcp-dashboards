# Security

> fortuneteller MCP 서버 보안 고려사항

## 위협 모델

이 프로젝트는 사주 분석 MCP 서버와 웹 대시보드로, 민감한 개인정보(이름, 생년월일시, 성별, 출생지)를 처리한다.

> 최종 갱신: 2026-12-14

### 처리하는 민감 데이터

| 데이터 | 민감도 | 저장 여부 |
|--------|--------|-----------|
| 생년월일시 | 중 | MCP: 메모리 캐시·출생 프로필만 (프로세스 종료 시 소멸). 대시보드: `data/*.json` 파일에 저장 |
| 성별 | 저 | 위와 같음 |
| 출생지 | 저 | 위와 같음 |
| 이름 | 중 | MCP: 출생 프로필(`manage_settings set_profile`)에 메모리로만 보관. 대시보드: 저장 파일 `meta.name`과 파일명에 포함 |

## 입력 검증

### Zod 스키마 검증

모든 MCP 도구 입력은 `src/schemas/index.ts`의 Zod 스키마로 검증된다:

- 날짜 형식: `YYYY-MM-DD` 패턴 매칭
- 시간 형식: `HH:mm` 패턴 매칭
- 달력 타입: `'solar' | 'lunar'` 리터럴
- 성별: `'male' | 'female'` 리터럴
- 숫자 범위: 월 1-12, 시 0-23

### 문자열 처리

- 입력 문자열은 구조화된 포맷만 허용 (자유 텍스트 입력 없음)
- SQL 인젝션 해당 없음 (DB 미사용)
- XSS 해당 없음 (HTML 렌더링 없음)

## 데이터 보호

### 저장 위치

- MCP 도구 경로(stdio/SSE): 개인정보를 파일시스템, DB, 외부 서비스에 저장하지 않음
- 웹 대시보드 경로: 사용자가 저장한 분석을 서버의 `data/` 디렉터리에 JSON 파일로 저장 (`.gitignore` 대상)
- Workers 원격 MCP 경로(#53): 로그인한 사용자의 출생 정보만 D1 `profiles`에 저장. AES-256-GCM, 키는 Worker 시크릿 `PROFILE_ENC_KEY`(32바이트, 저장소·채팅에 원문 없음), 사용자 ID(`google-<sub>`)를 AAD로 묶어 다른 행으로 옮기면 복호화 실패. 사용자는 `delete_my_profile`로 지운다(동의 기록 포함, D1 Time Travel에는 최대 30일 잔존). 키를 잃으면 기존 프로필은 복구 불가(재저장 필요)
- 처리방침 동의(#65): 동의 화면에서 처리방침·만 14세 확인 필수, D1 `consents`에 사용자·버전·시각 기록. 처리방침은 `/privacy`, 내용 변경 시 `POLICY_VERSION` 올림, 동의 항목이 바뀔 때만 `CONSENT_VERSION` 올림(#77). 현재 동의 기준 기록이 없으면 `delete_my_profile` 외 도구 호출 거부(동의 전 발급 토큰·버전 변경 뒤 토큰, #68·#70). 동의 화면은 수집·이용, 국외 이전(별도 동의), 만 14세를 각각 필수로 받음. http 요청은 https로 301(#70). 다른 사람에게 서버를 열 때의 의무는 `docs/references/self-hosting.md` 9항
- 로그에 개인정보를 기록하지 않음
- 외부 API로 개인정보를 전송하지 않음

### 메모리 캐시

- `performance_cache.ts`: 계산 결과를 메모리에 캐싱
- 서버 프로세스 종료 시 모든 캐시 소멸
- 캐시 키에 개인 식별 가능 정보 포함 (birthDate, birthTime, gender)
- 최대 1000개, TTL 60분 (`performance_cache.ts`)

## 네트워크 보안

### 외부 통신

- 외부 API 호출: **없음** (예외: Workers 배포의 Google 로그인 토큰 교환 `oauth2.googleapis.com`, 범위 `openid email`, PKCE S256. id_token은 TLS로 Google에서 직접 받고 `aud`를 클라이언트 ID와 대조)
- 외부 데이터 수신: **없음**
- 모든 데이터 로컬 테이블 기반

### HTTP 서버 (server-http.ts)

- 바인딩: `0.0.0.0` (같은 네트워크의 다른 기기에서 접근 가능)
- CORS: `*` (모든 출처 허용) -> 프로덕션 배포 시 제한 검토
- SSE 세션 관리: sessionId 기반
- 인증: 미구현 (MCP 프로토콜 수준에서 처리 위임). `/api/data`도 인증 없음
- **경로 탐색 차단 (TD-009, #39 해결)**: `/api/data/<id>`와 POST 자동 파일명은 `src/utils/data_path.ts`의 `resolveDataPath`로 검증한다. `/`, `\`, NUL, `.`/`..`가 있거나 `data/` 밖을 가리키면 400.

## 의존성 보안

### 런타임 직접 의존성

| 패키지 | 위험도 | 비고 |
|--------|--------|------|
| `@modelcontextprotocol/sdk` | 저 | Anthropic 공식 |
| `@smithery/sdk` | 저 | 배포 통합 |
| `date-fns` / `date-fns-tz` | 저 | 널리 사용되는 날짜 라이브러리 |
| `zod` | 저 | 검증 라이브러리 |
| `@cloudflare/workers-oauth-provider` | 저 | Cloudflare 공식, Workers 배포에서만 사용, 버전 고정 1.4.0 |

### 권장 사항

- 정기적으로 `yarn npm audit` 실행
- 의존성 업데이트 시 `yarn test` + `yarn build` 확인
- 설치 스크립트는 Claude Desktop 설정을 수정하기 전에 `.bak-<시각>` 백업을 만들고, JSON이 깨져 있으면 쓰지 않는다

## 보안 개선 과제

1. **[중간]** HTTP 서버 CORS 정책 제한, 로컬 전용이면 `127.0.0.1` 바인딩 (프로덕션 배포 시)
2. **[낮음]** 캐시 키에서 개인 식별 정보 해싱 검토

완료: 메모리 캐시 TTL(60분)·최대 크기(1000) 설정
