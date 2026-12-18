/**
 * Cloudflare Workers 진입점 (#49): 무상태 Streamable HTTP MCP
 */
import worker, { warmUp } from '../src/worker.js';

const HEADERS = {
  'content-type': 'application/json',
  accept: 'application/json, text/event-stream',
};

async function rpc(method: string, params: unknown = {}, id = 1): Promise<Response> {
  return worker.fetch(
    new Request('https://example.com/mcp', {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
    })
  );
}

describe('worker fetch', () => {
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

  test('tools/list: 공유 isolate 전역 상태를 바꾸는 manage_settings 제외 6개', async () => {
    const res = await rpc('tools/list');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { result: { tools: { name: string }[] } };
    expect(body.result.tools.map((t) => t.name)).toEqual(
      expect.arrayContaining(['analyze_saju', 'get_daily_fortune', 'get_fortune_by_period'])
    );
    expect(body.result.tools.map((t) => t.name)).not.toContain('manage_settings');
    expect(body.result.tools).toHaveLength(6);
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

  test('/mcp 외 경로는 404', async () => {
    const res = await worker.fetch(new Request('https://example.com/other'));
    expect(res.status).toBe(404);
  });

  test('/mcp GET 은 405', async () => {
    const res = await worker.fetch(new Request('https://example.com/mcp', { method: 'GET' }));
    expect(res.status).toBe(405);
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
