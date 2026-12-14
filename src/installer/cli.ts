#!/usr/bin/env node

/**
 * Claude Desktop 설정에 saju MCP 서버(stdio)를 등록한다.
 * 사용: node dist/installer/cli.js [--config <path>] [--name <name>] [--node <command>] [--dry-run]
 * 의존성 설치와 빌드는 scripts/install.ps1, scripts/install.sh가 먼저 수행한다.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  backupPath,
  defaultNodeCommand,
  mergeServerEntry,
  resolveConfigPath,
  type FsLike,
} from './claude_config.js';

interface CliOptions {
  config?: string;
  name: string;
  node: string;
  dryRun: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    name: 'saju',
    node: defaultNodeCommand(process.platform, process.execPath),
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = (): string => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`${arg} 뒤에 값이 필요합니다.`);
      return v;
    };
    if (arg === '--config') options.config = path.resolve(value());
    else if (arg === '--name') options.name = value();
    else if (arg === '--node') options.node = value();
    else if (arg === '--dry-run') options.dryRun = true;
    else throw new Error(`알 수 없는 인자: ${arg}`);
  }
  return options;
}

const realFs: FsLike = {
  exists: p => fs.existsSync(p),
  readdir: p => fs.readdirSync(p),
  mtimeMs: p => fs.statSync(p).mtimeMs,
};

function main(): void {
  const options = parseArgs(process.argv.slice(2));
  const serverEntry = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.js');
  if (!fs.existsSync(serverEntry)) {
    throw new Error(`${serverEntry}가 없습니다. 먼저 빌드하세요(yarn build).`);
  }

  const target = resolveConfigPath(
    { platform: process.platform, env: process.env, homedir: os.homedir() },
    realFs,
    options.config
  );
  const existing = target.exists ? fs.readFileSync(target.path, 'utf8') : null;
  const result = mergeServerEntry(existing, options.name, {
    command: options.node,
    args: [serverEntry],
  });

  console.log(`설정 파일: ${target.path}${target.exists ? '' : ' (새로 생성)'}`);
  console.log(`등록 항목: mcpServers.${options.name} = ${options.node} ${serverEntry}`);

  if (!result.changed) {
    console.log('이미 같은 설정이 등록되어 있어 파일을 바꾸지 않았습니다.');
  } else if (options.dryRun) {
    console.log('--dry-run: 파일을 쓰지 않았습니다.');
    return;
  } else {
    fs.mkdirSync(path.dirname(target.path), { recursive: true });
    if (target.exists) {
      const backup = backupPath(target.path, new Date());
      fs.copyFileSync(target.path, backup);
      console.log(`백업: ${backup}`);
    }
    fs.writeFileSync(target.path, result.text, 'utf8');
    console.log('설정을 저장했습니다.');
  }

  console.warn(
    '\n[주의] Claude Desktop을 완전히 종료(트레이/메뉴 막대 아이콘 포함)한 뒤 다시 실행해야 적용됩니다.' +
      '\n       서버 코드를 다시 빌드한 뒤에도 같은 방법으로 재시작하세요.'
  );
}

try {
  main();
} catch (error) {
  console.error(`설치 실패: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
