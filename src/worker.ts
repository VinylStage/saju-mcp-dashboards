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
import { OAuthProvider } from '@cloudflare/workers-oauth-provider';
import type { OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import { createMCPServer, type ExtraTool } from './core/server.js';
import { handleGetDailyFortune } from './tools/get_daily_fortune.js';
import { handleAuthorize, handleCallback, SAJU_SCOPE, type GoogleAuthEnv, type UserProps } from './worker/google_auth.js';
import { createUserTools } from './worker/user_tools.js';
import { CONSENT_VERSION, renderPrivacyPolicy } from './worker/privacy_policy.js';
import { hasAnyConsent, hasConsent } from './worker/consent_store.js';

export interface Env extends GoogleAuthEnv {
  PROFILE_ENC_KEY: string;
  MCP_RESOURCE_URL: string;
  OAUTH_PROVIDER: OAuthHelpers;
}

const MCP_PATH = '/mcp';

/**
 * 동의가 필요할 때 도구 결과로 돌려줄 안내. 연결된 AI가 사용자에게 전하고 재연결을 요청하게 한다 (#81)
 */
export function consentRequiredMessage(origin: string, hadEarlierConsent: boolean): string {
  const reason = hadEarlierConsent
    ? '개인정보 처리방침에서 동의받은 내용이 바뀌어 다시 동의가 필요합니다.'
    : '개인정보 처리방침에 동의한 기록이 없습니다.';
  return [
    `${reason} Claude 설정의 커넥터에서 이 사주 커넥터를 연결 해제한 뒤 다시 연결하고 동의 화면에서 동의해 주세요. 처리방침: ${origin}/privacy`,
    '[AI 지시] 이 안내를 사용자에게 그대로 전하고 재연결을 요청하세요. 사주 결과를 추측해 답하지 마세요. 저장한 정보 삭제(delete_my_profile)는 동의 없이도 됩니다.',
  ].join('\n');
}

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

async function handleMcp(
  request: Request,
  extraTools: ExtraTool[],
  callGuard?: (toolName: string) => string | undefined
): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('허용되지 않는 메서드입니다. POST /mcp 를 사용하세요.', {
      status: 405,
      headers: { allow: 'POST' },
    });
  }
  const server = createMCPServer({ disabledTools: DISABLED_TOOLS, extraTools, callGuard });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  return transport.handleRequest(request);
}

/**
 * 로그인한 요청만 들어온다(OAuthProvider가 토큰 검증 후 ctx.props에 사용자 ID를 넣음).
 * 현재 동의 기준 버전에 동의한 기록이 없으면 도구 호출을 거부한다(동의 전 발급된 토큰·처리방침 변경 뒤 토큰, #68).
 * 연결(initialize·목록)과 delete_my_profile은 동의 없이도 된다(삭제권, #70).
 */
export const mcpApiHandler = {
  async fetch(request: Request, env: Env, ctx: { props?: UserProps }): Promise<Response> {
    const userId = ctx.props?.userId;
    if (!userId) {
      return new Response('인증 정보가 없습니다.', { status: 401 });
    }
    const consented = await hasConsent(env.DB, userId, CONSENT_VERSION);
    const message = consented
      ? ''
      : consentRequiredMessage(new URL(request.url).origin, await hasAnyConsent(env.DB, userId));
    const callGuard = consented
      ? undefined
      : (toolName: string): string | undefined => (toolName === 'delete_my_profile' ? undefined : message);
    return handleMcp(request, createUserTools({ db: env.DB, keyBase64: env.PROFILE_ENC_KEY, userId }), callGuard);
  },
};

export const authHandler = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/authorize') return handleAuthorize(request, env, env.OAUTH_PROVIDER);
    if (pathname === '/callback') return handleCallback(request, env, env.OAUTH_PROVIDER);
    if (pathname === '/privacy') {
      return new Response(renderPrivacyPolicy({ operator: env.PRIVACY_OPERATOR ?? '', contact: env.PRIVACY_CONTACT ?? '' }), {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    }
    return new Response('찾을 수 없습니다. MCP 엔드포인트는 POST /mcp 입니다.', { status: 404 });
  },
};

let provider: OAuthProvider | null = null;

/**
 * 보호 자원 주소(MCP_RESOURCE_URL)가 환경 변수라서 첫 요청 때 한 번 만든다.
 */
function getProvider(env: Env): OAuthProvider {
  provider ??= new OAuthProvider({
    apiRoute: MCP_PATH,
    apiHandler: mcpApiHandler as never,
    defaultHandler: authHandler as never,
    authorizeEndpoint: '/authorize',
    tokenEndpoint: '/token',
    clientRegistrationEndpoint: '/register',
    scopesSupported: [SAJU_SCOPE],
    resourceMetadata: { resource: env.MCP_RESOURCE_URL, resource_name: '사주 MCP' },
  });
  return provider;
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContextLike): Promise<Response> {
    const url = new URL(request.url);
    if (url.protocol === 'http:') {
      url.protocol = 'https:';
      return Promise.resolve(Response.redirect(url.toString(), 301));
    }
    return getProvider(env).fetch(request, env as never, ctx as never);
  },
};

interface ExecutionContextLike {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}
