/**
 * 테스트용 D1 대역: node:sqlite 위에 D1의 prepare/bind/first/run 일부만 흉내 낸다.
 */
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { D1Like } from '../../src/worker/profile_store.js';

export function createTestD1(): D1Like {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(join(process.cwd(), 'migrations', '0001_profiles.sql'), 'utf8'));
  return {
    prepare(sql: string) {
      return {
        bind(...values: (string | number | null)[]) {
          const stmt = db.prepare(sql);
          return {
            async first<T>() {
              return (stmt.get(...values) as T | undefined) ?? null;
            },
            async run() {
              const r = stmt.run(...values);
              return { meta: { changes: Number(r.changes) } };
            },
          };
        },
      };
    },
  };
}
