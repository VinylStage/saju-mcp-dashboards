import { describe, expect, it } from '@jest/globals';
import {
  backupPath,
  candidateConfigPaths,
  defaultNodeCommand,
  mergeServerEntry,
  resolveConfigPath,
  type FsLike,
} from '../src/installer/claude_config.js';

function fakeFs(files: Record<string, number>, dirs: Record<string, string[]> = {}): FsLike {
  return {
    exists: p => p in files || p in dirs,
    readdir: p => dirs[p] ?? [],
    mtimeMs: p => files[p] ?? 0,
  };
}

const entry = { command: '/usr/bin/node', args: ['/repo/dist/index.js'] };

describe('candidateConfigPaths', () => {
  it('macOS: Application Support', () => {
    const paths = candidateConfigPaths(
      { platform: 'darwin', env: {}, homedir: '/Users/u' },
      fakeFs({})
    );
    expect(paths).toEqual(['/Users/u/Library/Application Support/Claude/claude_desktop_config.json']);
  });

  it('Linux: XDG_CONFIG_HOME 우선, 없으면 ~/.config', () => {
    expect(
      candidateConfigPaths({ platform: 'linux', env: { XDG_CONFIG_HOME: '/x' }, homedir: '/h' }, fakeFs({}))
    ).toEqual(['/x/Claude/claude_desktop_config.json']);
    expect(candidateConfigPaths({ platform: 'linux', env: {}, homedir: '/h' }, fakeFs({}))).toEqual([
      '/h/.config/Claude/claude_desktop_config.json',
    ]);
  });

  it('Windows: Claude-Data(최신 수정 순) > MSIX Packages > APPDATA', () => {
    const local = 'C:\\U\\AppData\\Local';
    const dataA = `${local}\\Claude-Data\\claude_old\\claude_desktop_config.json`;
    const dataB = `${local}\\Claude-Data\\claude_new\\claude_desktop_config.json`;
    const msix = `${local}\\Packages\\Claude_abc\\LocalCache\\Roaming\\Claude\\claude_desktop_config.json`;
    const fs = fakeFs(
      { [dataA]: 1, [dataB]: 2, [msix]: 3 },
      {
        [`${local}\\Claude-Data`]: ['claude_old', 'claude_new', 'README.txt'],
        [`${local}\\Packages`]: ['Claude_abc', 'Other_app'],
      }
    );
    const paths = candidateConfigPaths(
      { platform: 'win32', env: { LOCALAPPDATA: local, APPDATA: 'C:\\U\\AppData\\Roaming' }, homedir: 'C:\\U' },
      fs
    );
    expect(paths).toEqual([dataB, dataA, msix, 'C:\\U\\AppData\\Roaming\\Claude\\claude_desktop_config.json']);
  });
});

describe('resolveConfigPath', () => {
  const ctx = { platform: 'linux' as const, env: {}, homedir: '/h' };

  it('override가 최우선', () => {
    expect(resolveConfigPath(ctx, fakeFs({ '/o.json': 1 }), '/o.json')).toEqual({ path: '/o.json', exists: true });
  });

  it('없으면 기본 위치를 새로 만들 경로로 반환', () => {
    expect(resolveConfigPath(ctx, fakeFs({}))).toEqual({
      path: '/h/.config/Claude/claude_desktop_config.json',
      exists: false,
    });
  });

  it('Windows: 존재하는 첫 후보 선택, 없으면 APPDATA', () => {
    const win = { platform: 'win32' as const, env: { LOCALAPPDATA: 'L', APPDATA: 'R' }, homedir: 'H' };
    expect(resolveConfigPath(win, fakeFs({}))).toEqual({
      path: 'R\\Claude\\claude_desktop_config.json',
      exists: false,
    });
  });
});

describe('mergeServerEntry', () => {
  it('파일이 없으면 mcpServers만 담아 생성', () => {
    const r = mergeServerEntry(null, 'saju', entry);
    expect(JSON.parse(r.text)).toEqual({ mcpServers: { saju: entry } });
    expect(r.changed).toBe(true);
    expect(r.previous).toBeUndefined();
  });

  it('다른 서버와 다른 최상위 키, 기존 항목의 env를 유지', () => {
    const existing = JSON.stringify({
      preferences: { a: 1 },
      mcpServers: {
        other: { command: 'x', args: [] },
        saju: { command: 'node', args: ['old.js'], env: { K: 'v' } },
      },
    });
    const r = mergeServerEntry(existing, 'saju', entry);
    expect(JSON.parse(r.text)).toEqual({
      preferences: { a: 1 },
      mcpServers: {
        other: { command: 'x', args: [] },
        saju: { ...entry, env: { K: 'v' } },
      },
    });
    expect(r.changed).toBe(true);
  });

  it('같은 설정이면 changed=false', () => {
    const r = mergeServerEntry(JSON.stringify({ mcpServers: { saju: entry } }), 'saju', entry);
    expect(r.changed).toBe(false);
  });

  it('깨진 JSON이나 잘못된 구조는 예외(덮어쓰지 않음)', () => {
    expect(() => mergeServerEntry('{ broken', 'saju', entry)).toThrow();
    expect(() => mergeServerEntry('[]', 'saju', entry)).toThrow();
    expect(() => mergeServerEntry('{"mcpServers": []}', 'saju', entry)).toThrow();
  });

  it('빈 파일은 새 설정으로 취급', () => {
    expect(JSON.parse(mergeServerEntry('  ', 'saju', entry).text)).toEqual({ mcpServers: { saju: entry } });
  });
});

describe('defaultNodeCommand', () => {
  it('macOS만 절대 경로', () => {
    expect(defaultNodeCommand('darwin', '/opt/homebrew/bin/node')).toBe('/opt/homebrew/bin/node');
    expect(defaultNodeCommand('win32', 'C:\\node.exe')).toBe('node');
    expect(defaultNodeCommand('linux', '/usr/bin/node')).toBe('node');
  });
});

describe('backupPath', () => {
  it('로컬 시각 타임스탬프를 붙인다', () => {
    expect(backupPath('/c.json', new Date(2026, 11, 14, 9, 5, 7))).toBe('/c.json.bak-20261214-090507');
  });
});
