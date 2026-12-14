# Tech Debt Tracker

> 기술 부채 추적 및 우선순위 관리

## 현재 기술 부채 목록

### [높음] TD-001: 핵심 비즈니스 로직 단위 테스트 부재

- **영향**: 해석·궁합·직업·세운/월운 분석 모듈에 단위 테스트 없음 (fortune 18%, compatibility 1%, ten_gods 26%, seyun/wolun_analysis·career_* 0%)
- **위험**: 리팩토링/기능 추가 시 회귀 버그 감지 불가
- **현재 (2026-12-14)**: 17 스위트 228 테스트, 라인 커버리지 35%. 시간 처리·대운·용신·일운 점수는 회귀 테스트 보유
- **해결**: 위 모듈 단위 테스트 추가, saju.ts(54%) 파이프라인 단계별 테스트 보강

### [높음] TD-002: fortune.ts 대형 모듈 (764줄)

- **영향**: 운세 해석 로직이 단일 파일에 집중
- **위험**: 유지보수 어려움, 변경 시 부작용 범위 넓음
- **해결**: 운세 유형별 (general, career, wealth, health, love) 서브모듈 분할

### [중간] TD-003: tool-handler.ts의 `unknown` 캐스팅

- **영향**: `args as Parameters<typeof handler>[0]` 패턴으로 타입 안전성 약화
- **위험**: 런타임 타입 불일치 시 디버깅 어려움
- **해결**: Zod 스키마 parse를 핸들러 진입 시점에 적용

### [중간] TD-004: saju.ts 대형 모듈 (573줄)

- **영향**: 10단계 파이프라인 + 보조 함수가 단일 파일에 집중
- **위험**: 파이프라인 단계 간 경계 모호, 테스트 어려움
- **해결**: 파이프라인 단계별 함수 분리 (파일은 유지하되 함수 수준 정리)

### [중간] TD-005: 통합 테스트 부재

- **영향**: MCP 도구 호출 -> 결과 검증 경로 미테스트
- **위험**: 도구 스키마와 핸들러 불일치 감지 불가
- **현재 (2026-12-14)**: overseas-birth, profile 테스트가 `handleToolCall` 경유로 일부 도구를 호출. convert_calendar 20%, check_compatibility 38%
- **해결**: 7개 도구 각각의 기본 호출 통합 테스트 추가

### [낮음] TD-006: 일부 모듈 방어 코드 부족

- **영향**: 경계 조건(범위 외 날짜, 잘못된 도시명 등) 처리 불완전
- **위험**: 예외적 입력 시 불명확한 에러
- **해결**: 각 모듈 입력 검증 강화

### [높음] TD-009: `/api/data` 경로 탐색 취약점 (2026-12-14 발견)

- **영향**: `src/server-http.ts`의 `/api/data/<id>`가 `decodeURIComponent(id)`를 검증 없이 `path.join(DATA_DIR, id)`에 사용
- **위험**: `..%2F`로 `data/` 밖 파일 읽기·쓰기·삭제. 서버가 `0.0.0.0`에 CORS `*`, 인증 없이 열려 있어 같은 네트워크·브라우저의 다른 사이트에서도 호출 가능
- **해결**: id를 파일명 패턴으로 검증 + `path.resolve` 결과가 `DATA_DIR` 내부인지 확인, 회귀 테스트 추가

### [중간] TD-010: 커버리지 임계값 미달

- **영향**: `jest.config.js` `coverageThreshold` 70%(4개 지표)인데 실측 28~35%라 `yarn test:coverage`가 항상 실패
- **해결**: TD-001 진행과 함께 임계값을 실측 수준에서 단계적으로 올리거나 테스트 보강

## 완료된 기술 부채

- 2026-12-14: Yarn PnP로 `node_modules`가 삭제되어 Claude Desktop·Docker 실행 불가 → `nodeLinker: node-modules` (#31). Claude Desktop 설치 스크립트 추가 (#36). 미사용 Docker 구성 제거 (#37)
- 2026-12-14: 절기 테이블을 astronomy-engine 기반 초 단위로 재생성, 절기 경계 판정 `term_boundary.ts`로 일원화 (#28)
- 2026-12-14: 의존성 최신화 (#27)

- 2026-11-09: `daeun_analysis` 대운 방향을 연간 음양 기준(양남음녀 순행)으로 수정 (#25)
- 2026-11-09: 음력 입력 시 대운 기산·만 나이가 음력 날짜를 양력으로 오인하던 문제 (#23). `SajuData.solarBirthDate` 추가
- 2026-11-09: 해외 출생 `birthLongitude`/`birthTimezone`, 자시 `ziHourMode` (#11). 옵션 미지정 시 기존 결과 불변
- 2026-11-09: 기본 출생 프로필 (#13). `manage_settings` set/get/clear_profile, 4개 개인 운세 도구 출생 정보 생략 허용, 프로세스 메모리 전용
- 2026-11-09: 용신 4방법 합의 요약 `consensus` (#9). disease 결핍형 기신을 결핍 오행 자체 → 이를 극하는 오행으로 수정, 방법 내부 유리/불리 중복 제거
- 2026-11-09: 대운 `startDate` 추가 (#10). 기산 절까지 경과일 ÷ 3 = 년 연속 환산(365.2425일/년). `startAge`는 기존 내림 규칙 유지
- 2026-11-09: 점수 산식 문서화 `docs/references/scoring.md`, 십이신 월건 절기 기준화 (#12), 일운 `grade` 추가 (#16)
- 2026-11-09: `TRIPLE_HARMONY`를 방합 → 삼합으로 정정 (#14), 절기 테스트 KST 명시로 TZ 독립화 (#15)
- 2026-11-09: TD-007 일운 점수 산식 재설계(B5) — 일진 오행 vs 용신·희신·기신 + 원국 지지 관계 + 십성 보정, `scoreBreakdown` 추가
- 2026-11-09: 월운 간지 오프셋(B1), 일진 원국 관계(B2), 일운 색/조언 용신 모순(B3), 월운 길일 템플릿(B4) — `docs/exec-plans/completed/2026-11-09-fortune-maintenance.md`

### TD-008: `SOLAR_TERMS_JIE`에 중기(소설) 포함, 절(소한) 누락 — 2026-11-09 완료

- **영향**: `getNextJieSolarTermByInstant` / `getPreviousJieSolarTermByInstant` → 대운 기산(`src/lib/dae_un.ts` calculateDaeUnStartAge)
- **증상**: 12월 중순~1월 초 순행 출생은 소한을 건너뛰고 입춘까지 계산(예: 2020-12-20 양남 10세 → 정상 5세). 11월 하순 역행 출생은 입동 대신 소설 기준(예: 2021-11-28 음남 2세 → 정상 6세)
- **해결**: `src/data/solar_terms.ts`에서 `'소설'` → `'소한'` 교체, 회귀 테스트 `tests/dae-un-jie.test.ts` 추가

## 관리 원칙

- 새 기술 부채 발견 시 이 파일에 즉시 기록
- 우선순위: [높음] > [중간] > [낮음]
- 해결 후 "완료된 기술 부채" 섹션으로 이동 (날짜 + 커밋 기록)

### [낮음] TD-DEPS-001: ESLint 10 신규 권장 규칙 비활성 (#27)

- **영향**: `no-useless-assignment`(21건), `preserve-caught-error`(2건)를 eslint.config.js에서 off
- **이유**: ESLint 10 업그레이드 시 신규 규칙이 기존 코드에서 23건 오류를 냄. ESLint 9 동작 유지를 위해 비활성
- **해결**: 해당 코드 정리 후 규칙 재활성
