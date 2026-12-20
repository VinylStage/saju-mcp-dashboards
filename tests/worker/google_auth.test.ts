import type { OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import { handleAuthorize, handleCallback } from '../../src/worker/google_auth.js';
import { hasConsent } from '../../src/worker/consent_store.js';
import { CONSENT_VERSION } from '../../src/worker/privacy_policy.js';
import { createTestD1 } from './d1-sqlite.js';

const ENV = {
  GOOGLE_CLIENT_ID: 'cid.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'secret',
  PRIVACY_OPERATOR: '운영자',
  PRIVACY_CONTACT: 'ops@example.com',
  DB: createTestD1(),
};
const AGREE = { privacy: 'yes', transfer: 'yes', age14: 'yes' };
const AUTH_REQUEST = { clientId: 'c1', redirectUri: 'https://claude.ai/cb', scope: ['saju'], state: 's', responseType: 'code' };

function fakeOAuth(overrides: Partial<Record<keyof OAuthHelpers, unknown>> = {}) {
  const calls: Record<string, unknown[]> = {};
  const rec = (name: string, value: unknown) => (...args: unknown[]) => {
    calls[name] = args;
    return Promise.resolve(value);
  };
  const helpers = {
    parseAuthRequest: rec('parseAuthRequest', AUTH_REQUEST),
    describeConsent: rec('describeConsent', { clientName: '<b>Claude</b>', redirectHost: 'claude.ai' }),
    beginConsent: rec('beginConsent', { handle: 'h1', headers: new Headers({ 'set-cookie': 'c=1' }) }),
    approveConsent: rec('approveConsent', { request: AUTH_REQUEST, headers: new Headers() }),
    denyConsent: rec('denyConsent', { redirectTo: 'https://claude.ai/cb?error=access_denied', headers: new Headers({ location: 'https://claude.ai/cb?error=access_denied' }) }),
    beginUpstream: rec('beginUpstream', { state: 'up-state', headers: new Headers({ 'set-cookie': 'b=1' }) }),
    finishUpstream: rec('finishUpstream', { request: AUTH_REQUEST, data: { verifier: 'v', policyVersion: CONSENT_VERSION }, headers: new Headers() }),
    completeAuthorization: rec('completeAuthorization', { redirectTo: 'https://claude.ai/cb?code=x' }),
    ...overrides,
  } as unknown as OAuthHelpers;
  return { helpers, calls };
}

function form(fields: Record<string, string>): Request {
  return new Request('https://saju.example/authorize', { method: 'POST', body: new URLSearchParams(fields) });
}

function idToken(claims: Record<string, unknown>): string {
  const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${enc({ alg: 'RS256' })}.${enc(claims)}.sig`;
}

describe('Google 로그인 (#53)', () => {
  test('GET /authorize: 동의 화면, 클라이언트 이름 이스케이프, 쿠키 헤더 전달', async () => {
    const { helpers } = fakeOAuth();
    const res = await handleAuthorize(new Request('https://saju.example/authorize?x=1'), ENV, helpers);
    const html = await res.text();
    expect(html).toContain('&#60;b&#62;Claude');
    expect(html).not.toContain('<b>Claude');
    expect(html).toContain('value="h1"');
    expect(res.headers.get('set-cookie')).toContain('c=1');
  });

  test('동의 → Google로 PKCE 리디렉션, 범위는 openid email', async () => {
    const { helpers, calls } = fakeOAuth();
    const res = await handleAuthorize(form({ handle: 'h1', action: 'approve', ...AGREE }), ENV, helpers);
    expect(res.status).toBe(302);
    const loc = new URL(res.headers.get('location')!);
    expect(loc.origin).toBe('https://accounts.google.com');
    expect(loc.searchParams.get('scope')).toBe('openid email');
    expect(loc.searchParams.get('state')).toBe('up-state');
    expect(loc.searchParams.get('code_challenge_method')).toBe('S256');
    expect(loc.searchParams.get('redirect_uri')).toBe('https://saju.example/callback');
    expect((calls.beginUpstream?.[1] as { data: { verifier: string } }).data.verifier.length).toBeGreaterThan(20);
  });

  test('거부 → denyConsent 리디렉션', async () => {
    const { helpers } = fakeOAuth();
    const res = await handleAuthorize(form({ handle: 'h1', action: 'deny' }), ENV, helpers);
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toContain('error=access_denied');
  });

  test('콜백: 코드 교환 후 google-<sub> 사용자로 권한 부여', async () => {
    const { helpers, calls } = fakeOAuth();
    const fetchImpl = async (_url: string, init?: RequestInit) => {
      const body = new URLSearchParams(String(init?.body));
      expect(body.get('code_verifier')).toBe('v');
      return new Response(JSON.stringify({ id_token: idToken({ aud: ENV.GOOGLE_CLIENT_ID, sub: '123' }) }));
    };
    const res = await handleCallback(new Request('https://saju.example/callback?code=abc&state=up-state'), ENV, helpers, fetchImpl);
    expect(res.headers.get('location')).toBe('https://claude.ai/cb?code=x');
    const opts = calls.completeAuthorization?.[0] as { userId: string; props: { userId: string } };
    expect(opts.userId).toBe('google-123');
    expect(opts.props.userId).toBe('google-123');
  });

  test('콜백: 다른 클라이언트용 id_token은 거부', async () => {
    const { helpers, calls } = fakeOAuth();
    const fetchImpl = async () => new Response(JSON.stringify({ id_token: idToken({ aud: 'other', sub: '1' }) }));
    const res = await handleCallback(new Request('https://saju.example/callback?code=abc'), ENV, helpers, fetchImpl);
    expect(res.status).toBe(502);
    expect(calls.completeAuthorization).toBeUndefined();
  });

  test('콜백: 토큰 교환 실패는 502', async () => {
    const { helpers } = fakeOAuth();
    const res = await handleCallback(new Request('https://saju.example/callback?code=abc'), ENV, helpers, async () => new Response('x', { status: 400 }));
    expect(res.status).toBe(502);
  });

  test('콜백: 토큰 교환 실패 시 Google 오류 코드만 기록', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { helpers } = fakeOAuth();
    const body = JSON.stringify({ error: 'invalid_client', error_description: 'Unauthorized' });
    const res = await handleCallback(new Request('https://saju.example/callback?code=secret-code'), ENV, helpers, async () => new Response(body, { status: 401 }));
    expect(res.status).toBe(502);
    const logged = errorSpy.mock.calls.map((c) => c.join(' ')).join('\n');
    expect(logged).toContain('401');
    expect(logged).toContain('invalid_client');
    expect(logged).not.toContain('secret-code');
    expect(logged).not.toContain(ENV.GOOGLE_CLIENT_SECRET);
    errorSpy.mockRestore();
  });
  test.each([
    ['GOOGLE_CLIENT_ID', { ...ENV, GOOGLE_CLIENT_ID: '' }],
    ['GOOGLE_CLIENT_SECRET', { ...ENV, GOOGLE_CLIENT_SECRET: ' ' }],
  ])('%s가 비어 있으면 Google로 보내지 않고 500 안내', async (_name, env) => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { helpers, calls } = fakeOAuth();
    const res = await handleAuthorize(form({ handle: 'h1', action: 'approve', ...AGREE }), env, helpers);
    expect(res.status).toBe(500);
    expect(await res.text()).toContain('서버 설정');
    expect(calls.approveConsent).toBeUndefined();
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  describe('잘못되었거나 만료된 로그인 요청 (#57)', () => {
    const reject = () => () => Promise.reject(new Error('Missing state parameter'));
    let errorSpy: jest.SpyInstance;
    beforeEach(() => {
      errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    });
    afterEach(() => errorSpy.mockRestore());

    test('GET /authorize: 요청 해석 실패는 400과 한국어 안내', async () => {
      const { helpers } = fakeOAuth({ parseAuthRequest: reject() });
      const res = await handleAuthorize(new Request('https://saju.example/authorize'), ENV, helpers);
      expect(res.status).toBe(400);
      expect(await res.text()).toContain('다시 연결');
      expect(errorSpy).toHaveBeenCalled();
    });

    test('POST /authorize: 동의 확인 실패는 400', async () => {
      const { helpers } = fakeOAuth({ approveConsent: reject() });
      const res = await handleAuthorize(form({ handle: 'bad', action: 'approve', ...AGREE }), ENV, helpers);
      expect(res.status).toBe(400);
    });

    test('콜백: state 없음·만료는 400, 토큰 교환 안 함', async () => {
      const { helpers } = fakeOAuth({ finishUpstream: reject() });
      let fetched = false;
      const res = await handleCallback(new Request('https://saju.example/callback'), ENV, helpers, async () => {
        fetched = true;
        return new Response('{}');
      });
      expect(res.status).toBe(400);
      expect(await res.text()).toContain('다시 연결');
      expect(fetched).toBe(false);
    });
  });
  describe('처리방침 동의 (#65)', () => {
    test('동의 화면에 처리방침 링크와 필수 체크 2개', async () => {
      const { helpers } = fakeOAuth();
      const html = await (await handleAuthorize(new Request('https://saju.example/authorize?x=1'), ENV, helpers)).text();
      expect(html).toContain('href="/privacy"');
      expect(html).toMatch(/name="privacy"[^>]*required/);
      expect(html).toMatch(/name="age14"[^>]*required/);
    });

    test('국외 이전 동의는 별도 필수 체크 (#70)', async () => {
      const { helpers } = fakeOAuth();
      const html = await (await handleAuthorize(new Request('https://saju.example/authorize?x=1'), ENV, helpers)).text();
      expect(html).toMatch(/name="transfer"[^>]*required/);
      expect(html).toContain('국외 이전');
    });

    test('본문 없는 POST /authorize 는 500 대신 400 (#70)', async () => {
      const { helpers, calls } = fakeOAuth();
      const res = await handleAuthorize(new Request('https://saju.example/authorize', { method: 'POST' }), ENV, helpers);
      expect(res.status).toBe(400);
      expect(calls.approveConsent).toBeUndefined();
    });

    test.each([[{ privacy: 'yes', age14: 'yes' }], [{ privacy: 'yes', transfer: 'yes' }], [{ transfer: 'yes', age14: 'yes' }], [{}]])('동의 없이 승인하면 400, Google로 안 보냄 %j', async (agree) => {
      const { helpers, calls } = fakeOAuth();
      const res = await handleAuthorize(form({ handle: 'h1', action: 'approve', ...agree }), ENV, helpers);
      expect(res.status).toBe(400);
      expect(await res.text()).toContain('동의');
      expect(calls.approveConsent).toBeUndefined();
    });

    test('승인 시 처리방침 버전을 upstream에 실어 보냄', async () => {
      const { helpers, calls } = fakeOAuth();
      await handleAuthorize(form({ handle: 'h1', action: 'approve', ...AGREE }), ENV, helpers);
      expect((calls.beginUpstream?.[1] as { data: { policyVersion: string } }).data.policyVersion).toBe(CONSENT_VERSION);
    });

    test('운영자 정보가 없으면 로그인 시작 안 함', async () => {
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
      const { helpers, calls } = fakeOAuth();
      const res = await handleAuthorize(form({ handle: 'h1', action: 'approve', ...AGREE }), { ...ENV, PRIVACY_CONTACT: '' }, helpers);
      expect(res.status).toBe(500);
      expect(calls.approveConsent).toBeUndefined();
      errorSpy.mockRestore();
    });

    test('콜백 성공 시 동의 기록 저장', async () => {
      const db = createTestD1();
      const { helpers } = fakeOAuth();
      const fetchImpl = async () => new Response(JSON.stringify({ id_token: idToken({ aud: ENV.GOOGLE_CLIENT_ID, sub: '77' }) }));
      await handleCallback(new Request('https://saju.example/callback?code=abc&state=s'), { ...ENV, DB: db }, helpers, fetchImpl);
      expect(await hasConsent(db, 'google-77', CONSENT_VERSION)).toBe(true);
    });

    test('콜백: 동의 버전이 현재와 다르면 400', async () => {
      const { helpers, calls } = fakeOAuth({
        finishUpstream: () => Promise.resolve({ request: AUTH_REQUEST, data: { verifier: 'v', policyVersion: 'old' }, headers: new Headers() }),
      });
      const res = await handleCallback(new Request('https://saju.example/callback?code=abc'), ENV, helpers, async () => new Response('{}'));
      expect(res.status).toBe(400);
      expect(calls.completeAuthorization).toBeUndefined();
    });
  });
});
