# Quality Assessment

> 2026-03-27 최초 평가, 2026-12-14 테스트 항목 재측정
> 테스트 등급은 `jest --coverage` 라인 커버리지 실측값 기준. 타입·에러·복잡도 등급은 2026-03-27 평가 유지(재평가 전).

## 평가 기준

| 등급 | 의미 | 테스트 등급 기준 (라인 커버리지) |
|------|------|------|
| A | 우수 - 프로덕션 수준, 개선 불필요 | 80% 이상 |
| B | 양호 - 사소한 개선 여지 | 60~79% |
| C | 보통 - 명확한 개선 포인트 존재 | 40~59% |
| D | 미흡 - 주요 개선 필요 | 10~39% |
| F | 부재 - 기능 누락 또는 미구현 | 10% 미만 |

## 레이어별 평가

### [L1] core/ - MCP 프레임워크

| 항목 | 등급 | 비고 |
|------|------|------|
| 테스트 커버리지 | B | tool-definitions 84%, tool-handler 75% (overseas-birth, profile 테스트). server.ts 0% |
| 타입 안전성 | B | `args: unknown` 캐스팅 패턴 사용. Zod 스키마는 별도 존재 |
| 에러 처리 | A | try-catch + isError 플래그 + 한국어 에러 메시지 |
| 복잡도 | A | 3개 파일, 명확한 역할 분리 |

### [L2] tools/ - 도구 핸들러

| 항목 | 등급 | 비고 |
|------|------|------|
| 테스트 커버리지 | C | get_daily_fortune 91%, get_dae_un 85%, manage_settings 65%, analyze_saju 52%, get_fortune_by_period 39%, check_compatibility 38%, convert_calendar 20% |
| 타입 안전성 | B | 개별 Args 인터페이스 정의, 기본값 destructuring |
| 에러 처리 | B | 입력 검증 존재하나 일부 핸들러에 불완전 |
| 복잡도 | B | analyze_saju가 다수 분석 유형을 분기하여 약간 복잡 |

### [L3] lib/ - 비즈니스 로직

| 항목 | 등급 | 비고 |
|------|------|------|
| 테스트 커버리지 | D~C | 시간 처리(term_boundary 100%, dae_un 97%)와 용신은 높고, 해석·부가 분석은 낮다 |
| 타입 안전성 | A | 리터럴 타입 + Record 타입 적극 활용 |
| 에러 처리 | B | SajuError 커스텀 클래스 + 한국어 에러. 일부 모듈 방어 코드 부족 |
| 복잡도 | C | saju.ts 573줄, fortune.ts 764줄 등 대형 파일 존재 |

#### lib/ 세부 모듈

| 모듈 | 라인 커버리지 | 테스트 | 타입 | 에러 | 복잡도 |
|------|------|--------|------|------|--------|
| saju.ts (메인 조율자) | 54% | C | A | B | C |
| term_boundary.ts | 100% | A | - | - | - |
| birth_options.ts / profile.ts | 100% / 91% | A | - | - | - |
| calendar.ts | 85% | A | A | B | A |
| ten_gods.ts | 26% | D | A | B | B |
| sin_sal.ts | 80% (79.8) | B | A | B | B |
| day_master_strength.ts | 86% | A | A | B | A |
| gyeok_guk.ts | 85% | A | A | B | C |
| yong_sin.ts | 73% | B | A | B | B |
| yongsin/* (4개 알고리즘 + selector) | 47~88% | B | A | B | B |
| dae_un.ts | 97% | A | B | B | B |
| se_un.ts / wol_un.ts | 85% / 79% | A / B | B | B | B |
| iljin_analysis.ts | 90% | A | B | B | B |
| daeun_analysis.ts | 37% | D | B | B | B |
| seyun_analysis.ts / wolun_analysis.ts | 0% | F | B | B | B |
| fortune.ts | 18% | D | B | B | D |
| compatibility.ts | 1% | F | B | B | B |
| interpreters/* (5개 유파) | 10~30% | D | B | B | B |
| career_matcher.ts / career_recommendation.ts | 0% | F | B | B | B |

`-`: 2026-03-27 이후 추가된 모듈로 미평가.

### [L4] data/ - 정적 데이터

| 항목 | 등급 | 비고 |
|------|------|------|
| 테스트 커버리지 | B | KASI 앵커(절기 허용 오차 2분), 절기·JDN 검증. 조회 함수 일부만 실행되어 라인 수치는 26~94% |
| 타입 안전성 | A | 리터럴 타입으로 강하게 타이핑 |
| 에러 처리 | B | 범위 외 조회 시 null 반환 |
| 복잡도 | A | 순수 데이터 + 조회 함수 |

### [L5] types/ + utils/

| 항목 | 등급 | 비고 |
|------|------|------|
| 테스트 커버리지 | B | utils/date.ts 76% |
| 타입 안전성 | A | 리터럴 유니온 타입, 엄격한 인터페이스 |
| 에러 처리 | B | date.ts에 방어 코드 존재 |
| 복잡도 | A | 단순한 타입 정의 + 유틸 함수 |

### installer/ (2026-12-14 추가)

| 항목 | 등급 | 비고 |
|------|------|------|
| 테스트 커버리지 | B | claude_config.ts 100%, cli.ts 0% (Windows 수동 실행으로 확인) |

## 종합 평가

| 영역 | 종합 등급 |
|------|-----------|
| **테스트** | **D** - 17 스위트 228 테스트. 전체 라인 35%, 브랜치 28%. 계산 핵심(시간 처리·대운·용신)은 보강됐으나 해석·궁합·직업·세운/월운 분석은 거의 미테스트. `jest.config.js`의 커버리지 임계값 70% 미달로 `yarn test:coverage`는 실패 (TD-010) |
| **타입 안전성** | **A** - TypeScript strict 모드 + 리터럴 타입 적극 활용 |
| **에러 처리** | **B** - 커스텀 에러 + 한국어 메시지. 일부 경계 조건 방어 부족 |
| **복잡도** | **C** - saju.ts, fortune.ts 등 대형 모듈 분할 필요 |
| **보안** | **D** - `/api/data` 경로 탐색 취약점 미해결 (TD-009, [SECURITY.md](SECURITY.md)) |

## 우선 개선 과제

1. **[높음]** `/api/data` 경로 탐색 차단 (TD-009)
2. **[높음]** fortune.ts(18%), compatibility.ts(1%), ten_gods.ts(26%) 단위 테스트
3. **[높음]** fortune.ts (764줄) 모듈 분할
4. **[중간]** tool-handler.ts의 `unknown` 캐스팅을 Zod parse로 교체
5. **[중간]** 커버리지 임계값을 실측 수준으로 조정하거나 테스트 보강 (TD-010)
6. **[낮음]** saju.ts (573줄) 파이프라인 단계별 분리 검토
