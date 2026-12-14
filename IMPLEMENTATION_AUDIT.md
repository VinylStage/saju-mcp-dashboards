# IMPLEMENTATION_AUDIT

변경 기록: 무엇을, 왜 바꿨는지, 바꾸지 않은 것, 남은 위험.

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
