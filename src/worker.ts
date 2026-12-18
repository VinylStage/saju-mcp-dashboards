/**
 * Cloudflare Workers 진입점 (#49)
 * 무상태 Streamable HTTP MCP: 요청마다 서버·트랜스포트를 새로 만든다 (세션 없음, JSON 응답).
 */

import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createMCPServer } from './core/server.js';

const MCP_PATH = '/mcp';

/**
 * isolate 안 요청들이 모듈 전역 상태(프로필·해석 설정)를 공유하므로, 그 상태를 바꾸는 도구는 막는다.
 */
const DISABLED_TOOLS = ['manage_settings'];

async function handleMcp(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('허용되지 않는 메서드입니다. POST /mcp 를 사용하세요.', {
      status: 405,
      headers: { allow: 'POST' },
    });
  }
  const server = createMCPServer({ disabledTools: DISABLED_TOOLS });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  return transport.handleRequest(request);
}

export default {
  async fetch(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === MCP_PATH) {
      return handleMcp(request);
    }
    return new Response('찾을 수 없습니다. MCP 엔드포인트는 POST /mcp 입니다.', { status: 404 });
  },
};
