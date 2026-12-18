/**
 * D1 사용자 프로필 저장소 (#53)
 * 출생 정보는 사용자별로 AES-256-GCM 암호화해 저장하고, 원문은 남기지 않는다.
 */

import { validateBirthProfile, type BirthProfile } from '../lib/profile.js';
import { decryptJson, encryptJson } from './crypto.js';

export interface D1Like {
  prepare(sql: string): {
    bind(...values: (string | number | null)[]): {
      first<T = Record<string, unknown>>(): Promise<T | null>;
      run(): Promise<{ meta: { changes?: number } }>;
    };
  };
}

export async function saveUserProfile(
  db: D1Like,
  keyBase64: string,
  userId: string,
  profile: BirthProfile
): Promise<void> {
  validateBirthProfile(profile);
  const ciphertext = await encryptJson(profile, keyBase64, userId);
  await db
    .prepare(
      'INSERT INTO profiles (user_id, ciphertext, updated_at) VALUES (?, ?, ?) ' +
        'ON CONFLICT(user_id) DO UPDATE SET ciphertext = excluded.ciphertext, updated_at = excluded.updated_at'
    )
    .bind(userId, ciphertext, new Date().toISOString())
    .run();
}

export async function loadUserProfile(
  db: D1Like,
  keyBase64: string,
  userId: string
): Promise<BirthProfile | null> {
  const row = await db
    .prepare('SELECT ciphertext FROM profiles WHERE user_id = ?')
    .bind(userId)
    .first<{ ciphertext: string }>();
  if (!row) return null;
  return decryptJson<BirthProfile>(row.ciphertext, keyBase64, userId);
}

export async function deleteUserProfile(db: D1Like, userId: string): Promise<boolean> {
  const result = await db.prepare('DELETE FROM profiles WHERE user_id = ?').bind(userId).run();
  return (result.meta.changes ?? 0) > 0;
}
