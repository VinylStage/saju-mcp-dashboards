import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const read = (path: string): string => readFileSync(join(root, path), 'utf8');

const packageVersion = (JSON.parse(read('package.json')) as { version: string }).version;

describe('version', () => {
  it('matches the release-please manifest', () => {
    const manifest = JSON.parse(read('.release-please-manifest.json')) as Record<string, string>;
    expect(manifest['.']).toBe(packageVersion);
  });

  it('is the MCP serverInfo version', () => {
    const match = read('src/core/server.ts').match(/version: '([^']+)', \/\/ x-release-please-version/);
    expect(match?.[1]).toBe(packageVersion);
  });

  it('is the smithery.yaml version', () => {
    const match = read('smithery.yaml').match(/^version: (\S+)$/m);
    expect(match?.[1]).toBe(packageVersion);
  });

  it('has a patch notes entry', () => {
    expect(read('PATCH_NOTES.md')).toContain(`\n## ${packageVersion}\n`);
  });
});
