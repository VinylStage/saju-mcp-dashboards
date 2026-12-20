/**
 * Cloudflare Workers 진입점 (#49): 무상태 Streamable HTTP MCP
 */
import worker, { authHandler, mcpApiHandler, warmUp, type Env } from '../src/worker.js';
import { generateKeyBase64 } from '../src/worker/crypto.js';
import { createTestD1 } from './worker/d1-sqlite.js';
import { recordConsent } from '../src/worker/consent_store.js';
import { CONSENT_VERSION } from '../src/worker/privacy_policy.js';

function fakeKv() {
  const m = new Map<string, string>();
  return {
    get: async (k: string, type?: string) => {
      const v = m.get(k);
      if (v === undefined) return null;
      return type === 'json' || (typeof type === 'object' && (type as { type?: string })?.type === 'json') ? JSON.parse(v) : v;
    },
    put: async (k: string, v: string) => void m.set(k, v),
    delete: async (k: string) => void m.delete(k),
    list: async () => ({ keys: [...m.keys()].map((name) => ({ name })), list_complete: true, cursor: '' }),
  };
}

const ENV = {
  DB: createTestD1(),
  PROFILE_ENC_KEY: generateKeyBase64(),
  MCP_RESOURCE_URL: 'https://example.com/mcp',
  GOOGLE_CLIENT_ID: 'cid',
  GOOGLE_CLIENT_SECRET: 'sec',
  OAUTH_KV: fakeKv(),
} as unknown as Env;
const CTX = { props: { userId: 'google-1' } };

const HEADERS = {
  'content-type': 'application/json',
  accept: 'application/json, text/event-stream',
};

async function rpc(method: string, params: unknown = {}, id = 1): Promise<Response> {
  return mcpApiHandler.fetch(
    new Request('https://example.com/mcp', {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
    }),
    ENV,
    CTX
  );
}

describe('worker fetch', () => {
  beforeAll(async () => {
    await recordConsent(ENV.DB, 'google-1', CONSENT_VERSION);
  });

  test('initialize 응답에 serverInfo', async () => {
    const res = await rpc('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'test', version: '0' },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { result: { serverInfo: { name: string } } };
    expect(body.result.serverInfo.name).toBe('saju-mcp');
  });

  test('tools/list: manage_settings 제외 계산 도구 6개 + 사용자 도구 4개', async () => {
    const res = await rpc('tools/list');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { result: { tools: { name: string }[] } };
    expect(body.result.tools.map((t) => t.name)).toEqual(
      expect.arrayContaining(['analyze_saju', 'get_daily_fortune', 'get_fortune_by_period'])
    );
    expect(body.result.tools.map((t) => t.name)).not.toContain('manage_settings');
    expect(body.result.tools.map((t) => t.name)).toEqual(
      expect.arrayContaining(['save_my_profile', 'get_morning_brief'])
    );
    expect(body.result.tools).toHaveLength(10);
  });

  test('tools/call get_daily_fortune 계산 결과', async () => {
    const res = await rpc('tools/call', {
      name: 'get_daily_fortune',
      arguments: {
        birthDate: '1990-03-15',
        birthTime: '08:20',
        calendar: 'solar',
        gender: 'female',
        birthCity: '서울',
        targetDate: '2026-12-18',
      },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { result: { content: { text: string }[]; isError?: boolean } };
    expect(body.result.isError).toBeFalsy();
    expect(body.result.content[0]!.text).toContain('2026-12-18');
  });

  test('manage_settings 호출은 거부 (다른 사용자에게 프로필이 새지 않게)', async () => {
    const res = await rpc('tools/call', {
      name: 'manage_settings',
      arguments: {
        action: 'set_profile',
        profile: { birthDate: '1990-03-15', birthTime: '08:20', gender: 'female' },
      },
    });
    const body = (await res.json()) as { result: { isError?: boolean } };
    expect(body.result.isError).toBe(true);
  });

  test('저장한 프로필로 모닝브리핑 (사용자별 D1)', async () => {
    await rpc('tools/call', {
      name: 'save_my_profile',
      arguments: { birthDate: '1990-03-15', birthTime: '08:20', gender: 'female' },
    });
    const res = await rpc('tools/call', { name: 'get_morning_brief', arguments: { date: '2026-12-18' } });
    const body = (await res.json()) as { result: { content: { text: string }[]; isError?: boolean } };
    expect(body.result.isError).toBeFalsy();
    expect(JSON.parse(body.result.content[0]!.text).fortune.date).toBe('2026-12-18');
  });

  test('사용자 정보가 없으면 401', async () => {
    const res = await mcpApiHandler.fetch(new Request('https://example.com/mcp', { method: 'POST' }), ENV, {});
    expect(res.status).toBe(401);
  });

  async function rpcAs(userId: string, method: string, params: unknown = {}): Promise<Response> {
    return mcpApiHandler.fetch(
      new Request('https://example.com/mcp', {
        method: 'POST',
        headers: HEADERS,
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      }),
      ENV,
      { props: { userId } }
    );
  }

  test('동의 기록이 없으면 도구 호출 거부, 다시 연결 안내 (#68, #70)', async () => {
    for (const name of ['get_my_profile', 'save_my_profile', 'get_daily_fortune']) {
      const res = await rpcAs('google-no-consent', 'tools/call', { name, arguments: {} });
      expect(res.status).toBe(200);
      const body = (await res.json()) as { result: { content: { text: string }[]; isError?: boolean } };
      expect(body.result.isError).toBe(true);
      expect(body.result.content[0]!.text).toContain('다시 연결');
    }
  });

  test('예전 버전에만 동의했으면 거부, 재동의 이유 안내 (#68, #81)', async () => {
    await recordConsent(ENV.DB, 'google-old', '2000-01-01');
    const res = await rpcAs('google-old', 'tools/call', { name: 'get_my_profile', arguments: {} });
    const body = (await res.json()) as { result: { content: { text: string }[]; isError?: boolean } };
    expect(body.result.isError).toBe(true);
    const text = body.result.content[0]!.text;
    expect(text).toContain('동의받은 내용이 바뀌어');
    expect(text).toContain('https://example.com/privacy');
    expect(text).toContain('사용자에게');
  });

  test('동의 기록이 아예 없으면 처음 동의 안내 + AI 지시 + 처리방침 주소 (#81)', async () => {
    const res = await rpcAs('google-no-consent', 'tools/call', { name: 'get_my_profile', arguments: {} });
    const body = (await res.json()) as { result: { content: { text: string }[] } };
    const text = body.result.content[0]!.text;
    expect(text).toContain('동의한 기록이 없습니다');
    expect(text).not.toContain('동의받은 내용이 바뀌어');
    expect(text).toContain('https://example.com/privacy');
    expect(text).toContain('추측');
  });

  test('동의 없이도 연결(initialize·목록)과 삭제는 된다 (#70)', async () => {
    const init = await rpcAs('google-no-consent', 'initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'test', version: '0' },
    });
    expect(init.status).toBe(200);
    const res = await rpcAs('google-no-consent', 'tools/call', { name: 'delete_my_profile', arguments: {} });
    const body = (await res.json()) as { result: { isError?: boolean } };
    expect(body.result.isError).toBeFalsy();
  });

  test('/mcp GET 은 405', async () => {
    const res = await mcpApiHandler.fetch(new Request('https://example.com/mcp', { method: 'GET' }), ENV, CTX);
    expect(res.status).toBe(405);
  });

  test('/privacy: 운영자 정보가 들어간 처리방침 (#65)', async () => {
    const res = await authHandler.fetch(new Request('https://example.com/privacy'), {
      ...ENV,
      PRIVACY_OPERATOR: '테스트 운영자',
      PRIVACY_CONTACT: 'ops@example.com',
    } as Env);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    const html = await res.text();
    expect(html).toContain('테스트 운영자');
    expect(html).toContain('ops@example.com');
  });

  test('인증 화면 외 경로는 404', async () => {
    const res = await authHandler.fetch(new Request('https://example.com/other'), ENV);
    expect(res.status).toBe(404);
  });
});

describe('OAuth 보호 (#53)', () => {
  const ctx = { waitUntil: () => undefined, passThroughOnException: () => undefined };

  test('토큰 없는 /mcp 요청은 401과 보호 자원 메타데이터 안내', async () => {
    const res = await worker.fetch(
      new Request('https://example.com/mcp', { method: 'POST', headers: HEADERS, body: '{}' }),
      ENV,
      ctx
    );
    expect(res.status).toBe(401);
    expect(res.headers.get('www-authenticate')).toContain('resource_metadata');
  });

  test('http 요청은 https로 301 (#70)', async () => {
    const res = await worker.fetch(new Request('http://example.com/privacy?a=1'), ENV, ctx);
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('https://example.com/privacy?a=1');
  });

  test('보호 자원 메타데이터에 MCP 주소', async () => {
    const res = await worker.fetch(new Request('https://example.com/.well-known/oauth-protected-resource/mcp'), ENV, ctx);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { resource: string };
    expect(body.resource).toBe('https://example.com/mcp');
  });
});

describe('warmUp (#51)', () => {
  test('전역 스코프에서 돌 수 있게 동기로 끝나고 입출력을 쓰지 않는다', () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    const timerSpy = jest.spyOn(globalThis, 'setTimeout');
    expect(warmUp()).toBeUndefined();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(timerSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
    timerSpy.mockRestore();
  });
});
