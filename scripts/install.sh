#!/usr/bin/env sh
# macOS / Linux: 의존성 설치, 빌드, Claude Desktop 설정에 saju MCP 등록.
# 사용: sh scripts/install.sh [--config <path>] [--name <name>] [--node <command>] [--dry-run]
set -eu

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js가 없습니다. v24 이상을 설치하세요." >&2
  exit 1
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 24 ]; then
  echo "Node.js v24 이상이 필요합니다. 현재: $(node --version)" >&2
  exit 1
fi

YARN="$(sed -n 's/^yarnPath:[[:space:]]*//p' .yarnrc.yml | tr -d '\r')"
if [ -z "$YARN" ] || [ ! -f "$YARN" ]; then
  echo ".yarnrc.yml의 yarnPath를 찾지 못했습니다." >&2
  exit 1
fi

echo "== 의존성 설치"
node "$YARN" install
echo "== 빌드"
node "$YARN" build
echo "== Claude Desktop 설정 등록"
node dist/installer/cli.js "$@"
