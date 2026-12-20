# AGENTS.md

> fortuneteller - 한국 전통 사주팔자 MCP 서버 에이전트 맵

## Quick Reference

- **언어**: 모든 응답 한국어 (기술 용어는 영문 병기 가능)
- **기술 스택**: TypeScript (ES2022, strict), Node.js 24+, Yarn 4 (저장소 내장, `nodeLinker: node-modules`), MCP SDK, Zod, date-fns
- **빌드**: `yarn build` | **린트**: `yarn lint` | **테스트**: `yarn test`  (yarn이 PATH에 없으면 `node .yarn/releases/yarn-4.17.0.cjs <명령>`)
- **Claude Desktop 로컬 설치**: `scripts/install.ps1` / `scripts/install.sh` (완료 후 앱 재시작)

## Core Rules (절대 불변)

1. 사주 파이프라인 10단계 순서 변경/건너뛰기 절대 금지
2. `eslint-disable`, `@ts-ignore` 사용 절대 금지
3. 코드 수정 후 반드시 `yarn lint` 실행, 에러 0건 확인
4. `solar_terms_*.ts`, `lunar_table_*.ts` 데이터 테이블 수동 편집 금지 (절기는 `scripts/generate_solar_terms_astro.ts`로 재생성)
5. 외부 API 의존성 추가 금지 (모든 데이터 로컬 테이블 기반)
6. 에러 메시지 한국어 + 올바른 형식 안내
7. 절기 경계(연주·월주·절입일) 판정은 `src/lib/term_boundary.ts`만 사용
8. Yarn 링커를 PnP로 바꾸지 말 것 (Claude Desktop·Railway가 `node dist/*.js`를 직접 실행)

## Remote Server (Cloudflare Workers)

- 사용자가 원격 사주 MCP 세팅·배포를 요청하면 [docs/references/ai-setup.md](docs/references/ai-setup.md) 절차를 따른다(Claude Code는 `.claude/skills/saju-remote-setup`). 권장은 각자 자기 Cloudflare 계정에 세팅.
- 비밀값은 받거나 출력하지 않는다. 로그인·Google 콘솔·시크릿 입력·커넥터 연결은 사용자가 한다.
- 처리방침(`src/worker/privacy_policy.ts`)을 바꾸면 `POLICY_VERSION`을 올린다. 동의받은 내용(수집 항목·목적·보유 기간·국외 이전·위탁처)이 바뀔 때만 `CONSENT_VERSION`도 올린다(이용자 재동의 필요). 저장 항목·저장 위치·위탁처가 바뀌는 변경은 처리방침도 같이 고친다.

## Versioning & Releases

- 버전은 `release-please`가 conventional commit으로 정한다: `fix` → patch, `feat` → minor, `!`(breaking) → major. 버전·`CHANGELOG.md`를 손으로 고치지 말 것.
- 버전 하나: `package.json`, MCP serverInfo(`src/core/server.ts`의 `x-release-please-version` 줄), `smithery.yaml`. `tests/version.test.ts`가 어긋나면 실패.
- 사용자가 할 일이 생기는 변경(도구 이름·인자, 환경 변수, 저장 형식, 원격 커넥터 주소·로그인)은 `!`로 표시하고 커밋 본문에 할 일을 적는다.
- 릴리스 PR 병합 전: 그 버전의 `PATCH_NOTES.md` 항목을 작은 `docs(patch-notes)` PR로 먼저 넣는다.
  - `## X.Y.Z` 아래 한국어 블록·영어 블록 각각 짧은 제목 + 2~6줄. 분류 순서: 새 기능 / New, 개선 / Improvements, 버그 수정 / Bug fixes, 보안 / Security, 알려진 이슈 / Known issues. PR 번호 링크.
  - 쓰는 사람 기준(한국어는 해요체): 무엇이 보이는지, 업데이트 뒤 무엇을 해야 하는지. 내부 이름·이모지 금지. 한국어·영어는 직역하지 말고 따로 쓴다.
- 릴리스 PR 병합 = 태그·GitHub Release 발행. 발행 뒤 Release 본문 맨 위에 패치노트 항목을 붙인다.

## Document Map

### Architecture & Design
| 문서 | 내용 |
|------|------|
| [ARCHITECTURE.md](ARCHITECTURE.md) | 시스템 아키텍처 개요 (진입점) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 도메인 맵, 레이어 구조, 파이프라인 상세 |
| [docs/DESIGN.md](docs/DESIGN.md) | 설계 원칙, 기술 결정 근거 |
| [docs/design-docs/index.md](docs/design-docs/index.md) | 설계 문서 인덱스 |
| [docs/design-docs/core-beliefs.md](docs/design-docs/core-beliefs.md) | 핵심 설계 신념 |
| [docs/design-docs/layer-rules.md](docs/design-docs/layer-rules.md) | 레이어 의존성 규칙 |

### Quality & Reliability
| 문서 | 내용 |
|------|------|
| [docs/QUALITY.md](docs/QUALITY.md) | 도메인/레이어별 A-F 품질 평가 |
| [docs/QUALITY_SCORE.md](docs/QUALITY_SCORE.md) | 정량적 품질 점수 및 추적 |
| [docs/RELIABILITY.md](docs/RELIABILITY.md) | 신뢰성 기준, 계산 불변량, 검증 절차 |
| [docs/SECURITY.md](docs/SECURITY.md) | 보안 고려사항, 입력 검증, 데이터 보호 |

### Product & Planning
| 문서 | 내용 |
|------|------|
| [docs/product-specs/index.md](docs/product-specs/index.md) | 제품 사양 인덱스 |
| [docs/PRODUCT_SENSE.md](docs/PRODUCT_SENSE.md) | 제품 감각, 사용자 가치, 도메인 지식 |
| [docs/PLANS.md](docs/PLANS.md) | 실행 계획 개요, 로드맵 |
| [docs/FRONTEND.md](docs/FRONTEND.md) | 인터페이스: MCP 프로토콜 + 웹 대시보드, HTTP 엔드포인트 |
| [docs/exec-plans/tech-debt-tracker.md](docs/exec-plans/tech-debt-tracker.md) | 기술 부채 추적 |
| [ROADMAP.md](ROADMAP.md) | 진행 중·예정 작업 |
| [IMPLEMENTATION_AUDIT.md](IMPLEMENTATION_AUDIT.md) | 변경 기록 (무엇을, 왜, 검증, 남은 위험) |
| [PATCH_NOTES.md](PATCH_NOTES.md) | 사용자용 버전별 패치노트 (한국어·영어) |

### Reference & Generated
| 문서 | 내용 |
|------|------|
| [docs/references/interpretation-guide.md](docs/references/interpretation-guide.md) | 명리 해석 가이드, 도구 호출 전 확인 |
| [docs/references/development-patterns.md](docs/references/development-patterns.md) | 코딩 패턴, API 사용법 |
| [docs/references/glossary.md](docs/references/glossary.md) | 사주 용어집 (한/한자/영) |
| [docs/references/scoring.md](docs/references/scoring.md) | 일운·일진 점수 산식, 등급 임계값 |
| [docs/references/mcp-test-setup.md](docs/references/mcp-test-setup.md) | Claude Desktop 연동 설정 (설치 스크립트, OS별 경로, 문제 해결) |
| [docs/references/self-hosting.md](docs/references/self-hosting.md) | 원격 MCP 직접 세팅 (권장), 다른 사람에게 열 때 의무, 문제 해결 |
| [docs/references/ai-setup.md](docs/references/ai-setup.md) | AI 에이전트용 원격 세팅 절차 |
| [docs/references/remote-connector.md](docs/references/remote-connector.md) | 원작자 서버(saju.sacrumimpietatis.com) 운영 메모 |
| [docs/generated/db-schema.md](docs/generated/db-schema.md) | 데이터 스키마 (정적 테이블 구조) |

## Tool Addition Checklist

1. `src/tools/new_tool.ts` - 핸들러 생성
2. `src/core/tool-definitions.ts` - 스키마 추가
3. `src/core/tool-handler.ts` - switch case 추가
4. `src/tools/index.ts` - export 추가
5. 스키마 properties와 핸들러 Args 인터페이스 1:1 대응 확인

## Pre-Tool-Call Checklist (사주 분석)

사주 도구 호출 전 사용자에게 반드시 확인:
이름, 양력/음력, 생년월일시(YYYY-MM-DD HH:mm), 성별, 출생지(시군구)
단, `manage_settings set_profile`로 저장한 프로필이 있으면 재확인 생략 (출생 정보 생략 시 프로필 사용)

> 상세: [docs/references/interpretation-guide.md](docs/references/interpretation-guide.md)

> Be concise. No filler. Straight to the point. Use fewer words.


## TDD 필수

모든 새 기능/로직 변경은 반드시 TDD로 개발한다.
1. Red: 실패하는 테스트 먼저 작성
2. Green: 테스트를 통과하는 최소 코드 작성
3. Refactor: 코드 정리
테스트 없는 코드 변경은 허용하지 않는다.

---

## Behavioral Guidelines

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

Tradeoff: These guidelines bias toward caution over speed. For trivial tasks, use judgment.

### 1. Think Before Coding

Don't assume. Don't hide confusion. Surface tradeoffs.

Before implementing:

- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them — don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

### 2. Simplicity First

Minimum code that solves the problem. Nothing speculative.

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

### 3. Surgical Changes

Touch only what you must. Clean up only your own mess.

When editing existing code:

- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it — don't delete it.

When your changes create orphans:

- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

### 4. Goal-Driven Execution

Define success criteria. Loop until verified.

Transform tasks into verifiable goals:

- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:

1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

These guidelines are working if: fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

## 세션 시작 시 Handoff 강제

세션을 시작할 때 프로젝트 루트에 `handoff.md` 파일이 있는지 먼저 확인한다.
- `handoff.md`가 존재하면 다른 어떤 작업보다 먼저 **반드시 전체를 읽고 인수인계 컨텍스트를 파악한 뒤 시작**한다.
- 파일이 없으면 정상 진행한다.

이 규칙은 이전 세션의 미완료 작업·결정 사항·주의사항을 놓치지 않기 위한 강제 사항이다.

**이 프로젝트의 handoff 위치**: 없음 (생성 시 `.claude-project/HANDOFF.md` 권장)
