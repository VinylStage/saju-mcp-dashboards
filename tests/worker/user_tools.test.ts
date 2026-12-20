import { generateKeyBase64 } from '../../src/worker/crypto.js';
import { createUserTools, seoulToday } from '../../src/worker/user_tools.js';
import { createTestD1 } from './d1-sqlite.js';
import { hasConsent, recordConsent } from '../../src/worker/consent_store.js';

const PROFILE = { birthDate: '1990-03-15', birthTime: '08:20', gender: 'female', birthCity: '서울' };

function tools(userId = 'g:1', db = createTestD1(), key = generateKeyBase64()) {
  const list = createUserTools({ db, keyBase64: key, userId });
  const call = (name: string, args: unknown = {}) => list.find((t) => t.definition.name === name)!.handle(args);
  return { list, call, db, key };
}

describe('사용자 도구 (#53)', () => {
  test('도구 4개', () => {
    expect(tools().list.map((t) => t.definition.name).sort()).toEqual([
      'delete_my_profile',
      'get_morning_brief',
      'get_my_profile',
      'save_my_profile',
    ]);
  });

  test('저장 → 조회 → 삭제', async () => {
    const t = tools();
    expect(JSON.parse(await t.call('get_my_profile')).profile).toBeNull();
    await t.call('save_my_profile', PROFILE);
    expect(JSON.parse(await t.call('get_my_profile')).profile).toMatchObject(PROFILE);
    expect(JSON.parse(await t.call('delete_my_profile')).deleted).toBe(true);
    expect(JSON.parse(await t.call('get_my_profile')).profile).toBeNull();
  });

  test('다른 사용자의 프로필은 보이지 않는다', async () => {
    const db = createTestD1();
    const key = generateKeyBase64();
    await tools('g:1', db, key).call('save_my_profile', PROFILE);
    expect(JSON.parse(await tools('g:2', db, key).call('get_my_profile')).profile).toBeNull();
  });

  test('프로필 없이 모닝브리핑은 저장 안내 오류', async () => {
    await expect(tools().call('get_morning_brief')).rejects.toThrow('save_my_profile');
  });

  test('모닝브리핑: 지정 날짜 운세와 사용자 맥락을 함께 돌려준다', async () => {
    const t = tools();
    await t.call('save_my_profile', PROFILE);
    const brief = JSON.parse(await t.call('get_morning_brief', { date: '2026-12-18', context: '오후 3시 면접' }));
    expect(brief.date).toBe('2026-12-18');
    expect(brief.context).toBe('오후 3시 면접');
    expect(brief.fortune.date).toBe('2026-12-18');
    expect(typeof brief.fortune.grade).toBe('string');
  });

  test('날짜 생략 시 서울 기준 오늘', () => {
    expect(seoulToday(new Date('2026-12-18T16:00:00Z'))).toBe('2026-12-19');
    expect(seoulToday(new Date('2026-12-18T14:59:00Z'))).toBe('2026-12-18');
  });
  test('delete_my_profile은 동의 기록도 지움 (#65)', async () => {
    const t = tools('google-9');
    await recordConsent(t.db, 'google-9', 'v1');
    await t.call('save_my_profile', PROFILE);
    await t.call('delete_my_profile');
    expect(await hasConsent(t.db, 'google-9', 'v1')).toBe(false);
  });
});
