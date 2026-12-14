# Frontend / Interface

## 공통 금지 사항

- **이모지를 UI 아이콘으로 사용 금지.** OS/브라우저마다 렌더링이 다르고, 텍스트와 간격이 맞지 않음. SVG 아이콘 또는 Remixicon 사용.
- **미구현 페이지로 링크 금지.** 페이지가 없으면 disabled 처리 + "준비 중" 태그 표시.
- **E2E 테스트는 로그인/비로그인 두 상태 모두 검증.**
- **디자인 리뷰 시 모든 상태의 스크린샷 확인 필수.**


> 인터페이스는 두 가지다: MCP 도구(AI 클라이언트용)와 웹 대시보드(브라우저용).

## 1. MCP 프로토콜 인터페이스

### 지원 트랜스포트

| 트랜스포트 | 진입점 | 용도 |
|-----------|--------|------|
| stdio | `src/index.ts` | 로컬 실행 (Claude Desktop 연동) |
| HTTP/SSE | `src/server-http.ts` | 원격 배포 (Railway), 로컬 대시보드 서버 |
| Smithery | `src/smithery.ts` | Smithery 플랫폼 배포 |

### 도구 스키마 (Tool Schema)

7개 MCP 도구는 `src/core/tool-definitions.ts`에서 JSON Schema로 정의된다(Zod 검증은 `src/schemas/`).
MCP 클라이언트는 `ListTools` 요청으로 도구 목록과 입력 스키마를 자동 탐색한다.
`SAJU_LAZY_LOAD_SCHEMAS=true`이면 스키마를 Tool Discovery 시점에 생성한다.

### 응답 형식

모든 도구 응답은 텍스트로 직렬화되어 반환된다:

```json
{
  "content": [{ "type": "text", "text": "{...결과...}" }]
}
```

에러 시:

```json
{
  "content": [{ "type": "text", "text": "{\"error\":true,\"message\":\"한국어 에러 메시지\"}" }],
  "isError": true
}
```

## 2. 웹 대시보드 (`frontend/`)

- Vite 8 SPA + chart.js. 진입: `frontend/index.html`, 로직: `frontend/src/main.ts`, 점수: `frontend/src/score.ts`
- 사주 계산은 `src/lib/`(saju, se_un, wol_un, yong_sin, dae_un 등)를 브라우저에서 직접 import해 수행한다. 서버 왕복 없음.
- 분석 결과 저장·조회만 `/api/data`를 쓴다(서버 `data/` 디렉터리의 JSON 파일).
- 빌드: `cd frontend && yarn install && yarn build` → `frontend/dist/`를 `server-http.ts`가 정적 서빙
- 실행: `yarn start:all` → http://localhost:3000

## HTTP 엔드포인트 (`server-http.ts`, 기본 포트 3000, 0.0.0.0 바인딩)

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/health` | 헬스 체크 |
| GET | `/sse` | MCP SSE 연결 시작 |
| POST | `/messages?sessionId=...` | MCP 메시지 수신 |
| GET | `/api/data` | 저장된 분석 목록 (`{ id, meta }[]`) |
| GET | `/api/data/<id>` | 저장된 분석 1건 |
| POST / PUT | `/api/data[/<id>]` | 분석 저장 (id 생략 시 `<meta.name>_<timestamp>.json`) |
| DELETE | `/api/data/<id>` | 분석 삭제 |
| GET | 그 외 경로 | `frontend/dist/` 정적 파일 (`/` → `index.html`) |

CORS는 `*`이며 인증이 없다. 보안 주의사항은 [SECURITY.md](SECURITY.md).

## 클라이언트 설정

Claude Desktop 등록은 설치 스크립트를 쓴다. 상세: [references/mcp-test-setup.md](references/mcp-test-setup.md)
