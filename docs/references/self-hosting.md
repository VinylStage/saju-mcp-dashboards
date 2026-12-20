# 원격 사주 MCP 직접 세팅하기 (권장)

내 Cloudflare 계정에 원격 사주 MCP를 올리고 Claude 커스텀 커넥터로 연결하는 방법입니다. **권장하는 방식은 각자 자기 계정에 세팅하는 것**입니다. 내 출생 정보가 내 계정에만 저장되고, 다른 사람의 정보를 맡지 않으니 운영자로서 의무도 생기지 않습니다.

AI 코딩 에이전트(Claude Code 등)로 진행하려면 이 저장소를 연 뒤 "원격 사주 MCP 세팅해 줘"라고 하세요. 에이전트용 절차는 [ai-setup.md](ai-setup.md)에 있습니다.

## 0. 준비물

| 항목 | 비고 |
|------|------|
| Cloudflare 계정 | 무료 플랜으로 충분합니다. 2단계 인증을 켜 두세요. |
| 도메인(선택) | Cloudflare에 연결된 내 도메인. 없으면 `*.workers.dev` 주소를 씁니다. |
| Google 계정 | Google Cloud 콘솔에서 OAuth 클라이언트를 만듭니다. 비용은 없습니다. |
| Node.js 24 이상 | `.nvmrc` 참고. Yarn은 저장소에 들어 있습니다. |
| Claude 유료 요금제 | 커스텀 커넥터 추가가 되는 요금제. |

## 1. 코드 받기

```bash
git clone https://github.com/VinylStage/saju-mcp-dashboards.git
cd saju-mcp-dashboards
corepack enable
yarn install
yarn test
```

## 2. Cloudflare 로그인

```bash
npx -y wrangler@4.176.0 login
npx -y wrangler@4.176.0 whoami
```

브라우저가 열리면 직접 로그인합니다. 로그인 토큰은 약 1시간 뒤 만료되니, 배포 직전에 다시 확인하세요.

## 3. D1·KV 만들기

```bash
npx -y wrangler@4.176.0 d1 create saju-mcp --location enam
npx -y wrangler@4.176.0 kv namespace create saju-mcp-oauth
```

- 출력에 나오는 `database_id`와 KV `id`를 적어 둡니다.
- `--location enam`(북미 동부)으로 만들면 [처리방침](../../src/worker/privacy_policy.ts)의 "미국 저장" 문구와 맞습니다. 다른 위치를 고르면 처리방침의 국외 이전 항목을 그 위치로 고쳐야 합니다.

## 4. `wrangler.json` 고치기

이 저장소의 `wrangler.json`에는 원작자 서버 값이 들어 있습니다. 아래 값을 내 것으로 바꿉니다.

| 키 | 바꿀 값 |
|----|---------|
| `name` | Worker 이름(예: `saju-mcp`) |
| `routes[0].pattern` | 내 도메인 주소(예: `saju.example.com`). 도메인이 없으면 `routes`를 지우고 `workers_dev`를 `true`로 |
| `vars.MCP_RESOURCE_URL` | `https://<내 주소>/mcp` |
| `vars.PRIVACY_OPERATOR` | 처리방침에 표시할 운영자 이름. 개인이면 성명(보호책임자로도 표시됨). 공개 저장소에 이름을 올리기 싫으면 여기서 빼고 Cloudflare 대시보드 Worker 설정 → 변수에 넣기(`keep_vars: true`라 배포해도 유지) |
| `vars.PRIVACY_CONTACT` | 처리방침 문의 이메일. 대시보드에 넣어도 됨(위와 같음) |
| `kv_namespaces[0].id` | 3단계 KV id |
| `d1_databases[0].database_id` | 3단계 D1 id |

`workers.dev`를 쓰면 주소는 `https://<name>.<계정 하위 도메인>.workers.dev`입니다. 하위 도메인이 계정 이름처럼 보일 수 있으니, 신경 쓰이면 내 도메인을 쓰세요.

## 5. 테이블 만들기

```bash
npx -y wrangler@4.176.0 d1 migrations apply saju-mcp --remote
```

`profiles`(암호화된 출생 정보)와 `consents`(처리방침 동의 기록) 두 표가 생깁니다.

## 6. Google OAuth 클라이언트

1. https://console.cloud.google.com 에서 새 프로젝트를 만듭니다.
2. Google 인증 플랫폼 → 브랜딩: 앱 이름, 지원 이메일. 도메인을 쓰면 승인된 도메인에 넣습니다.
3. 대상(Audience): 사용자 유형 "외부", 게시 상태 **"테스트"를 유지**합니다. 테스트 사용자에 로그인할 내 Gmail을 넣습니다. "앱 게시"는 누르지 마세요(아래 9항).
4. 클라이언트 → 클라이언트 만들기: 유형 "웹 애플리케이션", 승인된 리디렉션 URI `https://<내 주소>/callback`.
5. 만들어진 클라이언트 ID(`….apps.googleusercontent.com`)와 보안 비밀번호를 바로 다음 단계에 씁니다. 비밀번호는 다시 볼 수 없으니, 잃어버리면 새로 추가하세요.

범위는 `openid email`만 씁니다. 민감 범위가 아니라 검수 없이 쓸 수 있습니다.

## 7. 시크릿 넣기

값은 채팅, 저장소, AI 에이전트 대화에 붙여 넣지 마세요. 아래 둘 중 한 곳에서만 넣습니다.

**대시보드(권장)**: Workers & Pages → Worker → 설정 → 변수 및 암호 → 추가(유형 "암호").

**터미널**: 명령을 실행하면 값 입력을 기다립니다. 거기에 붙여 넣으세요.

```bash
npx -y wrangler@4.176.0 secret put GOOGLE_CLIENT_ID
npx -y wrangler@4.176.0 secret put GOOGLE_CLIENT_SECRET
openssl rand -base64 32 | npx -y wrangler@4.176.0 secret put PROFILE_ENC_KEY
```

- 대시보드와 터미널을 섞어 쓰지 마세요. 나중에 넣은 쪽이 앞의 값을 덮어씁니다. 빈 값으로 덮이면 로그인이 안 됩니다(11항).
- `PROFILE_ENC_KEY`는 한 번 정하면 바꾸지 마세요. 바꾸면 저장된 프로필을 읽을 수 없습니다.

## 8. 배포와 확인

```bash
npx -y wrangler@4.176.0 deploy
```

| 확인 | 기대 결과 |
|------|-----------|
| `curl -s -o /dev/null -w "%{http_code}" -X POST https://<내 주소>/mcp` | `401` |
| `https://<내 주소>/.well-known/oauth-protected-resource/mcp` | `200` |
| `https://<내 주소>/privacy` | 내 운영자 이름이 들어간 처리방침 |

그다음 Claude 설정 → 커넥터 → 커스텀 커넥터 추가에 URL `https://<내 주소>/mcp`를 넣습니다. 고급 설정의 OAuth 칸은 비워 둡니다. 연결 → 동의 화면에서 두 항목 체크 → Google 로그인 → Claude로 돌아오면 끝입니다.

새 대화에서 "내 출생 정보 저장해 줘"(`save_my_profile`), "오늘 모닝 브리핑 해줘"(`get_morning_brief`)가 응답하면 세팅 완료입니다.

## 9. 다른 사람이 쓰게 할 때 (주의)

내 서버에 다른 사람이 로그인해 출생 정보를 저장하면, 그때부터 나는 그 사람 정보의 **개인정보처리자**가 됩니다. 아래를 지켜야 합니다.

- 처리방침 공개(`/privacy`)와 동의 받기: 이 서버는 동의 화면에서 처리방침 동의와 만 14세 이상 확인을 필수로 받고, 동의 기록(사용자, 버전, 시각)을 `consents` 표에 남깁니다.
- 국외 이전 고지: D1 위치(3항), 이전받는 자(Cloudflare, Inc.), 항목, 시점, 보유 기간이 처리방침에 맞는지 확인하세요.
- 파기: 삭제해도 D1 Time Travel에 암호화된 이전 상태가 남습니다(무료 7일, 유료 30일). 처리방침에는 "최대 30일"로 적혀 있습니다.
- Google 앱을 "프로덕션"으로 게시하면 Google 계정이 있는 누구나 로그인할 수 있게 됩니다. 처리방침 URL을 Google 브랜딩에 넣어야 하고, Google API 사용자 데이터 정책을 지켜야 합니다.
- 처리방침 내용을 바꾸면 `POLICY_VERSION`을 올리세요(공지만). 수집 항목·목적·보유 기간·국외 이전·위탁처가 바뀌면 `CONSENT_VERSION`도 올리세요. 그러면 새 동의 기준에 동의한 기록이 없는 이용자는 `delete_my_profile` 말고는 도구 호출이 거부되고, 커넥터를 다시 연결해 동의해야 합니다.

이 안내는 일반적인 설명이고 법률 자문이 아닙니다. 서비스로 열 계획이면 전문가 확인을 받으세요.

## 10. 업데이트

```bash
git pull
yarn install
yarn test
npx -y wrangler@4.176.0 d1 migrations apply saju-mcp --remote
npx -y wrangler@4.176.0 deploy --tag <버전> --message "<릴리스>"
```

`wrangler.json`의 내 값은 `git pull` 때 충돌할 수 있습니다. 내 값을 유지하세요. 달라진 점은 [PATCH_NOTES.md](../../PATCH_NOTES.md)에서 확인합니다.

## 11. 문제 해결

| 증상 | 원인과 해결 |
|------|-------------|
| Google 화면 "Missing required parameter: client_id" | `GOOGLE_CLIENT_ID`가 비어 있음. 7항대로 다시 넣고 배포 |
| "서버 설정 오류로 Google 로그인을 시작할 수 없습니다" | `GOOGLE_CLIENT_ID`·`GOOGLE_CLIENT_SECRET`·`PRIVACY_OPERATOR`·`PRIVACY_CONTACT` 중 빈 값. Worker 로그 `sign-in misconfigured`에 이름이 나옴 |
| "Google 토큰 교환에 실패했습니다" | 로그 `google token exchange failed`의 코드 확인. `invalid_client` = 비밀번호가 클라이언트 ID와 안 맞음. `redirect_uri_mismatch` = 6항 리디렉션 URI 확인 |
| Google 화면 "access_denied" / 앱 접근 차단 | 로그인한 Gmail이 테스트 사용자에 없음 |
| "로그인 요청이 올바르지 않거나 만료되었습니다" | 로그인 도중 시간이 지남. 커넥터에서 다시 연결 |
| 커넥터 연결 직후 `/mcp` 400이 한 번 | Claude가 새 프로토콜을 먼저 물어보는 것. 이후 요청이 200이면 정상 |
| Error 1102(CPU 한도 초과) | 무료 플랜 요청당 CPU 10ms 초과. 드물면 무시, 잦으면 Workers Paid 검토 |

Worker 로그: 대시보드 → Worker → 관찰 가능성(Observability) → 이벤트.
