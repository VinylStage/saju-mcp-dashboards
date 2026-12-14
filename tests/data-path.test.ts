import path from 'node:path';
import { resolveDataPath } from '../src/utils/data_path.js';

const DIR = path.resolve('/srv/app/data');

describe('resolveDataPath', () => {
  test('일반 파일명은 data 폴더 안 경로', () => {
    expect(resolveDataPath(DIR, '홍길동_1700000000000.json')).toBe(path.join(DIR, '홍길동_1700000000000.json'));
  });

  test.each([
    '../secret.json',
    '..\\secret.json',
    'a/../../secret.json',
    'sub/file.json',
    '/etc/passwd',
    '..',
    '.',
    '',
    'a\0b.json',
  ])('경로 탐색 차단: %p', (id) => {
    expect(resolveDataPath(DIR, id)).toBeNull();
  });
});
