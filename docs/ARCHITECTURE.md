# Architecture

> fortuneteller - 한국 전통 사주팔자 MCP 서버 + 웹 대시보드
> 최종 갱신: 2026-12-14

## 도메인 맵

```
saju-mcp-dashboards/
├── src/
│   ├── index.ts              # 진입점 (stdio transport, Claude Desktop 로컬)
│   ├── server-http.ts        # HTTP 서버: MCP SSE + /api/data + 대시보드 정적 파일
│   ├── smithery.ts           # Smithery 통합
│   │
│   ├── core/                 # [L1] MCP 프레임워크 레이어
│   │   ├── server.ts         #   서버 인스턴스 생성 + 핸들러 등록
│   │   ├── tool-definitions.ts #  7개 도구 JSON Schema 정의
│   │   └── tool-handler.ts   #   도구 이름 → 핸들러 라우팅, 저장 프로필 주입(withProfile)
│   │
│   ├── schemas/              # [L1.5] Zod 스키마 (입력 검증)
│   │   └── index.ts
│   │
│   ├── tools/                # [L2] 도구 핸들러 레이어 (7개)
│   │   ├── analyze_saju.ts   #   사주 분석 통합 (basic/fortune/yongsin/school_compare/yongsin_method)
│   │   ├── check_compatibility.ts
│   │   ├── convert_calendar.ts
│   │   ├── get_daily_fortune.ts
│   │   ├── get_dae_un.ts     #   대운 + 정밀 계산 JSON 블록(daewoonPrecision)
│   │   ├── get_fortune_by_period.ts
│   │   ├── manage_settings.ts #  해석 설정 + 기본 출생 프로필(set/get/clear_profile)
│   │   └── index.ts          #   통합 export
│   │
│   ├── lib/                  # [L3] 비즈니스 로직 레이어
│   │   ├── saju.ts           #   ** 메인 조율자 ** (10단계 파이프라인)
│   │   ├── term_boundary.ts  #   연주(입춘)·월주(12절)·절입일 판정 단일 진입점
│   │   ├── birth_options.ts  #   해외 출생(경도·IANA 타임존)·자시 처리 옵션 변환
│   │   ├── profile.ts        #   기본 출생 프로필 (프로세스 메모리 전용)
│   │   ├── calendar.ts       #   음양력 변환
│   │   ├── ten_gods.ts       #   십성 계산
│   │   ├── sin_sal.ts        #   신살 탐지 (15종)
│   │   ├── day_master_strength.ts # 일간 강약
│   │   ├── gyeok_guk.ts      #   격국 결정
│   │   ├── yong_sin.ts       #   용신 선정
│   │   ├── il_ju.ts          #   일주(60갑자) 해설
│   │   ├── dae_un.ts         #   대운 계산 (calculateDaeUnPrecise: 입운일·대운수)
│   │   ├── fortune.ts        #   운세 해석, 일운 점수
│   │   ├── compatibility.ts  #   궁합 분석
│   │   ├── career_matcher.ts #   직업 매칭
│   │   ├── career_recommendation.ts # 직업 추천
│   │   ├── school_comparator.ts #  유파 비교
│   │   ├── school_interpreter.ts # 유파 해석 인터페이스
│   │   ├── interpretation_settings.ts # 설정 (싱글톤)
│   │   ├── daeun_analysis.ts #   대운 분석
│   │   ├── seyun_analysis.ts #   세운 분석
│   │   ├── wolun_analysis.ts #   월운 분석
│   │   ├── iljin_analysis.ts #   일진 분석
│   │   ├── se_un.ts          #   세운 계산
│   │   ├── wol_un.ts         #   월운 계산 (절입 구간 termStart/termEnd)
│   │   ├── si_un.ts          #   시운 계산
│   │   ├── taekil_recommendation.ts # 택일
│   │   ├── jakmeong_analysis.ts #  작명
│   │   ├── pungsu_advice.ts  #   풍수
│   │   ├── timing_advice.ts  #   시기 조언
│   │   ├── leap_month_analysis.ts # 윤달
│   │   ├── unified_data_query.ts # 통합 데이터 쿼리
│   │   ├── jijanggan_precise.ts # 지장간 정밀 계산
│   │   ├── comprehensive_validation.ts # 종합 검증
│   │   ├── validation.ts     #   입력 검증
│   │   ├── constants.ts      #   상수
│   │   ├── helpers.ts        #   공통 유틸
│   │   ├── error_handler.ts  #   에러 처리
│   │   ├── api_cache.ts      #   API 캐시
│   │   ├── performance_cache.ts # 성능 캐시 (LRU, 최대 1000개, TTL 60분)
│   │   ├── index.ts          #   barrel export
│   │   │
│   │   ├── yongsin/          # [L3.1] 용신 알고리즘 서브시스템
│   │   │   ├── base.ts       #   공통 인터페이스
│   │   │   ├── strength_algorithm.ts  # 강약용신
│   │   │   ├── seasonal_algorithm.ts  # 조후용신
│   │   │   ├── mediation_algorithm.ts # 통관용신
│   │   │   ├── disease_algorithm.ts   # 병약용신
│   │   │   ├── selector.ts   #   통합 선택기 + 4방법 합의(consensus)
│   │   │   └── index.ts
│   │   │
│   │   └── interpreters/     # [L3.2] 해석 유파 서브시스템
│   │       ├── ziping_interpreter.ts  # 자평명리
│   │       ├── modern_interpreter.ts  # 현대명리
│   │       └── index.ts      #   적천수, 궁통보감, 신살중심 포함
│   │
│   ├── data/                 # [L4] 정적 데이터 레이어
│   │   ├── heavenly_stems.ts #   천간 10개
│   │   ├── earthly_branches.ts # 지지 12개 + 지장간
│   │   ├── wuxing.ts         #   오행 관계
│   │   ├── solar_terms.ts    #   절기 조회 진입점 (1900-2200)
│   │   ├── solar_terms_*.ts  #   절기 테이블 4개 (생성물, 수동 편집 금지)
│   │   ├── lunar_table.ts    #   음력 조회 진입점 (1900-2200)
│   │   ├── lunar_table_*.ts  #   음력 테이블 (수동 편집 금지)
│   │   ├── longitude_table.ts # 162개 시군구 경도
│   │   ├── modern_careers.ts #   현대 직업 DB (20개)
│   │   ├── school_presets.ts #   유파 프리셋
│   │   ├── daeun_reference_table.ts # 대운 참조
│   │   ├── jijanggan_strength_table.ts # 지장간 세력
│   │   └── manselyeok_table.ts # 만세력
│   │
│   ├── types/                # [L5] 타입 정의 레이어
│   │   ├── index.ts          #   SajuData, Pillar, BirthOptions, 리터럴 타입
│   │   └── interpretation.ts #   해석 관련 타입
│   │
│   ├── utils/                # [L5] 유틸리티 레이어
│   │   └── date.ts           #   진태양시 보정
│   │
│   ├── installer/            # 설치 보조 (서버 런타임과 무관)
│   │   ├── claude_config.ts  #   Claude Desktop 설정 경로 탐색·병합
│   │   └── cli.ts            #   설정 등록 CLI (dist/installer/cli.js)
│   │
│   ├── benchmark/            # 성능 벤치마크
│   └── scripts/              # 검증 스크립트 (validate_accuracy 등)
│
├── scripts/                  # 저장소 도구
│   ├── install.ps1 / install.sh          # 의존성 설치 + 빌드 + Claude Desktop 등록
│   ├── generate_solar_terms_astro.ts     # 절기 테이블 생성 (astronomy-engine)
│   └── batch_export.ts 등
│
├── frontend/                 # 웹 대시보드 (Vite SPA, chart.js)
│   └── src/main.ts, score.ts # src/lib를 직접 import해 브라우저에서 계산
│
├── tests/                    # Jest 테스트 (17 스위트)
├── examples/                 # 사용 예시
├── dist/                     # 빌드 출력 (ES2022)
└── docs/                     # 문서 (이 디렉터리)
```

## 레이어 구조 및 의존성 방향

```
[진입점] index.ts / server-http.ts / smithery.ts
    ↓
[L1] core/        MCP 프레임워크 (서버, 스키마 정의, 라우팅)
    ↓
[L2] tools/       도구 핸들러 (입력 변환 + lib 호출 + 결과 직렬화)
    ↓
[L3] lib/         비즈니스 로직 (사주 계산, 운세, 궁합, 해석)
    ↓              ├── yongsin/      용신 알고리즘 4종
    ↓              └── interpreters/ 해석 유파 5종
[L4] data/        정적 데이터 (천간, 지지, 절기, 음력, 경도)
    ↓
[L5] types/ + utils/   타입 정의 + 유틸리티 (모든 레이어에서 참조 가능)
```

`installer/`는 레이어 밖의 독립 모듈이다. Node 내장 모듈만 사용하고 다른 레이어를 import하지 않는다.
`frontend/`는 L3 `lib/`를 직접 import하는 별도 빌드 단위다.

**의존성 규칙**: 상위 → 하위 방향만 허용. 같은 레이어 내 참조는 허용.

| From \ To | core | tools | lib | data | types/utils |
|-----------|------|-------|-----|------|-------------|
| core      | -    | O     | O   | O    | O           |
| tools     | x    | -     | O   | O    | O           |
| lib       | x    | x     | O   | O    | O           |
| data      | x    | x     | x   | O    | O           |
| types     | x    | x     | x   | x    | O           |

> `core → tools`는 `tool-handler.ts`의 라우팅, `core → lib`는 저장 프로필 주입(`profile.ts`)에 쓰인다.

## 핵심 파이프라인: 사주 계산 (10단계)

```
입력: birthDate, birthTime, calendar, isLeapMonth, gender, birthCity
      (+ 선택: birthLongitude, birthTimezone, ziHourMode)
                                    ↓
[1] calendar.ts          음력 → 양력 변환 (필요시)
                                    ↓
[2] utils/date.ts        출생 시각 instant 계산
                         - termInstant: 보정 없는 표준시 (연주·월주·대운 절기 비교용)
                         - pillarInstant: 경도(진태양시) 보정 적용 (일주·시주용)
                                    ↓
[3] saju.ts              4기둥 계산 (연·월은 term_boundary.ts, 일·시는 pillarInstant)
                                    ↓
[4] earthly_branches.ts  지장간 세력 계산 (당령/퇴기/진기)
                                    ↓
[5] saju.ts              오행 개수 집계 (wuxingCount)
                                    ↓
[6] ten_gods.ts          십성 분석
                                    ↓
[7] sin_sal.ts           신살 탐지 (15종)
                                    ↓
[8] day_master_strength.ts 일간 강약 평가
                                    ↓
[9] gyeok_guk.ts         격국 결정
                                    ↓
[10] yong_sin.ts         용신 선정 (4개 알고리즘 → selector)
                                    ↓
출력: SajuData (solarBirthDate 포함)
```

**불변 규칙**: 각 단계는 이전 단계 결과에 의존. 순서 변경/건너뛰기 금지.

## 주요 서브시스템

### 시간 처리 (`term_boundary.ts`, `dae_un.ts`)
절기 테이블은 태양 황경 도달 시각을 초 단위로 저장한다(astronomy-engine으로 생성). 연주·월주·월운 구간·일운 절입일은 모두 `term_boundary.ts`를 거친다. 상세는 루트 [ARCHITECTURE.md](../ARCHITECTURE.md)의 "시간 처리 계층".

### 용신 알고리즘 (`lib/yongsin/`)
4개 독립 알고리즘이 `selector.ts`에서 통합:
- **강약용신** (strength) - 일간 강약 기반
- **조후용신** (seasonal) - 계절 한난조습 보정
- **통관용신** (mediation) - 충돌 오행 중재
- **병약용신** (disease) - 사주 불균형 치료

`consensus`로 4방법 합의 요약을 함께 반환한다.

### 해석 유파 (`lib/interpreters/`)
5개 유파별 해석기:
- 자평명리 (정통), 현대명리 (실용), 적천수, 궁통보감, 신살중심

### 운세 시스템 (`lib/`)
시간 단위별 독립 모듈:
- 대운(10년) → 세운(연) → 월운 → 일진 → 시운
- 일운 점수 산식: [references/scoring.md](references/scoring.md)

### 출생 프로필 (`lib/profile.ts`)
`manage_settings set_profile`로 저장하면 개인 운세 도구 4개가 출생 정보 생략 시 프로필을 쓴다. 디스크에 저장하지 않으며 서버 프로세스 종료 시 사라진다.

## 외부 의존성

| 패키지 | 용도 |
|--------|------|
| `@modelcontextprotocol/sdk` | MCP 프로토콜 (stdio + SSE) |
| `@smithery/sdk` | Smithery 배포 |
| `date-fns` / `date-fns-tz` | 날짜 처리 + 타임존 |
| `zod` | 입력 스키마 검증 |
| `astronomy-engine` (dev) | 절기 테이블 생성 스크립트 전용, 런타임 미사용 |

외부 API 의존성: **없음** (모든 데이터 로컬 테이블 기반, 1900-2200)

## 빌드·패키지 관리

- Node.js 24 이상 (`package.json` engines, `.nvmrc`)
- Yarn 4: 저장소에 포함된 `.yarn/releases/yarn-4.17.0.cjs`(`.yarnrc.yml` yarnPath), `nodeLinker: node-modules`
  - PnP를 쓰지 않는 이유: Claude Desktop과 배포 환경이 `node dist/*.js`를 직접 실행하므로 `node_modules`가 필요하다.
- `yarn build` → `tsc` → `dist/` (ES2022, 소스맵·선언 파일 포함)
