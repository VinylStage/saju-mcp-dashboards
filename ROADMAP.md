# ROADMAP

## 진행 중
- Cloudflare Workers 원격 MCP PoC (#49): 무상태 `/mcp`, 로그인·저장소 없음. 배포됨(`saju.sacrumimpietatis.com`, 실측 콜드 36ms·웜 3~4ms). 첫 요청 CPU 6~14ms(#52, #51 감시). 진행: Google 로그인·D1 암호화 프로필·모닝브리핑(#53, Google 클라이언트 등록 뒤 배포) → 모닝브리핑 도구·스킬
- 완료: Phase 1 절기(천문) 기준 대운·세운·월운 정밀화 (#28), 의존성 최신화 (#27), node-modules linker (#31), 설치 스크립트 (#36), Docker 제거 (#34)
- macOS·Linux에서 설치 스크립트 실기기 검증 필요
- 처리방침 동의·동의 기록·직접 세팅 문서·AI 세팅 절차 (#65)
- 버전 관리 (#55): release-please, 기준 1.1.2, 버전별 `PATCH_NOTES.md`. 첫 릴리스 PR은 Worker 작업(1.2.0 예상)
- 완료: 기술 문서 전반 갱신 (#35, #38), `/api/data` 경로 탐색 차단 (TD-009, #39)

## 예정 (승인 후)
- 테스트 보강: fortune·compatibility·ten_gods·해석 모듈, 커버리지 임계값 정리 (TD-001, TD-010)

## 완료
- Phase 2 (spec B1~B7): #42, #44, #46 머지 2026-12-14. 캐시 로그 stderr (#48)
- Phase 1: 절기(천문) 기준 대운·세운·월운 정밀화 (#28, #30 머지 2026-12-14)
- 의존성 최신화 (#27, #29 머지 2026-12-14)

## 기술 부채
- docs/exec-plans/tech-debt-tracker.md 참조
