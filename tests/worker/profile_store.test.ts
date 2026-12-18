import { generateKeyBase64 } from '../../src/worker/crypto.js';
import { deleteUserProfile, loadUserProfile, saveUserProfile } from '../../src/worker/profile_store.js';
import { createTestD1 } from './d1-sqlite.js';

const PROFILE = { birthDate: '1990-03-15', birthTime: '08:20', gender: 'female' as const, birthCity: '서울' };

describe('D1 사용자 프로필 저장소 (#53)', () => {
  const key = generateKeyBase64();

  test('저장 후 같은 사용자로 조회', async () => {
    const db = createTestD1();
    await saveUserProfile(db, key, 'g:1', PROFILE);
    expect(await loadUserProfile(db, key, 'g:1')).toEqual(PROFILE);
  });

  test('다른 사용자는 null', async () => {
    const db = createTestD1();
    await saveUserProfile(db, key, 'g:1', PROFILE);
    expect(await loadUserProfile(db, key, 'g:2')).toBeNull();
  });

  test('D1에는 원문이 남지 않는다', async () => {
    const db = createTestD1();
    await saveUserProfile(db, key, 'g:1', PROFILE);
    const row = await db.prepare('SELECT ciphertext FROM profiles WHERE user_id = ?').bind('g:1').first<{ ciphertext: string }>();
    expect(row?.ciphertext).not.toContain('1990');
    expect(row?.ciphertext).not.toContain('서울');
  });

  test('다시 저장하면 덮어쓴다', async () => {
    const db = createTestD1();
    await saveUserProfile(db, key, 'g:1', PROFILE);
    await saveUserProfile(db, key, 'g:1', { ...PROFILE, birthTime: '09:00' });
    expect((await loadUserProfile(db, key, 'g:1'))?.birthTime).toBe('09:00');
  });

  test('잘못된 프로필은 저장하지 않는다', async () => {
    const db = createTestD1();
    await expect(saveUserProfile(db, key, 'g:1', { ...PROFILE, birthDate: '1990/03/15' })).rejects.toThrow('birthDate');
    expect(await loadUserProfile(db, key, 'g:1')).toBeNull();
  });

  test('삭제하면 true, 이후 조회 null', async () => {
    const db = createTestD1();
    await saveUserProfile(db, key, 'g:1', PROFILE);
    expect(await deleteUserProfile(db, 'g:1')).toBe(true);
    expect(await loadUserProfile(db, key, 'g:1')).toBeNull();
    expect(await deleteUserProfile(db, 'g:1')).toBe(false);
  });
});
