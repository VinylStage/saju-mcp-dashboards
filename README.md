# 🌙 사주 MCP 대시보드

> **기반 프로젝트 (Original)**: [hjsh200219/fortuneteller](https://github.com/hjsh200219/fortuneteller) (MIT License, by Hoshin)  
> **라이선스**: CC BY-NC 4.0 (원본 MIT 고지 포함, 상업적 이용 불가)

한국 전통 사주팔자 분석 엔진(MCP 서버)을 바탕으로, 브라우저에서 동작하는 **프리미엄 Web GUI 대시보드**를 제공합니다.

---

## ✨ 주요 기능

### 원본 대비 추가된 기능 (VinylStage Fork)
- **파일 기반 데이터 영구 저장**: 분석 결과를 로컬 JSON 파일로 저장/불러오기/삭제
- **100점 만점 명리 스코어링**: 용신 매칭, 상호작용, 길흉 비율을 반영한 자체 알고리즘
- **최근 분석 보관함**: 과거 분석 이력을 리스트로 관리, 클릭 한 번으로 재조회
- **기간 연장(병합)**: 원하는 연도까지 추가 분석 후 기존 데이터에 병합, 차트 시각화
- **점수 가이드 모달**: 100점 알고리즘 원리 투명하게 공개
- **명식 기준 시간 드롭다운**: 자시~해시(12지신) 기반 시간 입력 방식

### 기존 핵심 기능
- 만세력 기반 사주 연산 (완전 로컬, API 외부 의존성 없음)
- 연운/월운/대운 분석
- 오행·용신·격국 시각화
- MCP(Model Context Protocol) 서버 — stdio(Claude Desktop, 원클릭 설치 스크립트) + SSE(HTTP 서버)

---

## 🚀 빠른 시작

### 요구 사항
- **Node.js**: v24 이상 (`.nvmrc` 참고)
- **Yarn**: v4+ (`corepack enable` 후 사용)

### 설치 및 실행

```bash
# 1. 의존성 설치
corepack enable
yarn install

# 2. 백엔드(MCP Core) + 프론트엔드 빌드
yarn build
cd frontend && yarn build && cd ..

# 3. 통합 서버 실행
yarn start:http
```

브라우저에서 👉 **[http://localhost:3000](http://localhost:3000)** 접속

### Claude Desktop에 MCP 서버 등록 (원클릭 설치)

의존성 설치, 빌드, `claude_desktop_config.json` 등록을 한 번에 수행합니다. Yarn은 저장소에 포함된 파일을 쓰므로 Node.js v24+만 있으면 됩니다.

```powershell
# Windows
powershell -ExecutionPolicy Bypass -File scripts\install.ps1
```

```bash
# macOS / Linux
sh scripts/install.sh
```

- 기존 설정 파일은 `claude_desktop_config.json.bak-<시각>`으로 백업한 뒤 `mcpServers.saju`만 추가/갱신합니다. 다른 서버와 기존 `env`는 유지합니다.
- 설정 파일 위치: macOS `~/Library/Application Support/Claude/`, Linux `~/.config/Claude/`, Windows는 `%LOCALAPPDATA%\Claude-Data\claude_*\` → `%LOCALAPPDATA%\Packages\Claude_*\LocalCache\Roaming\Claude\` → `%APPDATA%\Claude\` 순으로 찾습니다.
- node 명령: macOS는 GUI 앱이 셸 PATH를 받지 않아 절대 경로, Windows/Linux는 `node`.
- 옵션: `--config <경로>`, `--name <서버 이름>`(기본 saju), `--node <명령>`, `--dry-run`.
- **완료 후 Claude Desktop을 완전히 종료했다가 다시 실행해야 적용됩니다.** 코드를 다시 빌드한 뒤에도 마찬가지입니다.

### 원격 MCP(Cloudflare Workers)로 쓰기

설치 없이 Claude 커스텀 커넥터로 연결하는 원격 버전입니다. Google 로그인 뒤 내 출생 정보를 암호화해 저장하고, 아침 브리핑용 `get_morning_brief`를 씁니다.

**권장: 내 Cloudflare 계정에 직접 세팅하세요.** 내 정보가 내 계정에만 저장되고, 무료 플랜으로 충분합니다.

- 단계별 안내: [docs/references/self-hosting.md](docs/references/self-hosting.md)
- AI 에이전트로 세팅: 이 저장소를 Claude Code 등으로 열고 "원격 사주 MCP 세팅해 줘". 절차는 [docs/references/ai-setup.md](docs/references/ai-setup.md)
- 내 서버에 다른 사람이 정보를 저장하게 하면 그 사람 정보의 개인정보처리자가 됩니다. 처리방침·동의·국외 이전 고지가 필요합니다(안내 9항). 서버는 동의 화면에서 처리방침 동의와 만 14세 이상 확인을 필수로 받고 동의 기록을 남깁니다.

**Self-hosting (English):** deploy your own copy to your Cloudflare account; see [docs/references/self-hosting.md](docs/references/self-hosting.md) (Korean) or ask an AI coding agent to follow [docs/references/ai-setup.md](docs/references/ai-setup.md). If other people store their data on your server, you are responsible for a privacy policy, consent and disclosure of transfers abroad.

---

## 🏗️ 아키텍처

```
fortuneteller/
├── src/                  # MCP 서버 + 사주 연산 코어
│   ├── lib/              # saju.ts, wol_un.ts, se_un.ts, yong_sin.ts 등
│   ├── server-http.ts    # 초경량 HTTP 서버 (MCP SSE + REST API + 정적 파일 서빙)
│   ├── installer/        # Claude Desktop 설정 등록 CLI
│   └── index.ts          # MCP stdio 엔트리포인트
├── scripts/              # install.ps1 / install.sh, 절기 테이블 생성 등
├── frontend/             # Vite SPA (TypeScript)
│   ├── src/
│   │   ├── main.ts       # 메인 앱 로직 (대시보드, 히스토리, 차트)
│   │   ├── score.ts      # 100점 스코어링 알고리즘
│   │   └── style.css     # 글래스모피즘 다크 테마
│   └── index.html
└── data/                 # 사용자 분석 데이터 (.gitignore 제외)
```

- **Frontend**: 사주 연산 코어(`src/lib/`)를 브라우저에서 직접 임포트 → Zero-Latency 연산
- **Backend**: Node.js 내장 `http` 모듈만 사용한 초경량 서버 (Express 없음)
- **Data API**: `GET/POST/PUT/DELETE /api/data` — 로컬 파일 기반 영구 저장 (인증 없음, 로컬 전용으로 사용. [docs/SECURITY.md](docs/SECURITY.md) 참고)

상세 문서: [ARCHITECTURE.md](ARCHITECTURE.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [AGENTS.md](AGENTS.md)

---

## 📜 라이선스

이 저장소의 새로운 기여분은 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) 라이선스를 따릅니다.  
원본 코드의 MIT 라이선스 고지는 [LICENSE](./LICENSE) 파일에 포함되어 있습니다.

- ✅ 자유로운 사용, 수정, 배포 가능
- ✅ 출처 표기 필수 (원본 저자: Hoshin, 포크: VinylStage)
- ❌ **상업적 이용 불가**
