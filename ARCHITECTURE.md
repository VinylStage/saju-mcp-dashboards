# Architecture Overview

> fortuneteller - 한국 전통 사주팔자 MCP(Model Context Protocol) 서버 + 웹 대시보드
> 최종 갱신: 2026-12-14

## System Context

```
[Claude Desktop / MCP Client]
        |
        | MCP Protocol (stdio / SSE)
        v
[fortuneteller MCP Server]
        |
        +-- src/index.ts         (stdio transport - 로컬)
        +-- src/server-http.ts   (SSE transport + /api/data + 대시보드 정적 파일, Railway 배포)
        +-- src/smithery.ts      (Smithery 통합)

[브라우저] -> frontend/ (Vite SPA) -> src/lib 직접 import, 저장은 /api/data
```

설치 보조(서버 런타임과 무관): `scripts/install.ps1`, `scripts/install.sh` → 의존성 설치·빌드 후 `src/installer/cli.ts`가 Claude Desktop 설정에 stdio 서버를 등록. 설정 경로 탐색과 병합 로직은 `src/installer/claude_config.ts`(Node 내장 모듈만 사용).

## Layer Architecture

```
[진입점] index.ts / server-http.ts / smithery.ts
    |
[L1] src/core/           MCP 프레임워크
    |   server.ts            서버 인스턴스 + 핸들러 등록
    |   tool-definitions.ts  7개 도구 Zod 스키마
    |   tool-handler.ts      도구 이름 -> 핸들러 라우팅 + 저장 프로필 주입
    |
[L1.5] src/schemas/      Zod 입력 검증 스키마
    |
[L2] src/tools/           도구 핸들러 (7개)
    |   입력 변환 + lib 호출 + 결과 JSON 직렬화
    |
[L3] src/lib/             비즈니스 로직 (~30개 모듈)
    |   saju.ts              10단계 파이프라인 조율자 (핵심)
    |   +-- yongsin/         용신 알고리즘 4종
    |   +-- interpreters/    해석 유파 5종
    |
[L4] src/data/            정적 데이터 테이블
    |   천간, 지지, 오행, 절기(1900-2200), 음력(1900-2200)
    |   경도(162개 시군구), 현대 직업 DB(20개)
    |
[L5] src/types/ + utils/  타입 정의 + 유틸리티
```

**의존성 규칙**: 상위 -> 하위 방향만 허용. 역방향/순환 참조 절대 금지. (core -> tools 라우팅, core -> lib/profile 주입 허용)

> 상세: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/design-docs/layer-rules.md](docs/design-docs/layer-rules.md)

## Core Pipeline: 사주 계산 10단계

```
입력 -> [1] 음력->양력 변환 -> [2] 진태양시 보정
     -> [3] 4기둥 계산 -> [4] 지장간 세력 -> [5] 오행 집계
     -> [6] 십성 분석 -> [7] 신살 탐지 -> [8] 일간 강약
     -> [9] 격국 결정 -> [10] 용신 선정 -> SajuData 출력
```

**불변 규칙**: 각 단계는 이전 단계 결과에 의존. 순서 변경/건너뛰기 절대 금지.

## 시간 처리 계층 (절기·대운·세운·월운)

```
solar_terms_*.ts (생성물, UTC instant + KST 표기, 초 단위)
  -> term_boundary.ts  연주(입춘)·월주(12절)·절입일 판정의 단일 진입점
       -> saju.ts      연주·월주·지장간 월 인덱스
       -> wol_un.ts    월운 절입 구간(termStart/termEnd)
       -> fortune.ts   일운 termTransition
  -> dae_un.ts         입운일·대운수·대운별 시작일 (calculateDaeUnPrecise)
```

- 절기 테이블: `scripts/generate_solar_terms_astro.ts`가 astronomy-engine(devDependency, 런타임 의존 없음)으로 생성. 데이터 파일 수동 편집 금지. 태양 황경 도달 시각을 초 단위로 반올림해 저장.
- 테이블의 `year`는 입춘 기준 라벨이다(소한은 전년 라벨). 양력 연도로 찾을 때는 `formatInTimeZone(..., 'yyyy')`로 직접 비교한다.
- `getBirthInstantsForSaju`: `termInstant`는 보정 없는 표준시 instant(연주·월주·대운용), `pillarInstant`는 경도 보정 적용(일주·시주용). 경도 보정은 시주·일주에만 쓴다.
- 대운수 환산: 3일=1년, 1일=4개월, 1시간=5일, 1분=2시간, 30일=1개월. `daewoonPrecision`(minute 기본 | hour | day)으로만 유파 차이를 흡수한다.

## 7 MCP Tools

| 도구 | 설명 | 주요 의존 모듈 |
|------|------|---------------|
| `analyze_saju` | 사주 분석 통합 (5가지 분석 유형) | saju.ts, fortune.ts, yongsin/* |
| `check_compatibility` | 궁합 분석 | compatibility.ts |
| `convert_calendar` | 양력/음력 변환 | calendar.ts |
| `get_daily_fortune` | 일일 운세 | fortune.ts |
| `get_dae_un` | 대운(10년) 조회 + 정밀 입운 계산 | dae_un.ts, term_boundary.ts |
| `get_fortune_by_period` | 시간대별 운세 | se_un.ts, wol_un.ts, si_un.ts |
| `manage_settings` | 해석 설정 + 기본 출생 프로필 | interpretation_settings.ts, profile.ts |

## External Dependencies

| 패키지 | 용도 |
|--------|------|
| `@modelcontextprotocol/sdk` | MCP 프로토콜 (stdio + SSE) |
| `@smithery/sdk` | Smithery 배포 통합 |
| `date-fns` / `date-fns-tz` | 날짜 처리 + 타임존 |
| `astronomy-engine` (dev) | 절기 테이블 생성 스크립트 전용, 런타임 미사용 |
| `zod` | 입력 스키마 검증 |
| `@cloudflare/workers-oauth-provider` | Workers 배포 전용 OAuth 서버(토큰 발급·검증, 동의 화면 보조) |

외부 API 의존성: **없음** (사주 계산 데이터는 모두 로컬 테이블, 1900-2200). 예외: Workers 배포의 로그인만 Google OIDC를 호출하며 계산에는 쓰지 않는다.

## Deployment

- **로컬(Claude Desktop)**: stdio transport. `scripts/install.ps1` / `scripts/install.sh`로 설치·빌드·설정 등록 ([docs/references/mcp-test-setup.md](docs/references/mcp-test-setup.md))
- **로컬 대시보드**: `yarn start:all` (백엔드·프론트엔드 빌드 후 HTTP 서버)
- **Railway**: HTTP/SSE transport (Nixpacks, `node dist/server-http.js`)
- **Smithery**: `smithery.ts` 통합
- **Cloudflare Workers(원격 MCP)**: `src/worker.ts`, `saju.sacrumimpietatis.com/mcp`. 무상태 Streamable HTTP(JSON 응답). Google 로그인(OAuth, `src/worker/google_auth.ts`) 뒤 사용자 ID별 도구(`src/worker/user_tools.ts`: 프로필 저장·조회·삭제, `get_morning_brief`). 프로필은 AES-256-GCM(`src/worker/crypto.ts`, 사용자 ID를 AAD로)으로 암호화해 D1 `profiles`에 둔다. OAuth 토큰은 KV(`OAUTH_KV`). 전역 상태를 바꾸는 `manage_settings`는 막는다. 설정·배포 절차: [docs/references/remote-connector.md](docs/references/remote-connector.md)
- **빌드**: TypeScript -> ES2022 (`dist/`), Yarn 4(저장소 내장) + `nodeLinker: node-modules`, Node.js 24+
- Docker 구성은 2026-12-14 제거
