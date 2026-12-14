# Product Specs

제품 사양 문서 인덱스.

## 현재 제품 사양

### MCP 도구 (7개)

| 도구 | 설명 |
|------|------|
| `analyze_saju` | 사주 분석 통합 (basic/fortune/yongsin/school_compare/yongsin_method) |
| `check_compatibility` | 두 사람의 궁합 분석 |
| `convert_calendar` | 양력/음력 변환 (1900-2200) |
| `get_daily_fortune` | 특정 날짜 일일 운세 |
| `get_dae_un` | 10년 단위 대운 조회 + 정밀 입운일·대운수 (`daewoonPrecision`) |
| `get_fortune_by_period` | 시간대별 운세 (year/month/hour/multi-year) |
| `manage_settings` | 해석 설정 관리 (get/set) + 기본 출생 프로필 (set/get/clear_profile, 메모리 전용) |

### 지원 범위
- 달력: 1900-2200 (300년)
- 도시: 162개 시군구 (해외 출생은 `birthLongitude` + `birthTimezone`)
- 자시 처리: `ziHourMode` (same-day | next-day)
- 직업 DB: 20개 (+ 분야별 목록)
- 해석 유파: 5개
- 용신 알고리즘: 4종 (+ 4방법 합의 `consensus`)

### 웹 대시보드
- Vite SPA, 연운·월운·대운 차트, 분석 저장(`/api/data`). 상세: [../FRONTEND.md](../FRONTEND.md)

### 관련 문서
- 일운 점수 산식: [../references/scoring.md](../references/scoring.md)
- 해석 가이드: [../references/interpretation-guide.md](../references/interpretation-guide.md)
