# Design Principles

> fortuneteller 설계 원칙 및 기술 결정 근거

## 설계 원칙

### 1. MCP 프로토콜 기반 AI 도구 서버

사주 분석 기능을 독립 애플리케이션이 아닌 MCP(Model Context Protocol) 도구 서버로 구현한다. AI 어시스턴트(Claude 등)가 사주 분석을 자연어 대화 속에서 호출할 수 있도록 한다.

**결정 근거**: 사주 분석은 복잡한 입력(생년월일시, 양음력, 출생지 등)과 풍부한 해석이 필요하며, AI 어시스턴트의 자연어 능력과 결합하면 최적의 사용자 경험을 제공한다.

### 2. 계산 엔진과 해석 분리

사주 계산(saju.ts 파이프라인)과 해석(interpreters/, fortune.ts)을 분리한다. 계산은 수학적으로 결정론적이며, 해석은 유파별로 다를 수 있다.

**결정 근거**: 동일한 사주 데이터에 대해 5개 유파의 해석을 비교할 수 있으며, 계산 정확도와 해석 품질을 독립적으로 개선할 수 있다.

### 3. 정적 데이터 내장

300년분의 절기/음력 데이터를 TypeScript 파일로 내장한다. 외부 API에 의존하지 않는다. 절기 테이블은 `scripts/generate_solar_terms_astro.ts`(astronomy-engine, devDependency)로 초 단위 재생성하며 수동 편집하지 않는다.

**결정 근거**:
- 사주 계산은 오프라인에서도 동일한 결과를 보장해야 한다
- 외부 API 장애/지연이 사주 분석 정확도에 영향을 주면 안 된다
- 데이터가 시간이 지나도 변하지 않는 천문 관측 데이터이다

### 4. 진태양시 보정

출생지 경도(162개 시군구, 또는 `birthLongitude`)와 썸머타임을 반영하여 진태양시를 계산한다. 동경 135도 기준 표준시와의 차이를 보정한다. 보정은 **일주·시주에만** 적용하고, 연주·월주·대운 기산의 절기 비교는 보정 없는 표준시 instant로 한다(D-004).

**결정 근거**: 사주에서 시주(時柱) 결정은 진태양시 기준이 정통이다. 반면 절기는 천문 시각(절대 시점)이므로 지역 보정을 하면 절입 경계 판정이 어긋난다.

## 기술 스택 결정

| 기술 | 선택 이유 |
|------|-----------|
| Node.js 24+ / Yarn 4 | Yarn은 저장소에 포함(`.yarn/releases`), `nodeLinker: node-modules` (D-005) |
| TypeScript (strict) | 리터럴 유니온 타입으로 도메인 불변량(천간 10개, 지지 12개 등)을 컴파일 타임에 보장 |
| ES2022 모듈 | MCP SDK 호환, 최신 ECMAScript 기능 활용 |
| Zod | 런타임 입력 검증을 타입 안전하게 처리 |
| date-fns / date-fns-tz | 타임존 처리가 내장된 경량 날짜 라이브러리 |
| Jest 30 + ts-jest | 단위·회귀·검증 테스트 |
| astronomy-engine (dev) | 절기 테이블 생성 전용 (D-004) |

## 주요 설계 결정 기록

### D-001: 용신 알고리즘 4종 통합 선택기

4개 독립 알고리즘(강약/조후/통관/병약)이 각자 용신을 제안하고, `selector.ts`가 사주 상태에 따라 최적 용신을 선택한다.

**대안**: 단일 알고리즘만 사용 -> 특정 사주 유형에서 부정확

### D-002: 레이어 건너뛰기 허용

L2(tools) -> L4(data) 직접 참조를 허용한다. 모든 참조가 L3(lib)을 경유할 필요는 없다.

**대안**: 엄격한 인접 레이어만 참조 -> 불필요한 패스스루 코드 증가

### D-003: 캐싱 전략

`performance_cache.ts`에서 사주 계산 결과를 메모리 캐싱한다. 동일 입력에 대한 반복 계산을 방지한다.

**대안**: 캐싱 없음 -> 궁합 분석 등에서 동일 사주 2회 계산 비효율

현재 설정: 최대 1000개, TTL 60분.

### D-004: 천문 계산 절기 테이블 + 보정 분리 (2026-12-14, #28)

절기 테이블(1900-2200)을 astronomy-engine으로 생성해 초 단위로 저장한다. 연주·월주·월운 구간·일운 절입일은 `term_boundary.ts` 한 곳에서 판정한다. 대운수는 입운일까지의 경과 시간을 3일=1년 규칙으로 환산하며 `daewoonPrecision`(minute|hour|day)으로 유파 차이를 흡수한다.

**대안**: 기존 Meeus 단순식 테이블 -> 평균 9분, 최대 약 28분 오차로 절입일 근처 출생의 월주·대운수가 달라짐

### D-005: Yarn node-modules 링커 (2026-12-14, #31)

Yarn PnP 대신 `node_modules`를 쓴다.

**근거**: Claude Desktop(`node dist/index.js`)과 Railway(`node dist/server-http.js`)는 PnP 로더 없이 node를 직접 실행한다. PnP 상태에서 `ERR_MODULE_NOT_FOUND`로 서버가 시작하지 못했다. ts-jest도 PnP에서 peer 오류를 냈다.

### D-006: Claude Desktop 설치 스크립트 (2026-12-14, #36)

`scripts/install.ps1`·`install.sh`가 설치·빌드 후 `claude_desktop_config.json`에 `mcpServers.saju`를 백업과 함께 병합한다. 앱 재시작은 자동화하지 않고 경고만 출력한다.

**근거**: 실행 중인 Claude Desktop 세션을 강제로 끊지 않기 위해. node 명령은 macOS만 절대 경로(GUI 앱은 셸 PATH 미상속)다.

### D-007: Docker 구성 제거 (2026-12-14, #37)

사용하지 않아 `Dockerfile`, `docker-compose.yml`, `.dockerignore`를 삭제했다. Railway는 Nixpacks로 빌드한다.

> 핵심 설계 신념: [docs/design-docs/core-beliefs.md](design-docs/core-beliefs.md)
