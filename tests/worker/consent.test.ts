import { hasConsent, recordConsent, deleteConsents } from '../../src/worker/consent_store.js';
import { CONSENT_VERSION, POLICY_VERSION, renderPrivacyPolicy } from '../../src/worker/privacy_policy.js';
import { createTestD1 } from './d1-sqlite.js';

describe('개인정보 처리방침 동의 (#65)', () => {
  test('동의 기록·조회·삭제', async () => {
    const db = createTestD1();
    expect(await hasConsent(db, 'google-1', POLICY_VERSION)).toBe(false);
    await recordConsent(db, 'google-1', POLICY_VERSION);
    await recordConsent(db, 'google-1', POLICY_VERSION);
    expect(await hasConsent(db, 'google-1', POLICY_VERSION)).toBe(true);
    expect(await hasConsent(db, 'google-2', POLICY_VERSION)).toBe(false);
    expect(await deleteConsents(db, 'google-1')).toBe(1);
    expect(await hasConsent(db, 'google-1', POLICY_VERSION)).toBe(false);
  });

  test('처리방침: 운영자·연락처 이스케이프, 필수 항목 포함', () => {
    const html = renderPrivacyPolicy({ operator: '<b>스튜디오</b>', contact: 'a@example.com' });
    expect(html).toContain('&#60;b&#62;스튜디오');
    expect(html).not.toContain('<b>스튜디오');
    expect(html).toContain('a@example.com');
    expect(html).toContain(POLICY_VERSION);
    for (const word of ['생년월일', '국외 이전', 'Cloudflare', 'Google', '만 14세', 'delete_my_profile', 'AES-256-GCM', '파기']) {
      expect(html).toContain(word);
    }
  });

  test('처리방침: 로그인 정보(KV) 전 세계 저장·토큰 최대 30일·동의 없으면 이용 불가 명시 (#68)', () => {
    const html = renderPrivacyPolicy({ operator: 'op', contact: 'a@example.com' });
    expect(html).toContain('전 세계 데이터센터');
    expect(html).toContain('최대 30일');
    expect(html).toContain('로그인 정보');
    expect(html).toContain('다시 동의');
  });

  test('처리방침: 운영자 이름을 보호책임자로 표기 (#73)', () => {
    const html = renderPrivacyPolicy({ operator: '홍길동', contact: 'a@example.com' });
    expect(html).toContain('개인정보 보호책임자: 홍길동');
    expect(html).not.toContain('담당 부서');
  });

  test('처리방침: 국외 이전 근거·목적·Google, 담당 부서, 쿠키 (#70)', () => {
    const html = renderPrivacyPolicy({ operator: 'op', contact: 'a@example.com' });
    for (const word of ['제28조의8', '별도 동의', '이용 목적', 'Google LLC', '쿠키']) {
      expect(html).toContain(word);
    }
  });

  test('동의 기준 버전은 동의 항목이 바뀔 때만 오른다: 2026-12-21b 유지 (#77)', () => {
    expect(CONSENT_VERSION).toBe('2026-12-21b');
    const html = renderPrivacyPolicy({ operator: 'op', contact: 'a@example.com' });
    expect(html).toContain(`동의 기준 ${CONSENT_VERSION}`);
    expect(html).toContain('공지');
  });
});
