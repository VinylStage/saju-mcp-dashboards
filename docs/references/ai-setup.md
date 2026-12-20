# AI 에이전트용: 원격 사주 MCP 세팅 절차

사용자가 "원격 사주 MCP 세팅해 줘", "내 Cloudflare에 올려 줘" 같은 요청을 하면 이 절차를 따른다. 사람용 설명과 각 단계의 근거는 [self-hosting.md](self-hosting.md)에 있다. 단계 번호는 그 문서와 같다.

## 원칙

- **비밀값을 보지 않는다.** Google 클라이언트 비밀번호, `PROFILE_ENC_KEY`, Cloudflare 토큰을 채팅에 받거나 출력하거나 파일에 쓰지 않는다. 사용자가 채팅에 붙여 넣으면 그 값을 쓰지 말고, 노출된 값이니 새로 만들라고 안내한다.
- **사람이 할 단계는 사람에게 넘긴다.** 로그인(Cloudflare, Google), Google 콘솔 설정, 시크릿 입력, 커넥터 연결은 사용자가 한다. 무엇을 어디서 누를지 한 단계씩 알려 주고, 끝났다는 답을 받은 뒤 다음으로 간다.
- **"됐다"는 확인한 뒤에만 말한다.** 시크릿은 이름 목록만 봐서는 값이 들어갔는지 모른다. 8단계 동작 확인으로 판단한다.
- 저장소의 `wrangler.json` 외에는 코드를 고치지 않는다. 처리방침 위치 문구를 바꿔야 할 때(3단계)만 예외로 하고, 사용자에게 먼저 묻는다.
- 원작자 서버 값(도메인, KV·D1 id)으로 배포하지 않는다. 4단계 전에 `deploy`를 실행하지 않는다.

## 절차

| 단계 | 에이전트가 하는 일 | 사용자에게 넘기는 일 | 통과 조건 |
|------|--------------------|----------------------|-----------|
| 0 | 준비물 표를 보여 주고 도메인 사용 여부, 운영자 이름·문의 이메일을 묻는다 | 답변 | 도메인 여부, 운영자 정보 확보 |
| 1 | `yarn install`, `yarn test` 실행 | 없음 | 테스트 통과 |
| 2 | `wrangler whoami` 실행 | 로그인 안 돼 있으면 `wrangler login`을 사용자가 직접 실행 | 계정 이름이 나옴 |
| 3 | `d1 create saju-mcp --location enam`, `kv namespace create saju-mcp-oauth` 실행, id 기록 | 없음 | id 두 개 확보 |
| 4 | `wrangler.json`의 `name`, `routes`/`workers_dev`, `MCP_RESOURCE_URL`, `PRIVACY_OPERATOR`(개인이면 성명), `PRIVACY_CONTACT`(사용자가 원하면 대시보드 변수로), KV·D1 id 수정. 변경 내용을 보여 준다 | 확인 | 원작자 값이 남아 있지 않음 |
| 5 | `d1 migrations apply saju-mcp --remote` 실행 | 없음 | `profiles`, `consents` 생성 |
| 6 | 콘솔에서 할 일을 순서대로 안내. 리디렉션 URI `https://<주소>/callback`을 정확히 알려 준다 | Google 콘솔 설정, 테스트 사용자 추가, "테스트" 상태 유지 | 사용자가 클라이언트 생성 완료를 알림 |
| 7 | 대시보드 경로를 안내한다. `PROFILE_ENC_KEY`는 `openssl rand -base64 32` 파이프로 넣어 값을 보지 않는다 | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`을 대시보드 한 곳에서 입력 | `wrangler secret list`에 세 이름이 있음(값 확인은 8단계) |
| 8 | `deploy` 후 `/mcp` 401, 보호 자원 메타데이터 200, `/privacy`에 운영자 이름이 나오는지 확인 | 커스텀 커넥터 추가 → 동의 두 항목 체크 → Google 로그인 | 사용자가 Claude로 돌아왔다고 알림 |
| 8-1 | 사용자에게 새 대화에서 "내 출생 정보 저장해 줘", "오늘 모닝 브리핑 해줘"를 해 보라고 한다. Worker 로그에서 `/callback` 302, `/token` 200, `/mcp` 200을 확인 | 두 요청 실행 | 두 도구 모두 응답 |

## 실패했을 때

[self-hosting.md 11항](self-hosting.md#11-문제-해결)의 표로 원인을 찾는다. Worker 로그를 읽을 수 있으면(`wrangler tail` 또는 대시보드 Observability) 다음 문구를 먼저 본다.

- `sign-in misconfigured, empty: …` → 나온 이름의 값을 7단계대로 다시 넣는다.
- `google token exchange failed: 401 invalid_client` → 비밀번호와 클라이언트 ID가 짝이 안 맞는다.
- `google token exchange failed: 400 redirect_uri_mismatch` → 6단계 리디렉션 URI.
- `oauth request rejected: …` → 로그인 도중 만료. 커넥터에서 다시 연결.

## 끝낼 때

사용자에게 다음을 알린다.

- 내 서버 주소와 처리방침 주소
- Google 앱은 "테스트" 상태로 두고, 다른 사람을 테스트 사용자로 넣으면 그 사람 정보의 처리자가 된다는 점([self-hosting.md 9항](self-hosting.md#9-다른-사람이-쓰게-할-때-주의))
- `PROFILE_ENC_KEY`를 바꾸면 저장한 프로필을 못 읽는다는 점
- 업데이트 방법(10항)
