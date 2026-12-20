/**
 * 개인정보 처리방침 동의 기록 (#65)
 * 누가(사용자 ID) 어느 버전에 언제 동의했는지만 남긴다.
 */

import type { D1Like } from './profile_store.js';

export async function recordConsent(db: D1Like, userId: string, policyVersion: string): Promise<void> {
  await db
    .prepare(
      'INSERT INTO consents (user_id, policy_version, consented_at) VALUES (?, ?, ?) ' +
        'ON CONFLICT(user_id, policy_version) DO UPDATE SET consented_at = excluded.consented_at'
    )
    .bind(userId, policyVersion, new Date().toISOString())
    .run();
}

export async function hasConsent(db: D1Like, userId: string, policyVersion: string): Promise<boolean> {
  const row = await db
    .prepare('SELECT 1 AS ok FROM consents WHERE user_id = ? AND policy_version = ?')
    .bind(userId, policyVersion)
    .first();
  return row !== null;
}

export async function deleteConsents(db: D1Like, userId: string): Promise<number> {
  const result = await db.prepare('DELETE FROM consents WHERE user_id = ?').bind(userId).run();
  return result.meta.changes ?? 0;
}

export async function hasAnyConsent(db: D1Like, userId: string): Promise<boolean> {
  const row = await db.prepare('SELECT 1 AS ok FROM consents WHERE user_id = ? LIMIT 1').bind(userId).first();
  return row !== null;
}
