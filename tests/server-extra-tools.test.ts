/**
 * createMCPServer extraTools (#53): 배포 환경별 도구(사용자 프로필 등) 추가
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createMCPServer } from '../src/core/server.js';

async function connect(options: Parameters<typeof createMCPServer>[0]): Promise<Client> {
  const server = createMCPServer(options);
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 't', version: '0' });
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}

const ECHO = {
  definition: { name: 'echo_me', description: '테스트', inputSchema: { type: 'object' as const, properties: {} } },
  handle: async (args: unknown) => `echo:${JSON.stringify(args)}`,
};

describe('extraTools', () => {
  test('목록에 추가되고 호출은 그 핸들러로 간다', async () => {
    const client = await connect({ extraTools: [ECHO] });
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toContain('echo_me');
    const res = await client.callTool({ name: 'echo_me', arguments: { a: 1 } });
    expect((res.content as { text: string }[])[0]?.text).toBe('echo:{"a":1}');
  });

  test('핸들러 오류는 isError로 돌려준다', async () => {
    const client = await connect({
      extraTools: [{ ...ECHO, handle: async () => { throw new Error('실패함'); } }],
    });
    const res = await client.callTool({ name: 'echo_me', arguments: {} });
    expect(res.isError).toBe(true);
    expect((res.content as { text: string }[])[0]?.text).toContain('실패함');
  });
});
