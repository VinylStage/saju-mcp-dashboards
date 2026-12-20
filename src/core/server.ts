/**
 * MCP 서버 핵심 로직
 * Core Server Logic
 *
 * PRD Priority 2.1: 관심사 분리 강화
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type CallToolRequest,
  type ListToolsRequest,
  type Tool,
} from '@modelcontextprotocol/sdk/types.js';

import { TOOL_DEFINITIONS, AVAILABLE_TOOLS, getToolSchema } from './tool-definitions.js';
import { handleToolCall } from './tool-handler.js';

/**
 * 서버 설정 옵션
 */
export interface ServerOptions {
  /**
   * 지연 로딩 모드
   * - false: 시작 시 모든 도구 스키마 로드 (기본값)
   * - true: Tool Discovery 요청 시에만 스키마 로드
   */
  lazyLoadSchemas?: boolean;

  /**
   * 노출하지 않을 도구 이름 (목록에서 빼고 호출도 거부)
   */
  disabledTools?: string[];

  /**
   * 배포 환경별로 더하는 도구 (예: Workers의 사용자 프로필 도구)
   */
  extraTools?: ExtraTool[];

  /**
   * 도구 호출 전 확인. 문자열을 돌려주면 그 메시지로 호출을 거부한다 (예: 처리방침 동의 없음)
   */
  callGuard?: (toolName: string) => string | undefined;
}

export interface ExtraTool {
  definition: Tool;
  handle(args: unknown): Promise<string>;
}

/**
 * MCP 서버 인스턴스 생성
 */
export function createMCPServer(options: ServerOptions = {}): Server {
  const { lazyLoadSchemas = false, disabledTools = [], extraTools = [], callGuard } = options;
  const isEnabled = (name: string): boolean => !disabledTools.includes(name);
  const server = new Server(
    {
      name: 'saju-mcp',
      version: '2.0.1', // x-release-please-version
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // 도구 목록 핸들러 등록
  server.setRequestHandler(ListToolsRequestSchema, async (_request: ListToolsRequest) => {
    if (lazyLoadSchemas) {
      // 지연 로딩: 요청 시 스키마 생성
      const tools = AVAILABLE_TOOLS.filter(isEnabled).map((name) => getToolSchema(name)!);
      return { tools: [...tools, ...extraTools.map((t) => t.definition)] };
    } else {
      // 즉시 로딩: 미리 생성된 스키마 사용
      return {
        tools: [...TOOL_DEFINITIONS.filter((tool) => isEnabled(tool.name)), ...extraTools.map((t) => t.definition)],
      };
    }
  });

  // 도구 호출 핸들러 등록
  server.setRequestHandler(CallToolRequestSchema, async (request: CallToolRequest) => {
    try {
      if (!isEnabled(request.params.name)) {
        throw new Error(`이 서버에서 사용할 수 없는 도구입니다: ${request.params.name}`);
      }
      const blocked = callGuard?.(request.params.name);
      if (blocked) throw new Error(blocked);
      const extra = extraTools.find((t) => t.definition.name === request.params.name);
      const result = extra
        ? await extra.handle(request.params.arguments)
        : await handleToolCall(request.params.name, request.params.arguments);
      return {
        content: [
          {
            type: 'text' as const,
            text: result,
          },
        ],
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              error: true,
              message: errorMessage,
            }),
          },
        ],
        isError: true,
      };
    }
  });

  return server;
}
