/**
 * 테스트용 D1 대역: node:sqlite 위에 D1의 prepare/bind/first/run 일부만 흉내 낸다.
 */
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { D1Like } from '../../src/worker/profile_store.js';

export function createTestD1(): D1Like {
  const db = new DatabaseSync(':memory:');
  const dir = join(process.cwd(), 'migrations');
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    db.exec(readFileSync(join(dir, file), 'utf8'));
  }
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
