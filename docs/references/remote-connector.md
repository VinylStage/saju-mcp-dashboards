# 원작자 서버(saju.sacrumimpietatis.com) 운영 메모

원작자가 운영하는 `https://saju.sacrumimpietatis.com/mcp`의 구성과 운영 메모. **직접 세팅하는 방법은 [self-hosting.md](self-hosting.md)**(권장)를 본다. 코드: `src/worker.ts`, `src/worker/`.

## 구성

| 요소 | 이름 | 비고 |
|------|------|------|
| Worker | `saju-mcp` | 커스텀 도메인 `saju.sacrumimpietatis.com`, workers.dev 끔 |
| D1 | `saju-mcp` (`DB`) | 표 `profiles(user_id, ciphertext, updated_at)`, `migrations/` |
| KV | `saju-mcp-oauth` (`OAUTH_KV`) | OAuth 클라이언트·권한·토큰 |
| 변수 | `MCP_RESOURCE_URL` | 보호 자원 주소 |
| 변수 | `PRIVACY_OPERATOR`, `PRIVACY_CONTACT` | 처리방침(`/privacy`) 운영자(개인 프로젝트: 원작자 성명)·문의처. 저장소에 두지 않고 Cloudflare 대시보드 변수에만 둔다(`keep_vars`). 비면 로그인 시작 안 함 |
| D1 표 | `consents(user_id, policy_version, consented_at)` | 처리방침 동의 기록, `delete_my_profile` 때 함께 삭제. 현재 `CONSENT_VERSION` 기록이 없으면 `delete_my_profile` 외 도구 호출 거부 |
| 시크릿 | `PROFILE_ENC_KEY` | 32바이트 base64. 설정됨(2026-12-18) |
| 시크릿 | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth 웹 클라이언트 |

엔드포인트: `/mcp`(보호), `/authorize`(동의 화면, 처리방침 동의·만 14세 확인 필수), `/privacy`(처리방침), `/callback`(Google 복귀), `/token`, `/register`(동적 클라이언트 등록), `/.well-known/oauth-authorization-server`, `/.well-known/oauth-protected-resource/mcp`.

## 1. Google OAuth 클라이언트

1. Google Cloud 콘솔에서 프로젝트 생성.
2. Google 인증 플랫폼 → 브랜딩: 앱 이름, 지원 이메일, 앱 도메인 `sacrumimpietatis.com`. 대상 외부, 게시 상태 테스트(테스트 사용자 100명까지).
3. 클라이언트 만들기: 유형 웹 애플리케이션, 승인된 리디렉션 URI `https://saju.sacrumimpietatis.com/callback`.
4. 시크릿 등록(값은 채팅·저장소에 쓰지 않는다):

```
npx -y wrangler@4.176.0 secret put GOOGLE_CLIENT_ID
npx -y wrangler@4.176.0 secret put GOOGLE_CLIENT_SECRET
```

## 2. 배포

```
yarn install
npx -y wrangler@4.176.0 d1 migrations apply saju-mcp --remote
npx -y wrangler@4.176.0 deploy
```

확인: `/mcp`에 토큰 없이 POST하면 401, `/.well-known/oauth-protected-resource/mcp`가 200.

## 3. Claude에 커넥터 추가

설정 → 커넥터 → 커스텀 커넥터 추가 → URL `https://saju.sacrumimpietatis.com/mcp`. 연결하면 동의 화면 → Google 로그인 → Claude로 돌아온다.

처음 한 번: "내 출생 정보 저장해 줘"로 `save_my_profile`(생년월일 YYYY-MM-DD, 시각 HH:mm, 성별, 양력/음력, 출생 시군구).

## 4. 모닝브리핑

`get_morning_brief { context: "오늘 일정" }`. 날짜를 빼면 서울 기준 오늘. 응답은 그날 운세(JSON)와 받은 맥락이며, 조언 문장은 클라이언트(Claude)가 만든다. 아침 할 일 브리핑에 넣으려면 그 브리핑 지시문에 "사주 커넥터의 get_morning_brief를 오늘 일정과 함께 호출해 한두 줄로 덧붙여"를 넣는다.

## 운영 메모

- 이 서버를 다른 사람에게 열면(테스트 사용자 추가, Google 앱 게시) 운영자가 개인정보처리자가 된다. 처리방침 `/privacy`(버전 `POLICY_VERSION`)와 동의 기록이 있지만, 열기 전에 처리방침의 보호책임자 표기와 Google 브랜딩의 처리방침 URL을 확인한다.
- D1 `saju-mcp`는 북미 동부(ENAM). Time Travel 보존은 무료 7일.

- 키 교체: `PROFILE_ENC_KEY`를 바꾸면 기존 프로필은 읽을 수 없다. 교체 전 사용자에게 재저장 안내.
- KV 무료 한도 쓰기 1,000건/일: 로그인·토큰 갱신이 쓰기를 쓴다. 사용자가 늘면 확인.
- CPU: 첫 요청 6~14ms(#51). Observability의 `exceededCpu`를 본다.
