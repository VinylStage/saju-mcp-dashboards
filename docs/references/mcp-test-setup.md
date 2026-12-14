# MCP 서버 테스트 설정

## Claude Desktop 연동

`~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "saju": {
      "command": "npx",
      "args": ["-y", "tsx", "/path/to/fortuneteller/src/index.ts"]
    }
  }
}
```

## 자동 등록

`scripts/install.ps1`(Windows) / `scripts/install.sh`(macOS·Linux). 옵션 `--dry-run`, `--config`, `--name`, `--node`. 기존 설정은 보존·백업되며 적용 후 앱 완전 종료·재시작 필요. 구현: `src/installer/`. 상세는 README.

## 빌드 후 테스트

`npm run build` 실행 후:

```json
{
  "mcpServers": {
    "saju": {
      "command": "node",
      "args": ["/path/to/fortuneteller/dist/index.js"]
    }
  }
}
```

## 지연 로딩 모드

```json
{
  "mcpServers": {
    "saju": {
      "command": "node",
      "args": ["/path/to/fortuneteller/dist/index.js"],
      "env": {
        "SAJU_LAZY_LOAD_SCHEMAS": "true"
      }
    }
  }
}
```

- `false` (기본값): 서버 시작 시 모든 도구 스키마 로드
- `true`: Tool Discovery 요청 시에만 스키마 생성 (메모리 효율적)
