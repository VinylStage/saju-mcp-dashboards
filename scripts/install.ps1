# Windows: 의존성 설치, 빌드, Claude Desktop 설정에 saju MCP 등록.
# 사용: powershell -ExecutionPolicy Bypass -File scripts\install.ps1 [--config <path>] [--name <name>] [--node <command>] [--dry-run]
$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error 'Node.js가 없습니다. v24 이상을 설치하세요.'
    exit 1
}

$NodeMajor = [int]((node --version).TrimStart('v').Split('.')[0])
if ($NodeMajor -lt 24) {
    Write-Error "Node.js v24 이상이 필요합니다. 현재: $(node --version)"
    exit 1
}

$YarnLine = Select-String -Path '.yarnrc.yml' -Pattern '^yarnPath:\s*(.+)$' | Select-Object -First 1
if (-not $YarnLine) {
    Write-Error '.yarnrc.yml의 yarnPath를 찾지 못했습니다.'
    exit 1
}
$Yarn = $YarnLine.Matches[0].Groups[1].Value.Trim()

function Invoke-Step([string]$Title, [string[]]$NodeArgs) {
    Write-Host "== $Title"
    & node @NodeArgs
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Invoke-Step '의존성 설치' @($Yarn, 'install')
Invoke-Step '빌드' @($Yarn, 'build')
Invoke-Step 'Claude Desktop 설정 등록' (@('dist/installer/cli.js') + $args)
