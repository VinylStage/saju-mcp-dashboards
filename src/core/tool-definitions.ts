/**
 * MCP 도구 정의 - 지연 로딩 버전
 * 로컬 테이블 기반 (KASI API 제거)
 */

import type { Tool } from '@modelcontextprotocol/sdk/types.js';

/**
 * 도구 스키마 팩토리 함수들
 * 각 도구는 필요할 때만 스키마를 생성합니다
 */
const toolSchemaFactories: Record<string, () => Tool> = {
  analyze_saju: () => ({
    name: 'analyze_saju',
    description:
      '사주 분석 통합 (basic/fortune/yongsin/school_compare/yongsin_method). 출생 정보 생략 시 manage_settings로 저장한 프로필 사용. 프로필이 없고 이 대화에서 처음 조회할 때만 이름(한글)·한자(선택)·양력/음력·생년월일시·윤달(음력 시)·성별·태어난 시군구를 확인할 것. 대화형 상세 해석 문장은 docs/references/interpretation-guide.md의 6항목 구조를 따른다.',
    inputSchema: {
      type: 'object',
      properties: {
        birthDate: { type: 'string', description: 'YYYY-MM-DD' },
        birthTime: { type: 'string', description: 'HH:mm' },
        birthCity: {
          type: 'string',
          description:
            '출생 시군구(한글, longitude_table 키: 서울·부산·대구·제주 등). 호출 전 사용자에게 확인. 생략 시 서울 경도로 경도 보정',
        },
        calendar: { type: 'string', enum: ['solar', 'lunar'], default: 'solar' },
        isLeapMonth: { type: 'boolean', default: false },
        gender: { type: 'string', enum: ['male', 'female'] },
        birthLongitude: {
          type: 'number',
          description: '해외 출생 시 출생지 경도(동경 +, 서경 -). 지정 시 birthCity 경도 대신 사용. birthCity가 해외 주요 도시(뉴욕·런던·도쿄 등 OVERSEAS_CITIES)면 생략 가능',
        },
        birthTimezone: {
          type: 'string',
          description: '해외 출생 시 IANA 타임존(예: America/New_York). 당시 DST 자동 반영. 기본 Asia/Seoul',
        },
        ziHourMode: {
          type: 'string',
          enum: ['same-day', 'next-day'],
          description: '23시대 자시의 일주: same-day(당일, 기본) | next-day(다음 날)',
        },
        sinSalBasis: {
          type: 'string',
          enum: ['year', 'day', 'both'],
          description: '신살(도화·역마·화개) 기준 지지: year(연지) | day(일지) | both(둘 중 하나, 기본)',
        },
        analysisType: {
          type: 'string',
          enum: ['basic', 'fortune', 'yongsin', 'school_compare', 'yongsin_method'],
          description: 'basic:사주계산 | fortune:운세 | yongsin:용신 | school_compare:유파비교 | yongsin_method:용신방법론',
        },
        fortuneType: {
          type: 'string',
          enum: ['general', 'career', 'wealth', 'health', 'love'],
          description: 'fortune용 (general/career/wealth/health/love)',
        },
        schools: {
          type: 'array',
          items: { type: 'string', enum: ['ziping', 'dts', 'qtbj', 'modern', 'shensha'] },
          description: 'school_compare용',
        },
        method: {
          type: 'string',
          enum: ['strength', 'seasonal', 'mediation', 'disease'],
          description: 'yongsin_method용 (strength/seasonal/mediation/disease)',
        },
      },
      required: ['analysisType'],
    },
  }),

  check_compatibility: () => ({
    name: 'check_compatibility',
    description:
      '두 사람 궁합 분석. 각 사람마다 이름(한글)·한자(선택)·양력/음력·생년월일시·성별·출생 시군구를 호출 전에 확인할 것.',
    inputSchema: {
      type: 'object',
      properties: {
        person1: {
          type: 'object',
          properties: {
            birthDate: { type: 'string' },
            birthTime: { type: 'string' },
            birthCity: {
              type: 'string',
              description: '출생 시군구(서울·부산 등). 생략 시 서울 경도 보정',
            },
            calendar: { type: 'string', enum: ['solar', 'lunar'], default: 'solar' },
            isLeapMonth: { type: 'boolean', default: false },
            gender: { type: 'string', enum: ['male', 'female'] },
          },
          required: ['birthDate', 'birthTime', 'gender'],
        },
        person2: {
          type: 'object',
          properties: {
            birthDate: { type: 'string' },
            birthTime: { type: 'string' },
            birthCity: {
              type: 'string',
              description: '출생 시군구(서울·부산 등). 생략 시 서울 경도 보정',
            },
            calendar: { type: 'string', enum: ['solar', 'lunar'], default: 'solar' },
            isLeapMonth: { type: 'boolean', default: false },
            gender: { type: 'string', enum: ['male', 'female'] },
          },
          required: ['birthDate', 'birthTime', 'gender'],
        },
      },
      required: ['person1', 'person2'],
    },
  }),

  convert_calendar: () => ({
    name: 'convert_calendar',
    description: '양력↔음력 변환',
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'YYYY-MM-DD' },
        fromCalendar: { type: 'string', enum: ['solar', 'lunar'] },
        toCalendar: { type: 'string', enum: ['solar', 'lunar'] },
        isLeapMonth: { type: 'boolean', default: false },
      },
      required: ['date', 'fromCalendar', 'toCalendar'],
    },
  }),

  get_daily_fortune: () => ({
    name: 'get_daily_fortune',
    description:
      '일일 운세. 출생 정보 생략 시 manage_settings로 저장한 프로필 사용. 프로필이 없고 이 대화에서 처음 조회할 때만 이름(한글)·한자(선택)·양력/음력·생년월일시·성별·출생 시군구를 확인할 것.',
    inputSchema: {
      type: 'object',
      properties: {
        birthDate: { type: 'string' },
        birthTime: { type: 'string' },
        birthCity: {
          type: 'string',
          description: '출생 시군구(서울·부산 등). 생략 시 서울 경도 보정',
        },
        calendar: { type: 'string', enum: ['solar', 'lunar'], default: 'solar' },
        isLeapMonth: { type: 'boolean', default: false },
        gender: { type: 'string', enum: ['male', 'female'] },
        birthLongitude: {
          type: 'number',
          description: '해외 출생 시 출생지 경도(동경 +, 서경 -). 지정 시 birthCity 경도 대신 사용. birthCity가 해외 주요 도시(뉴욕·런던·도쿄 등 OVERSEAS_CITIES)면 생략 가능',
        },
        birthTimezone: {
          type: 'string',
          description: '해외 출생 시 IANA 타임존(예: America/New_York). 당시 DST 자동 반영. 기본 Asia/Seoul',
        },
        ziHourMode: {
          type: 'string',
          enum: ['same-day', 'next-day'],
          description: '23시대 자시의 일주: same-day(당일, 기본) | next-day(다음 날)',
        },
        sinSalBasis: {
          type: 'string',
          enum: ['year', 'day', 'both'],
          description: '신살(도화·역마·화개) 기준 지지: year(연지) | day(일지) | both(둘 중 하나, 기본)',
        },
        targetDate: { type: 'string', description: 'YYYY-MM-DD' },
      },
      required: ['targetDate'],
    },
  }),

  get_dae_un: () => ({
    name: 'get_dae_un',
    description:
      '10년 대운 (나이는 만 나이 기준, targetYear는 해당 양력 연도 말일 기준 만 나이로 구간 조회). 출생 정보 생략 시 manage_settings로 저장한 프로필 사용. 프로필이 없고 이 대화에서 처음 조회할 때만 이름(한글)·한자(선택)·양력/음력·생년월일시·성별·출생 시군구를 확인할 것.',
    inputSchema: {
      type: 'object',
      properties: {
        birthDate: { type: 'string' },
        birthTime: { type: 'string' },
        birthCity: {
          type: 'string',
          description: '출생 시군구(서울·부산 등). 생략 시 서울 경도 보정',
        },
        calendar: { type: 'string', enum: ['solar', 'lunar'], default: 'solar' },
        isLeapMonth: { type: 'boolean', default: false },
        gender: { type: 'string', enum: ['male', 'female'] },
        birthLongitude: {
          type: 'number',
          description: '해외 출생 시 출생지 경도(동경 +, 서경 -). 지정 시 birthCity 경도 대신 사용. birthCity가 해외 주요 도시(뉴욕·런던·도쿄 등 OVERSEAS_CITIES)면 생략 가능',
        },
        birthTimezone: {
          type: 'string',
          description: '해외 출생 시 IANA 타임존(예: America/New_York). 당시 DST 자동 반영. 기본 Asia/Seoul',
        },
        ziHourMode: {
          type: 'string',
          enum: ['same-day', 'next-day'],
          description: '23시대 자시의 일주: same-day(당일, 기본) | next-day(다음 날)',
        },
        sinSalBasis: {
          type: 'string',
          enum: ['year', 'day', 'both'],
          description: '신살(도화·역마·화개) 기준 지지: year(연지) | day(일지) | both(둘 중 하나, 기본)',
        },
        age: { type: 'number', description: '조회할 만 나이(선택). targetYear와 함께 주면 targetYear 우선' },
        targetYear: {
          type: 'number',
          description: '운이 들어오는 양력 연도(선택). 해당 연도 12/31 기준 만 나이로 대운 구간 매칭',
        },
        limit: { type: 'number', default: 10, description: '표시할 대운 개수 상한' },
        daewoonPrecision: {
          type: 'string',
          enum: ['minute', 'hour', 'day'],
          default: 'minute',
          description: '대운수 환산 정밀도: minute(기본, 분 단위까지 환산 후 일 단위 내림) | hour | day',
        },
      },
      required: [],
    },
  }),

  get_fortune_by_period: () => ({
    name: 'get_fortune_by_period',
    description:
      '시간대별 운세 (year/month/hour/multi-year). 출생 정보 생략 시 manage_settings로 저장한 프로필 사용. 프로필이 없고 이 대화에서 처음 조회할 때만 이름(한글)·한자(선택)·양력/음력·생년월일시·성별·출생 시군구를 확인할 것.',
    inputSchema: {
      type: 'object',
      properties: {
        birthDate: { type: 'string' },
        birthTime: { type: 'string' },
        birthCity: {
          type: 'string',
          description: '출생 시군구(서울·부산 등). 생략 시 서울 경도 보정',
        },
        calendar: { type: 'string', enum: ['solar', 'lunar'], default: 'solar' },
        isLeapMonth: { type: 'boolean', default: false },
        gender: { type: 'string', enum: ['male', 'female'] },
        birthLongitude: {
          type: 'number',
          description: '해외 출생 시 출생지 경도(동경 +, 서경 -). 지정 시 birthCity 경도 대신 사용. birthCity가 해외 주요 도시(뉴욕·런던·도쿄 등 OVERSEAS_CITIES)면 생략 가능',
        },
        birthTimezone: {
          type: 'string',
          description: '해외 출생 시 IANA 타임존(예: America/New_York). 당시 DST 자동 반영. 기본 Asia/Seoul',
        },
        ziHourMode: {
          type: 'string',
          enum: ['same-day', 'next-day'],
          description: '23시대 자시의 일주: same-day(당일, 기본) | next-day(다음 날)',
        },
        sinSalBasis: {
          type: 'string',
          enum: ['year', 'day', 'both'],
          description: '신살(도화·역마·화개) 기준 지지: year(연지) | day(일지) | both(둘 중 하나, 기본)',
        },
        periodType: {
          type: 'string',
          enum: ['year', 'month', 'hour', 'multi-year'],
          description: 'year:YYYY | month:YYYY-MM | hour:YYYY-MM-DD HH:mm | multi-year:연속',
        },
        target: { type: 'string', description: '기간 (periodType에 맞는 형식)' },
        count: { type: 'number', default: 5, description: 'multi-year용' },
      },
      required: ['periodType'],
    },
  }),

  manage_settings: () => ({
    name: 'manage_settings',
    description:
      '해석 설정(get/set) 및 기본 출생 프로필 관리(set_profile/get_profile/clear_profile). 프로필은 서버 프로세스 메모리에만 저장되며 재시작 시 사라짐',
    inputSchema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['get', 'set', 'set_profile', 'get_profile', 'clear_profile'] },
        profile: {
          type: 'object',
          description: 'set_profile용 기본 출생 프로필',
          properties: {
            name: { type: 'string' },
            birthDate: { type: 'string', description: 'YYYY-MM-DD' },
            birthTime: { type: 'string', description: 'HH:mm' },
            birthCity: { type: 'string' },
            calendar: { type: 'string', enum: ['solar', 'lunar'] },
            isLeapMonth: { type: 'boolean' },
            gender: { type: 'string', enum: ['male', 'female'] },
          },
          required: ['birthDate', 'birthTime', 'gender'],
        },
        preset: { type: 'string', enum: ['ziping', 'dts', 'qtbj', 'modern', 'shensha', 'balanced'] },
        custom: {
          type: 'object',
          properties: {
            ziping: { type: 'number', minimum: 0, maximum: 1 },
            dts: { type: 'number', minimum: 0, maximum: 1 },
            qtbj: { type: 'number', minimum: 0, maximum: 1 },
            modern: { type: 'number', minimum: 0, maximum: 1 },
            shensha: { type: 'number', minimum: 0, maximum: 1 },
          },
        },
      },
      required: ['action'],
    },
  }),
};

/**
 * 사용 가능한 도구 이름 목록
 */
export const AVAILABLE_TOOLS = Object.keys(toolSchemaFactories);

/**
 * 특정 도구의 스키마를 로드합니다
 */
export function getToolSchema(toolName: string): Tool | undefined {
  const factory = toolSchemaFactories[toolName];
  return factory ? factory() : undefined;
}

/**
 * 여러 도구의 스키마를 한 번에 로드합니다
 */
export function getToolSchemas(toolNames: string[]): Tool[] {
  return toolNames
    .map((name) => getToolSchema(name))
    .filter((schema): schema is Tool => schema !== undefined);
}

/**
 * 모든 도구 스키마를 로드합니다 (하위 호환성)
 * @deprecated 가능하면 getToolSchemas()를 사용하세요
 */
export function getAllToolDefinitions(): Tool[] {
  return AVAILABLE_TOOLS.map((name) => getToolSchema(name)!);
}

/**
 * 하위 호환성을 위한 전체 도구 정의
 * 지연 로딩을 사용하려면 getToolSchema() 또는 getToolSchemas()를 사용하세요
 */
export const TOOL_DEFINITIONS: Tool[] = getAllToolDefinitions();
