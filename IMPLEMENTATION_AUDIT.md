# IMPLEMENTATION_AUDIT

변경 기록: 무엇을, 왜 바꿨는지, 바꾸지 않은 것, 남은 위험.




## 2026-12-21 — 재동의 안내를 연결된 AI가 사용자에게 전하게 (#81)

- 무엇: 동의가 필요할 때 도구 결과 문구를 두 경우로 나눔(처음 동의 / 동의받은 내용이 바뀌어 재동의). 재연결 방법·`/privacy` 주소와 "[AI 지시] 사용자에게 전하고 재연결 요청, 추측해 답하지 말 것"을 넣음. `consent_store.hasAnyConsent` 추가.
- 왜: 원작자 요청(12-21 "연결된 ai가 재연결을 요청해야").
- 검증: 테스트 339건 통과, 린트 오류 0, 빌드 성공. 동의 기준 버전 그대로라 배포 뒤 재연결 불필요.
- 남은 위험: AI가 지시를 따르는지는 보장 못 함. 서버가 호출을 막으므로 동의 없이 데이터가 쓰이지는 않음.

## 2026-12-21 — 동의 기준 버전 분리: 문구 수정마다 재연결하지 않기 (#77)

- 무엇: `CONSENT_VERSION`(동의 기록·검사 기준, 2026-12-21b)을 `POLICY_VERSION`(공지용 판 번호, 2026-12-21d)과 분리. 9항: 동의받은 내용이 바뀔 때만 재동의, 나머지는 공지.
- 왜: 원작자 요청(12-21 "매번 재연결해야 해?"). 보호책임자 표기 같은 변경은 법 제15조 2항 동의 고지 사항(목적·항목·보유 기간·거부권)이 아니라 처리방침 공개(제30조 2항)로 충분.
- 검증: 테스트 338건 통과, 린트 오류 0, 빌드 성공. 기존 2026-12-21b 동의가 그대로 유효.
- 남은 위험: 동의 항목이 바뀌었는데 `CONSENT_VERSION`을 안 올리는 실수. AGENTS.md에 규칙 명시.

## 2026-12-21 — 처리방침 운영자·보호책임자를 개인 성명으로 (#73)

- 무엇: 처리방침 8항을 "개인정보 보호책임자: 운영자 이름"으로 표기, 처리방침 2026-12-21c. `wrangler.json`에서 `PRIVACY_OPERATOR`·`PRIVACY_CONTACT` 값을 빼고 `keep_vars: true`(대시보드 변수 유지). 원작자 서버 값은 Cloudflare 대시보드에만 있음.
- 왜: 이 저장소는 스튜디오 소속이 아닌 개인 프로젝트(원작자 확인, 12-21). 운영자·보호책임자를 스튜디오로 적은 것은 사실과 달랐고, 법 제30조 1항 6호는 책임자 성명 또는 부서명을 요구. 실명은 공개 저장소에 두지 않음.
- 검증: 테스트 통과, 린트 오류 0, 빌드·`wrangler deploy --dry-run` 확인.
- 남은 위험: 대시보드 변수가 비면 로그인 시작 안 함(설정 오류 안내).

## 2026-12-21 — 국외 이전 별도 동의·근거, 동의 없이 삭제 가능, https 강제 (#70)

- 무엇: 동의 화면 체크 3개(수집·이용 / 국외 이전 / 만 14세). 처리방침 2026-12-21b: 국외 이전 근거(법 제28조의8 제1항 제1호), 이용 목적, Google LLC 항목, 쿠키, 보호책임자 담당 부서 표기, 동의 없이도 삭제 가능. 동의 없는 사용자는 403 대신 연결·목록·`delete_my_profile`만 허용(core `callGuard`). http → https 301. 본문 없는 POST /authorize 500 → 400.
- 왜: 맥 세션 전체 점검(12-20) 지적 5건. 403이면 동의 안 한 사람이 스스로 삭제할 수 없었음.
- 검증: 테스트 336건 통과, 린트 오류 0, 빌드 성공.
- 남은 위험: 보호책임자 성명은 사용자 결정 대기(지금은 담당 부서 표기, 법 제30조 1항 6호가 허용). 법률 자문 아님.

## 2026-12-21 — 동의 기록 없는 토큰 차단, 처리방침 국외 이전 표기 보강 (#68)

- 무엇: `/mcp`가 현재 `POLICY_VERSION` 동의 기록이 없는 사용자를 403(한국어 안내: 커넥터 다시 연결)으로 막음. 처리방침 2026-12-21: 로그인 정보(KV, Google 식별자 포함)는 Cloudflare 전 세계 데이터센터에 저장·복제될 수 있음, 로그인 정보 최대 30일 뒤 자동 소멸, 현재 버전 동의 전 이용 불가 명시. `delete_my_profile` 설명에 삭제 뒤 재연결 필요 추가.
- 왜: #66 배포 뒤 점검에서, 동의 화면 도입 전에 발급된 토큰으로 동의 기록 없이 프로필 조회가 됨을 확인(consents 0건). 처리방침 변경 뒤 "다시 동의"도 토큰이 살아 있으면 강제되지 않았음. KV(로그인 정보)는 미국 한 곳이 아니라 전 세계에 복제되는데 처리방침은 미국만 적고 있었음.
- 검증: 테스트(동의 없음 403, 옛 버전만 동의 403, 처리방침 문구) 330건 통과, 린트 오류 0, 빌드 성공.
- 남은 위험: 기존 연결은 배포 직후 403 → 재연결 필요. 삭제 뒤 KV 로그인 정보는 최대 30일 남음(처리방침에 명시).

## 2026-12-20 — 처리방침 동의 필수·동의 기록, 직접 세팅 권고와 문서 (#65)

### 변경
- 동의 화면에 처리방침 동의·만 14세 확인 필수 체크. 서버가 둘 다 없으면 400(Google로 안 보냄).
- `/privacy`: 처리방침(`src/worker/privacy_policy.ts`, `POLICY_VERSION` 2026-12-20). 운영자·문의처는 변수 `PRIVACY_OPERATOR`, `PRIVACY_CONTACT`. 비면 로그인 시작 안 함.
- D1 `consents`(migrations/0002): 로그인 성공 때 사용자·버전·시각 기록. 콜백의 버전이 현재와 다르면 400. `delete_my_profile`이 동의 기록도 삭제.
- 문서: `docs/references/self-hosting.md`(권장 방식, 단계별, 다른 사람에게 열 때 의무, 문제 해결), `docs/references/ai-setup.md`(에이전트 절차), `.claude/skills/saju-remote-setup`, AGENTS.md 원격 서버 절, README 권고 변경, `remote-connector.md`는 원작자 서버 운영 메모로. PATCH_NOTES 1.2.0의 원작자 서버 안내 문구 수정.

### 왜
- 사용자(2026-12-20): 권장은 각자 세팅, 세팅 문서를 자세히, AI로 세팅이 원활하게. 원작자 주소를 쓰면 처리방침 동의가 필수이고 관리가 확실해야 하며 법적 문제가 없어야 함.
- 행정 조사 스레드 의견: 본인만 쓰면 처리방침 불필요, 다른 사람에게 열면 처리방침 공개(제30조)·동의(제15조)·국외 이전 고지(제28조의8)·14세 미만 제외. 삭제 뒤 Time Travel 잔존은 "최대 N일"로 표기.

### 검증
- 새 테스트(동의 저장소, 처리방침 내용, 동의 화면·거부·버전 전달·운영자 정보 누락·콜백 기록·버전 불일치, `/privacy`, 삭제 시 동의 삭제) 먼저 실패 확인 뒤 통과. 전체 jest·lint·build는 PR 본문에.

### 남은 위험
- 처리방침 보호책임자가 "Studio Sacrum Impietatis"(성명 없음). 다른 사람에게 열기 전에 성명 또는 부서 표기 확인 필요.
- 기존 로그인 토큰은 동의 기록 없이 유효(다음 연결 때 기록). 
- 법률 자문 아님.

## 2026-12-20 — Google 토큰 교환 실패 원인 기록 (#63)

### 변경
- `src/worker/google_auth.ts`: 토큰 교환 실패 시 HTTP 상태와 Google 응답의 `error`·`error_description`만 기록(코드·시크릿 제외).

### 왜
- 시크릿 재입력 뒤 실제 로그인이 Google까지 갔다가 "토큰 교환에 실패"(502). 원인(invalid_client, redirect_uri_mismatch 등)이 로그에 없었음.

### 검증
- 새 테스트 먼저 실패 확인 뒤 통과.

## 2026-12-20 — Google 클라이언트 설정이 비면 로그인 중단 (#61)

### 변경
- `src/worker/google_auth.ts`: 동의 승인 뒤 Google로 보내기 전에 `GOOGLE_CLIENT_ID`·`GOOGLE_CLIENT_SECRET`이 비었는지 확인, 비면 기록하고 500 한국어 안내.

### 왜
- 라이브(cecc6aad)의 `GOOGLE_CLIENT_ID`가 빈 값이라 Google이 "Missing required parameter: client_id"로 막았고, 우리 로그에는 원인이 안 남았음. 시크릿은 이름만 보고 "설정됨"이라 판단했던 것이 원인 확인을 늦춤.

### 검증
- 새 테스트 2개 먼저 실패 확인 뒤 통과.

### 남은 위험
- 값이 틀린 경우(빈 값 아님)는 Google 화면 오류로만 드러남.

## 2026-12-20 — 잘못되었거나 만료된 로그인 요청은 400 (#57)

### 변경
- `src/worker/google_auth.ts`: OAuth 라이브러리의 요청 해석·동의·upstream 단계 예외를 잡아 400과 한국어 안내, `console.error`로 기록.
- `.gitignore`: `.dev.vars` 추가. README: 원격 커넥터 안내·직접 배포 시 바꿀 값.

### 왜
- 배포(da021486) 확인 중 파라미터 없는 `/authorize`·`/callback`이 500(1101). 로그 `Missing state parameter`. 로그인 도중 만료된 사용자도 같은 화면.
- 공개 저장소라 로컬 시크릿 파일 실수 커밋을 막고, 남이 배포할 때 바꿀 값을 알려야 함.

### 검증
- 새 테스트 3개 먼저 실패 확인 뒤 통과. 전체 jest·lint·build는 PR 본문에.

### 남은 위험
- 라이브러리가 던지는 모든 오류를 400으로 본다(내부 오류도 400으로 보일 수 있음). 로그로 구분.

## 2026-12-20 — release-please 버전 관리·패치노트 (#55)

### 변경
- `release-please-config.json`, `.release-please-manifest.json`, `.github/workflows/release-please.yml`: main 푸시마다 릴리스 PR 갱신, 병합하면 태그·GitHub Release·`CHANGELOG.md`.
- 버전 하나로 통일: `package.json`·MCP serverInfo(`src/core/server.ts`, `x-release-please-version` 표시)·`smithery.yaml`을 1.1.2로.
- `bootstrap-sha` 35f9064: 첫 릴리스 PR이 Worker 작업(#50, #52, #54)부터 모음.
- `PATCH_NOTES.md`: 사용자용 버전별 노트(한국어·영어). `tests/version.test.ts`: 버전 불일치·노트 누락이면 실패.
- AGENTS.md/CLAUDE.md에 릴리스 절차.

### 왜
- 사용자 요청(2026-12-20): 공개 오픈소스라 버전 관리를 제대로. 세 곳의 버전(0.1.0, 1.1.0, 1.1.2)이 서로 달랐고 태그·릴리스가 없었음.
- 기준 1.1.2: 이미 내보낸 가장 높은 번호라 버전이 뒤로 가지 않음.

### 검증
- `tests/version.test.ts` 먼저 실패 확인 뒤 통과. 전체 jest·lint·build는 PR 본문에.

### 남은 위험
- 저장소 설정 "Allow GitHub Actions to create and approve pull requests"가 꺼져 있으면 릴리스 PR이 안 생김(이 세션에서 Actions 설정 조회 불가). 병합 뒤 실행 결과로 확인.
- Worker 배포 버전과 릴리스 태그 연결은 아직 없음(배포는 수동).

## 2026-12-19 — Workers 사용자별 암호화 프로필·Google 로그인·모닝브리핑 (#53)

### 변경
- `src/worker/crypto.ts`: AES-256-GCM(WebCrypto), 사용자 ID를 AAD로.
- `src/worker/profile_store.ts`: D1 `profiles` 저장·조회·삭제(원문 없음), `migrations/0001_profiles.sql`.
- `src/worker/user_tools.ts`: `save_my_profile`, `get_my_profile`, `delete_my_profile`, `get_morning_brief`(서울 기준 오늘, 사용자 맥락 함께 반환).
- `src/worker/google_auth.ts`: 동의 화면 → Google OIDC(PKCE S256, `openid email`) → `google-<sub>` 사용자로 권한 부여.
- `src/worker.ts`: `@cloudflare/workers-oauth-provider`(1.4.0 고정)로 `/mcp` 보호, 동적 클라이언트 등록. 보호 자원 주소는 변수 `MCP_RESOURCE_URL`.
- `src/core/server.ts`: `extraTools` 옵션. `src/lib/profile.ts`: `validateBirthProfile` 분리(동작 같음).
- `wrangler.json`: D1 `saju-mcp`, KV `saju-mcp-oauth`, 변수. 시크릿 `PROFILE_ENC_KEY` 설정함.
- jest: ESM 전용 OAuth 패키지 변환, `cloudflare:workers` 대역.
- 문서: ARCHITECTURE, SECURITY, `docs/references/remote-connector.md`.

### 왜
- 사용자 요청: 커넥터로 연결해 아침 브리핑에서 사람마다 맞춤 운세. 공용 Worker에서 전역 프로필은 #50에서 막았으므로 사용자별 저장이 필요. 로그인 방식은 사용자 선택(OAuth + Google, 2026-12-19).

### 검증
- `yarn jest` 305/305, `yarn lint` 오류 0(기존 경고 5), `yarn build` OK. `wrangler dev`: 기동, `/mcp` 무토큰 401, 인가 서버 메타데이터, `/register` 동작. dry-run 업로드 2,232KiB / gzip 414KiB.

### 바꾸지 않은 것 / 남은 위험
- 배포 안 함: Google 클라이언트 시크릿 등록 전 배포하면 계산 도구도 로그인 없이는 못 씀. 현재 라이브는 #52 버전(인증 없음).
- 계산 도구 6개는 출생 정보를 직접 받는다(저장 프로필 자동 사용은 `get_morning_brief`만).
- KV 무료 쓰기 1,000건/일. 키 분실 시 프로필 복구 불가.
- Google 앱 테스트 상태는 테스트 사용자 100명 한도, 공개 전 Google 검수 필요.

## 2026-12-18 — Workers 첫 요청 CPU 줄이기 (#51)

### 변경
- `src/worker.ts` `warmUp()`: 전역 스코프에서 서버 생성, 요청 경로 스키마(JSON-RPC·initialize·tools/list·tools/call·결과) 검증, `get_daily_fortune` 계산을 한 번 실행.

### 왜
- 배포 실측(version 86981c07) cpuTime 콜드 36ms, 웜 3~4ms. 무료 플랜 요청당 10ms를 콜드가 넘음. 전역 스코프는 시작 한도(1초)만 받고 요청 CPU에 들어가지 않음(Cloudflare limits 문서).

### 검증
- `yarn jest` 275/275, `yarn lint` 오류 0, `yarn build` OK. `wrangler dev` 시작·응답 정상.
- Node 번들 첫 요청 CPU: 16~22ms → 9~12ms(첫 운세 호출 9~11ms → 6~8ms). Workers 실측은 재배포 후.

### 바꾸지 않은 것 / 남은 위험
- 실제 요청 처리 전체를 미리 돌리는 방식은 Workers가 전역 스코프의 비동기 입출력·난수를 금지해서 불가(`wrangler dev`로 확인). 트랜스포트 내부 경로는 여전히 첫 요청에서 컴파일.

## 2026-12-18 — Cloudflare Workers 원격 MCP PoC (#49)

### 변경
- `src/worker.ts`: Workers fetch 핸들러. `POST /mcp`마다 기존 `createMCPServer()` + SDK `WebStandardStreamableHTTPServerTransport`(세션 없음, JSON 응답)를 새로 만든다. 그 외 메서드 405, 그 외 경로 404.
- `wrangler.json`(`nodejs_compat`, 커스텀 도메인 `saju.sacrumimpietatis.com`, workers.dev 주소 끔), `.gitignore`에 `.wrangler/`.
- `src/utils/runtime.ts` `isWorkersRuntime()`: Workers는 전역 스코프 타이머를 금지(`Disallowed operation called within global scope`)하므로 `performance_cache`·`api_cache`의 자동 정리 타이머를 Workers에서는 만들지 않음. Node(stdio·HTTP) 동작은 그대로.

### 이유
- 모닝브리핑 확장 검토(2026-12-18)의 1단계: 무료 플랜(요청당 CPU 10ms)으로 운영 가능한지 확인.

### 검증
- jest(worker 5건, 타이머 2건 포함), `wrangler dev`(workerd)에서 `tools/list`·`get_daily_fortune` 응답 확인. 업로드 크기 1,975KiB(gzip 357KiB).
- Node 24 기준 CPU: 첫 호출 9~11ms, 이후 1~3ms. Workers 실측은 배포 후.

### 바꾸지 않은 것 / 남은 위험
- 새 런타임 의존성 없음(wrangler는 `npx`로 실행). 인증 없음: 계산 도구만 공개.
- Worker에서는 `manage_settings`를 목록·호출 모두 막음(`createMCPServer({ disabledTools })`). 프로필·해석 설정이 모듈 전역이라 같은 isolate의 다른 사용자 요청에 섞이기 때문. 사용자별 저장은 D1 단계에서.
- 무료 플랜 CPU 10ms 초과 여부 미확인.

## 2026-12-14 — 캐시 자동 정리 로그를 stderr로 (#47)

### 변경
- `performance_cache.ts`·`api_cache.ts`의 1시간 주기 정리 로그 `console.log` → `console.error`.

### 이유
- stdio MCP에서 stdout은 JSON-RPC 채널. 정리 로그가 섞여 Claude Desktop 로그에 `"[Cache Clea..." is not valid JSON` 오류가 남았다(맥북 로그 2026-04-13~07-12 12건).

### 바꾸지 않은 것
- `logCacheStats`(스크립트 `performance_test.ts` 전용), installer·benchmark의 `console.log`는 stdio 서버 경로가 아니라 그대로 둠.

## 2026-12-14 — Phase 2 B6·B7: 해외 도시명 입력, 신살 기준 옵션 (#45)

### 변경
- B6 `OVERSEAS_CITIES`(30개 도시 경도·IANA 타임존). `birthCity`가 해외 도시면 `birthLongitude`·`birthTimezone` 기본값으로 쓰고, 명시한 값이 우선.
- B7 `sinSalBasis: 'year' | 'day' | 'both'`(기본 both). 도화·역마·화개를 기준 지지의 삼합 그룹 대상이 나머지 기둥에 있는지로 판정. 4개 사주 도구 스키마와 `BirthOptions`에 추가, 캐시 키에 포함.

### 동작 변화 (버그 수정)
- 역마·화개가 기존에는 "원국 어느 지지든 그룹에 있으면" 판정해, 戌·丑·辰·未가 하나만 있어도 화개가 붙었다(자기 자신을 대상으로 셈). 기본 both는 연지·일지 기준이며 기준 지지 자신은 대상에서 뺀다. 일부 사주의 역마·화개 결과가 바뀐다.

### 바꾸지 않은 것
- 천을귀인(일간 기준), 공망(일지 기준), 원진·귀문관(지지 쌍)은 기준 옵션 대상 아님.

## 2026-12-14 — Phase 2 B4·B5: 일운 운 층, 시간대별 점수 (#43)

### 변경
- B4 `getDailyFortune`: 그날 정오(KST)의 대운(입운일 기준 기간)·세운(`getYearPillarAt`)·월운(`getMonthPillarAt`) 천간·지지 오행을 용신 +2, 희신 +1, 기신 -2로 가산. `scoreBreakdown.layers`(간지 3개 + 합계) 추가, items에 근거 기록.
- B5 `getHourlyScores(saju, date)`: 12시진 점수·등급·근거. hour 조회 응답에 `hourlyScores`, `currentHour` 추가(기존 일진 필드 유지).

### 영향
- 같은 일진이라도 대운·세운·월운이 다르면 점수가 달라진다(60일 주기 동일성은 일진 몫에만 성립). 1998-06-09 10:30 남 서울 2026-11-01: 65 → 67.

### 남은 위험
- 층 가중치·시진 가중치는 설계값(통계 검증 없음). 대운 경계는 입운일 날짜 단위.

## 2026-12-14 — Phase 2 B1~B3: 일진 관계 확장, 세운 월 하이라이트, overallLuck 검증 (#41)

### 변경
- B1 `analyzeRelationWithSaju`: 원진(쌍), 삼합·방합·삼형(일진 + 원국 지지 2개로 국 완성) 추가. `relations[].pillars`(국을 이룬 원국 기둥) 추가, 기존 필드 유지. `harmony`에 삼합·방합, `conflict`에 삼형·원진 포함.
- 일운 가중치: 원진 -3, 삼합 +6, 방합 +4, 삼형 -4. healthLuck 감점에 삼형, loveLuck 가점에 삼합 포함.
- B2 세운 `monthlyHighlights`: 용신 오행 계절표 대신 그해 각 월(양력 15일 기준 월주)의 천간·지지 오행이 용신·희신이면 bestMonths, 월지가 원국 일지와 충이면 cautionMonths. 기존 cautionMonths는 한 달 밀려 있었음(일지 亥 → 6월, 실제 巳월은 5월).
- B3: overallLuck은 11월 정비(B5)로 이미 일진 함수. 회귀 테스트로 60일 주기 동일성과 사주별 차이를 고정.

### 영향
- 1998-06-09 10:30 남 서울 기준 2026-11-11 overall 76 → 73(월지 午-丑 원진), 등급 ◎ 유지.

### 바꾸지 않은 것
- `luckyColor`·`luckyDirection`은 용신 기반 고정값(사람별로 같음, 날짜 무관)이며 설계상 유지. advice 문구 템플릿도 유지.

## 2026-12-14 — `/api/data` 경로 탐색 차단 (#39, TD-009)

### 변경
- `src/utils/data_path.ts` `resolveDataPath(dataDir, id)`: `/`, `\`, NUL, `.`/`..` 포함 시 또는 `data/` 바로 아래가 아니면 null.
- `src/server-http.ts`: GET/PUT/DELETE의 id와 POST 자동 파일명(`meta.name` 기반)을 검증, 실패 시 400 + 한국어 안내. 잘못된 퍼센트 인코딩도 400.

### 검증
- `tests/data-path.test.ts` 10건. 전체 238건 통과, lint 에러 0.
- 실제 서버 기동 후 `..%2F` GET/DELETE → 400, `meta.name: "../../x"` POST → 400, 정상 POST/목록 → 200, 외부 파일 무사 확인.

### 바꾸지 않은 것
- `0.0.0.0` 바인딩, CORS `*`, 무인증(Railway 배포 경로와 연관, SECURITY.md 개선 과제로 유지).

## 2026-12-14 — 기술 문서 전반 갱신

### 변경
- 코드와 대조해 낡은 내용을 고침: Node 18 → 24, npm → yarn(저장소 내장), 직업 DB 500+ → 20개, 절기 분 단위 → 초 단위(astronomy-engine), 대시보드(frontend/)·`/api/data` 누락, 신규 모듈(term_boundary, birth_options, profile, il_ju, installer) 누락, 테스트 3개 → 17 스위트 228개.
- 레이어 규칙을 실제 import에 맞춤: core → tools(라우팅), core → lib/profile(프로필 주입) 허용으로 명시.
- 설계 결정 D-004(천문 절기·보정 분리), D-005(node-modules 링커), D-006(설치 스크립트), D-007(Docker 제거) 기록.
- QUALITY/QUALITY_SCORE: 테스트 항목을 `jest --coverage` 실측(라인 35.3%)으로 재평가. 점수 64.75 → 68.25. 타입·에러·복잡도는 기존 평가 유지.
- AGENTS.md Core Rules에 7(절기 경계는 term_boundary.ts만), 8(PnP 금지) 추가.
- 대상: AGENTS.md, ARCHITECTURE.md, README.md, ROADMAP.md, docs/ARCHITECTURE.md, DESIGN.md, FRONTEND.md, PLANS.md, QUALITY.md, QUALITY_SCORE.md, RELIABILITY.md, SECURITY.md, design-docs/(core-beliefs, layer-rules), exec-plans/tech-debt-tracker.md, generated/db-schema.md, product-specs/index.md, references/mcp-test-setup.md.

### 발견 (코드 미수정)
- TD-009 [높음]: `/api/data/<id>` 경로 탐색. `..%2F`로 `data/` 밖 파일 읽기·쓰기·삭제 가능. 서버는 `0.0.0.0`, CORS `*`, 인증 없음.
- TD-010: 커버리지 임계값 70% 대비 실측 28~35%로 `yarn test:coverage` 실패.

### 바꾸지 않은 것
- 도메인 문서(PRODUCT_SENSE, glossary, interpretation-guide, scoring): 코드 변경과 무관.
- 생성 데이터 파일 헤더 주석(`solar_terms_complete.ts`의 'Meeus' 표기): 데이터 파일 수동 편집 금지 규칙. 생성 스크립트 수정 시 함께 정리.
- `.omc/plans/`: 과거 작업 기록.

## 2026-12-14 — Docker 구성 제거

### 변경
- `Dockerfile`, `docker-compose.yml`, `.dockerignore` 삭제.

### 이유
- 사용하지 않음(소유자 결정). Dockerfile은 PnP 상태에서 `node dist/server-http.js`가 시작하지 못하는 상태로 방치되어 있었다.

### 바꾸지 않은 것
- `railway.json`(Nixpacks 빌드, Docker 아님), `smithery.yaml`.

## 2026-12-14 — Claude Desktop 설치 스크립트

### 변경
- `scripts/install.ps1`(Windows), `scripts/install.sh`(macOS/Linux): Node 24+ 확인 → `.yarnrc.yml`의 yarnPath로 `install`, `build` → `dist/installer/cli.js` 실행.
- `src/installer/claude_config.ts`: 설정 파일 후보 경로 탐색, `mcpServers.<name>` 병합(다른 서버·기존 env 유지, 깨진 JSON이면 중단), 백업 파일명, 기본 node 명령.
- `src/installer/cli.ts`: 백업 후 저장, 변경 없으면 쓰지 않음, 끝에 재시작 경고 출력. 옵션 `--config`, `--name`, `--node`, `--dry-run`.

### 이유
- 수동 설정과 의존성 변경 후 재빌드 누락으로 로컬 MCP가 깨지는 일을 줄이기 위해.
- Windows 앱은 설정 위치가 설치 형태마다 다르다(Claude-Data, MSIX Packages, APPDATA). 실제 이 PC는 `%LOCALAPPDATA%\Claude-Data\claude_<id>\`를 쓴다.
- node 명령: macOS GUI 앱은 셸 PATH를 상속하지 않아 절대 경로, Windows/Linux는 nvm 버전 전환에 견디도록 `node`.

### 바꾸지 않은 것
- 새 의존성 없음(Node 내장 모듈만). 앱 재시작 자동화는 하지 않음(실행 중 세션 종료 위험).

### 검증
- 단위 테스트 `tests/claude-config-installer.test.ts`(경로 탐색 3플랫폼, 병합, 백업명, node 명령).
- Windows: `install.ps1`(Windows PowerShell 5.1) 실제 설정에 실행 → 동일 설정이라 미변경 확인. 임시 설정 파일로 병합·백업 확인. `install.sh`는 Git Bash에서 임시 설정으로 확인.

### 남은 위험
- macOS·Linux 실기기 미검증(경로 로직은 단위 테스트만). Linux용 공식 Claude Desktop이 없어 경로는 관례(`~/.config/Claude`)를 따름.

## 2026-12-14 — Yarn 링커를 node-modules로 고정

### 변경
- `.yarnrc.yml`: `nodeLinker: node-modules` 추가.

### 이유
- 기본 링커가 PnP여서 #27 이후 `yarn install`이 `node_modules`를 지웠다. Claude Desktop(`node dist/index.js`)과 Dockerfile(`node dist/server-http.js`)은 PnP 로더 없이 node를 직접 실행하므로 `ERR_MODULE_NOT_FOUND: @modelcontextprotocol/sdk`로 서버가 시작하지 못했다.
- ts-jest도 PnP에서 peer 오류가 나서 #27 검증 때 `YARN_NODE_LINKER=node-modules`를 별도로 써야 했다.

### 바꾸지 않은 것
- yarn.lock, 의존성 버전.

### 검증
- `yarn install`, `yarn build`, `yarn test`(16 스위트 215 테스트 통과), `node dist/index.js` stdio initialize/tools/list 정상.

## 2026-12-14 — 의존성 최신화 (#27)

### 변경
- dependencies: @modelcontextprotocol/sdk 1.32.2, @smithery/sdk 4.3.0, date-fns 4.4.0, zod 4.6.7
- devDependencies: jest 30, @jest/globals 30, @types/jest 30, eslint 10, @eslint/js (명시 추가), @typescript-eslint/* 8.75, prettier 3.10, ts-jest 29.4.15, tsx 4.23, typedoc 0.28.20, @types/node ^24, typescript 6.0.x
- frontend: vite 8, chart.js 최신, typescript 6.0.x

### 코드 수정 (업그레이드 호환 목적만)
- src/schemas/index.ts: zod 4에서 `errorMap` 제거 → `message` 옵션
- tsconfig.json, frontend/tsconfig.json: TypeScript 6은 @types 자동 포함이 없어 `types` 명시
- eslint.config.js: ESLint 10 신규 권장 규칙 2개 비활성 (TD-DEPS-001)
- frontend/vite.config.ts: vite 8(rolldown)은 `manualChunks`에 함수만 허용

### 최신이 아닌 항목과 이유
- typescript 7.0.2 미적용: ts-jest(<7), typedoc(<=6.0.x), @typescript-eslint(<6.1) peer 범위 밖
- @types/node 26 미적용: engines가 Node >=24이므로 ^24 유지

### 검증
- `yarn build`, `yarn lint`(오류 0), `yarn jest`(15 스위트 196 테스트 통과), frontend build, stdio MCP 호출(initialize/tools/list/get_dae_un) 정상

### 남은 위험
- zod 4 + MCP SDK 조합은 stdio 스모크 테스트로만 확인
- 저장소 기본 설정은 Yarn PnP인데 ts-jest가 PnP에서 jest-util peer 오류를 냄. 검증은 `YARN_NODE_LINKER=node-modules`로 수행

## 2026-12-14 — 절기(천문) 기준 대운·세운·월운 정밀화 (#28, spec v1 Phase 1)

### 변경
- 절기 테이블 4개(1900–2200, 7,224행)를 astronomy-engine으로 재생성(초 단위, `scripts/generate_solar_terms_astro.ts`). 기존 테이블은 Meeus 단순식이라 평균 9분, 최대 약 28분 오차(1998 소서 약 7분 이름)였다.
- `getBirthInstantsForSaju`: 기본 경로에서도 `termInstant`를 보정 없는 표준시 instant로 변경(spec 2.2). 연주·월주·대운 기준 절기 비교에서 진태양시 보정 제거.
- `term_boundary.ts` 신설: `getYearPillarAt`(입춘 instant), `getMonthPillarAt`(12절 instant), `getMonthIndexAt`, `getTermTransitionOn`. `saju.ts`의 연주·월주·지장간 월 인덱스가 이를 사용. 기존 구현은 근사 날짜표(`getCurrentSolarTerm`, ±1일)와 서버 로컬 타임존(`getFullYear`)을 썼다.
- `dae_un.ts`: `calculateDaeUnPrecise` 추가(입운일, 대운수, 대운별 시작일, 만/세는 나이, 한자 간지, 표준시 경고). `startDate`는 입운일 + 10년×n으로 변경(기존: 경과일÷3×365.2425일 연속 환산, 경계에서 1일 차이).
- `get_dae_un`: 기존 출력 유지, 끝에 JSON 블록(`## 대운 정밀 계산`) 추가, 인자 `daewoonPrecision`(minute|hour|day) 추가.
- `daeun_analysis.ts`: 대운 시작 나이 계산의 출생 시각을 보정 없는 instant로 변경(T5).
- `wol_un.ts`: `termStart/termEnd`가 소한·1월·12월에서 다음 해 값(예: 2028-01-06)을 반환하던 버그 수정(테이블 year 라벨이 입춘 기준이라 발생).
- `get_daily_fortune`: 절입일에 `termTransition {name, instantKst}` 추가(없는 날은 필드 없음).

### 테스트
- `tests/astro-timing.test.ts`: T1~T5, 월운 경계, 일운 termTransition.
- 기대값 변경: 입운일 2007-11-10 → 2007-11-09(dae-un-start-date, profile), 절기 시각(dae-un-jie, solar-terms-verification), KASI 앵커 허용 오차 60분 → 2분.
- KASI 앵커 2025 우수·경칩·곡우는 UTC+8 값이 +09:00으로 표기된 입력 오류였다(1시간 차). lunar-javascript(UTC+8)+1시간과 일치하도록 수정.

### 검증
- lunar-javascript 1.7.9 교차 비교(690건 표본): 최대 62초(2098년), 대부분 수 초 이내.
- spec 절입 시각과의 차이는 5~15초. spec 값은 lunar-javascript 기반이고 천문 계산 값이 근거다. 테스트는 ±30초 허용.

### 바꾸지 않은 항목
- `se_un.ts`, `seyun_analysis.ts`, `wolun_analysis.ts`의 연·월 간지는 양력 연·월 번호 기반(경계 시각 미사용). Phase 2 범위로 남김.
- `jijanggan_precise.ts`, `unified_data_query.ts`의 절기 조회. 호출부가 넘기는 시각 기준을 그대로 둠.
- `calendar.ts`의 `getCurrentSolarTermPrecise`(date.getFullYear 사용)는 그대로.
- 구 생성 스크립트(`generate_solar_terms*.ts`)는 이력으로 보존. 재생성은 새 스크립트 사용.
- Phase 2(B1~B7)는 미착수.

### 잔여 리스크
- 1900-01-01~19는 테이블에 소한·대설이 없어 근사일(소한 1/6)로 판정.
- 2100년 이후 ΔT 외삽 불확실성(수십 초).
- 1948~1961, 1987~1988년 출생은 IANA Asia/Seoul 규칙에 의존하며 `warnings`로만 안내.
- 월주 판정이 보정 없는 표준시로 바뀌어 절입 ±32분 이내 출생자의 월주가 이전 결과와 달라질 수 있음(spec 2.2에 부합).
