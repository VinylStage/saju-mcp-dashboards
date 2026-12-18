/**
 * Cloudflare Workers 진입점 (#49)
 * 무상태 Streamable HTTP MCP: 요청마다 서버·트랜스포트를 새로 만든다 (세션 없음, JSON 응답).
 */

import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import {
  CallToolRequestSchema,
  CallToolResultSchema,
  InitializeRequestSchema,
  JSONRPCMessageSchema,
  ListToolsRequestSchema,
  isJSONRPCErrorResponse,
  isJSONRPCRequest,
  isJSONRPCResultResponse,
} from '@modelcontextprotocol/sdk/types.js';
import { createMCPServer } from './core/server.js';
import { handleGetDailyFortune } from './tools/get_daily_fortune.js';

const MCP_PATH = '/mcp';

/**
 * isolate 안 요청들이 모듈 전역 상태(프로필·해석 설정)를 공유하므로, 그 상태를 바꾸는 도구는 막는다.
 */
const DISABLED_TOOLS = ['manage_settings'];

const WARM_UP_FORTUNE_ARGS = {
  birthDate: '2000-01-01',
  birthTime: '12:00',
  calendar: 'solar' as const,
  gender: 'male' as const,
  targetDate: '2000-01-02',
};

const WARM_UP_MESSAGES = [
  {
    jsonrpc: '2.0',
    id: 0,
    method: 'initialize',
    params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'warm-up', version: '0' } },
  },
  { jsonrpc: '2.0', id: 0, method: 'tools/list' },
  {
    jsonrpc: '2.0',
    id: 0,
    method: 'tools/call',
    params: { name: 'get_daily_fortune', arguments: WARM_UP_FORTUNE_ARGS },
  },
];

/**
 * 첫 요청 CPU를 줄이려고 요청 경로의 스키마 검증·서버 생성·운세 계산을 전역 스코프에서 한 번 돌린다.
 * 전역 스코프는 시작 한도(1초)를 따르고 요청당 CPU 한도(무료 10ms)와 별개다.
 * Workers 전역 스코프는 비동기 입출력·타이머·난수를 금지하므로 실제 요청 처리 대신 동기 단계만 돌린다.
 */
export function warmUp(): void {
  createMCPServer({ disabledTools: DISABLED_TOOLS });
  for (const message of WARM_UP_MESSAGES) {
    JSONRPCMessageSchema.parse(message);
    isJSONRPCRequest(message);
    isJSONRPCResultResponse(message);
    isJSONRPCErrorResponse(message);
  }
  InitializeRequestSchema.parse(WARM_UP_MESSAGES[0]);
  ListToolsRequestSchema.parse(WARM_UP_MESSAGES[1]);
  CallToolRequestSchema.parse(WARM_UP_MESSAGES[2]);
  const text = handleGetDailyFortune(WARM_UP_FORTUNE_ARGS);
  CallToolResultSchema.parse({ content: [{ type: 'text', text }] });
}

warmUp();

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
