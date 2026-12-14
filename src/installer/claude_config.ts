/**
 * Claude Desktop 설정(claude_desktop_config.json)에 saju MCP 서버를 등록하는 로직.
 * 파일 시스템 접근은 FsLike로 주입받아 플랫폼과 무관하게 테스트한다.
 */

import path from 'node:path';

export const CONFIG_FILE_NAME = 'claude_desktop_config.json';

export interface FsLike {
  exists(p: string): boolean;
  readdir(p: string): string[];
  mtimeMs(p: string): number;
}

export interface PlatformContext {
  platform: NodeJS.Platform;
  env: Record<string, string | undefined>;
  homedir: string;
}

export interface McpServerEntry {
  command: string;
  args: string[];
  [key: string]: unknown;
}

function pathApi(platform: NodeJS.Platform): path.PlatformPath {
  return platform === 'win32' ? path.win32 : path.posix;
}

function newestMatch(
  fs: FsLike,
  p: path.PlatformPath,
  dir: string,
  prefix: string,
  relative: string
): string[] {
  if (!fs.exists(dir)) return [];
  return fs
    .readdir(dir)
    .filter(name => name.toLowerCase().startsWith(prefix.toLowerCase()))
    .map(name => p.join(dir, name, relative))
    .filter(file => fs.exists(file))
    .sort((a, b) => fs.mtimeMs(b) - fs.mtimeMs(a));
}

/**
 * 설정 파일 후보 경로(우선순위 순). 존재 여부와 무관한 기본 경로도 포함한다.
 *
 * Windows는 설치 형태에 따라 위치가 다르다.
 * - %LOCALAPPDATA%\Claude-Data\claude_<id>\ (최신 앱이 데이터를 옮긴 위치)
 * - %LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Roaming\Claude\ (MSIX 가상화 경로)
 * - %APPDATA%\Claude\ (기존 설치)
 */
export function candidateConfigPaths(ctx: PlatformContext, fs: FsLike): string[] {
  const p = pathApi(ctx.platform);

  if (ctx.platform === 'darwin') {
    return [p.join(ctx.homedir, 'Library', 'Application Support', 'Claude', CONFIG_FILE_NAME)];
  }

  if (ctx.platform === 'win32') {
    const localAppData = ctx.env['LOCALAPPDATA'] ?? p.join(ctx.homedir, 'AppData', 'Local');
    const appData = ctx.env['APPDATA'] ?? p.join(ctx.homedir, 'AppData', 'Roaming');
    return [
      ...newestMatch(fs, p, p.join(localAppData, 'Claude-Data'), 'claude_', CONFIG_FILE_NAME),
      ...newestMatch(
        fs,
        p,
        p.join(localAppData, 'Packages'),
        'Claude_',
        p.join('LocalCache', 'Roaming', 'Claude', CONFIG_FILE_NAME)
      ),
      p.join(appData, 'Claude', CONFIG_FILE_NAME),
    ];
  }

  const xdg = ctx.env['XDG_CONFIG_HOME'] ?? p.join(ctx.homedir, '.config');
  return [p.join(xdg, 'Claude', CONFIG_FILE_NAME)];
}

/**
 * 사용할 설정 파일 경로. override > 존재하는 첫 후보 > 마지막 후보(기본 위치, 새로 생성).
 */
export function resolveConfigPath(
  ctx: PlatformContext,
  fs: FsLike,
  override?: string
): { path: string; exists: boolean } {
  if (override) return { path: override, exists: fs.exists(override) };
  const candidates = candidateConfigPaths(ctx, fs);
  const found = candidates.find(c => fs.exists(c));
  if (found) return { path: found, exists: true };
  const fallback = candidates[candidates.length - 1] as string;
  return { path: fallback, exists: false };
}

export interface MergeResult {
  text: string;
  changed: boolean;
  previous: unknown;
}

/**
 * mcpServers[name]에 command/args를 설정한다. 다른 서버와 기존 항목의 나머지 필드(env 등)는 유지한다.
 * 기존 내용이 올바른 JSON 객체가 아니면 덮어쓰지 않도록 예외를 던진다.
 */
export function mergeServerEntry(
  existingText: string | null,
  name: string,
  entry: McpServerEntry
): MergeResult {
  let config: Record<string, unknown> = {};
  if (existingText !== null && existingText.trim() !== '') {
    const parsed: unknown = JSON.parse(existingText);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new Error('설정 파일의 최상위 값이 JSON 객체가 아닙니다.');
    }
    config = parsed as Record<string, unknown>;
  }

  const servers = config['mcpServers'];
  if (servers !== undefined && (typeof servers !== 'object' || servers === null || Array.isArray(servers))) {
    throw new Error('mcpServers 값이 JSON 객체가 아닙니다.');
  }
  const serverMap = { ...((servers as Record<string, unknown> | undefined) ?? {}) };
  const previous = serverMap[name];
  const base =
    typeof previous === 'object' && previous !== null && !Array.isArray(previous)
      ? (previous as Record<string, unknown>)
      : {};
  const next = { ...base, ...entry };
  serverMap[name] = next;

  const changed = JSON.stringify(previous) !== JSON.stringify(next);
  const text = JSON.stringify({ ...config, mcpServers: serverMap }, null, 2) + '\n';
  return { text, changed, previous };
}

/**
 * 설정에 넣을 node 명령. macOS의 GUI 앱은 셸 PATH(Homebrew, nvm)를 상속하지 않아 절대 경로를 쓴다.
 * Windows/Linux는 nvm 버전 전환 후에도 동작하도록 PATH의 node를 쓴다.
 */
export function defaultNodeCommand(platform: NodeJS.Platform, execPath: string): string {
  return platform === 'darwin' ? execPath : 'node';
}

/** 백업 파일 이름: <원본>.bak-YYYYMMDD-HHmmss */
export function backupPath(configPath: string, now: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `${configPath}.bak-${stamp}`;
}
