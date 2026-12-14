import path from 'node:path';

/**
 * data 폴더 안의 파일 경로를 돌려준다. 폴더 밖을 가리키거나 하위 경로를 포함하면 null.
 */
export function resolveDataPath(dataDir: string, id: string): string | null {
  if (!id || id === '.' || id === '..' || /[/\\\0]/.test(id)) return null;
  const base = path.resolve(dataDir);
  const target = path.resolve(base, id);
  return path.dirname(target) === base ? target : null;
}
