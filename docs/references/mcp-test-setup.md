# MCP 서버 테스트 설정

## Claude Desktop 연동 (권장: 설치 스크립트)

저장소 루트에서 실행한다. Node.js 24+만 필요하다(Yarn은 저장소에 포함).

```powershell
# Windows
powershell -ExecutionPolicy Bypass -File scripts\install.ps1
```

```bash
# macOS / Linux
sh scripts/install.sh
```

수행 내용: 의존성 설치 → `yarn build` → `claude_desktop_config.json` 백업 후 `mcpServers.saju` 등록 → 재시작 경고.
옵션: `--config <경로>`, `--name <서버 이름>`, `--node <명령>`, `--dry-run`.

**등록 후, 그리고 서버 코드를 다시 빌드한 뒤에는 Claude Desktop을 완전히 종료(트레이/메뉴 막대 포함)했다가 다시 실행해야 적용된다.**

## 설정 파일 위치

| OS | 경로 |
|----|------|
| macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Windows | `%LOCALAPPDATA%\Claude-Data\claude_<id>\` → `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Roaming\Claude\` → `%APPDATA%\Claude\` (설치 형태별, 스크립트가 순서대로 탐색) |
| Linux | `$XDG_CONFIG_HOME/Claude/` 또는 `~/.config/Claude/` |

## 수동 설정

설치 스크립트가 쓰는 것과 같은 형태:

```json
{
  "mcpServers": {
    "saju": {
      "command": "node",
      "args": ["/path/to/saju-mcp-dashboards/dist/index.js"]
    }
  }
}
```

macOS는 `command`에 node 절대 경로(`which node` 결과)를 넣는다. GUI 앱은 셸 PATH(Homebrew, nvm)를 받지 않는다.

## 지연 로딩 모드

```json
{
  "mcpServers": {
    "saju": {
      "command": "node",
      "args": ["/path/to/saju-mcp-dashboards/dist/index.js"],
      "env": {
        "SAJU_LAZY_LOAD_SCHEMAS": "true"
      }
    }
  }
}
```

- `false` (기본값): 서버 시작 시 모든 도구 스키마 로드
- `true`: Tool Discovery 요청 시에만 스키마 생성 (메모리 효율적)

설치 스크립트는 기존 `env`를 유지한다.

## 문제 해결

- 로그: Claude Desktop 로그 폴더의 `mcp-server-saju.log` (Windows 예: `%LOCALAPPDATA%\Claude\Logs\`, macOS: `~/Library/Logs/Claude/`)
- `ERR_MODULE_NOT_FOUND`: `node_modules`가 없다. 설치 스크립트를 다시 실행한다(`.yarnrc.yml`의 `nodeLinker: node-modules` 확인).
- 직접 확인: `node dist/index.js`를 실행하고 stdin으로 `initialize` 요청을 보내 응답이 오는지 본다.
