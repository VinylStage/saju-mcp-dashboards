/**
 * 로그인한 사용자 전용 도구 (#53)
 * 프로필은 사용자별로 암호화해 D1에 두고, 모닝브리핑은 저장된 프로필로 그날 운세를 계산한다.
 */

import type { ExtraTool } from '../core/server.js';
import type { BirthProfile } from '../lib/profile.js';
import { handleGetDailyFortune } from '../tools/get_daily_fortune.js';
import { deleteConsents } from './consent_store.js';
import { deleteUserProfile, loadUserProfile, saveUserProfile, type D1Like } from './profile_store.js';

export interface UserToolContext {
  db: D1Like;
  keyBase64: string;
  userId: string;
}

const EMPTY_INPUT = { type: 'object' as const, properties: {} };

export function seoulToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(now);
}

function pickProfile(args: Record<string, unknown>): BirthProfile {
  const profile: Record<string, unknown> = {};
  for (const key of ['name', 'birthDate', 'birthTime', 'birthCity', 'calendar', 'isLeapMonth', 'gender']) {
    if (args[key] !== undefined) profile[key] = args[key];
  }
  return profile as unknown as BirthProfile;
}

export function createUserTools(ctx: UserToolContext): ExtraTool[] {
  const { db, keyBase64, userId } = ctx;

  return [
    {
      definition: {
        name: 'save_my_profile',
        description:
          '내 출생 정보를 저장(암호화). 이후 get_morning_brief가 이 정보로 계산한다. 저장 전 사용자에게 저장 동의를 받을 것.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: '부를 이름(선택)' },
            birthDate: { type: 'string', description: 'YYYY-MM-DD' },
            birthTime: { type: 'string', description: 'HH:mm' },
            birthCity: { type: 'string', description: '출생 시군구(선택, 기본 서울)' },
            calendar: { type: 'string', enum: ['solar', 'lunar'], default: 'solar' },
            isLeapMonth: { type: 'boolean', default: false },
            gender: { type: 'string', enum: ['male', 'female'] },
          },
          required: ['birthDate', 'birthTime', 'gender'],
        },
      },
      handle: async (args) => {
        await saveUserProfile(db, keyBase64, userId, pickProfile((args ?? {}) as Record<string, unknown>));
        return JSON.stringify({ saved: true });
      },
    },
    {
      definition: { name: 'get_my_profile', description: '내가 저장한 출생 정보 조회. 없으면 profile null.', inputSchema: EMPTY_INPUT },
      handle: async () => JSON.stringify({ profile: await loadUserProfile(db, keyBase64, userId) }),
    },
    {
      definition: {
        name: 'delete_my_profile',
        description: '내 출생 정보와 처리방침 동의 기록을 삭제. 백업에는 최대 30일 남은 뒤 자동 삭제된다. 삭제 뒤 다시 쓰려면 커넥터를 다시 연결해 동의해야 한다.',
        inputSchema: EMPTY_INPUT,
      },
      handle: async () => {
        const deleted = await deleteUserProfile(db, userId);
        await deleteConsents(db, userId);
        return JSON.stringify({ deleted });
      },
    },
    {
      definition: {
        name: 'get_morning_brief',
        description:
          '아침 브리핑용 오늘의 운세. 저장된 내 프로필로 계산한다. context에 오늘 일정·상황을 넣으면 함께 돌려주니, 그 일정에 맞춰 2~3문장으로 조언할 것. 운세는 참고용임을 밝힐 것.',
        inputSchema: {
          type: 'object',
          properties: {
            date: { type: 'string', description: 'YYYY-MM-DD, 생략 시 서울 기준 오늘' },
            context: { type: 'string', description: '오늘 일정·상황(선택)' },
          },
        },
      },
      handle: async (args) => {
        const { date, context } = (args ?? {}) as { date?: string; context?: string };
        const profile = await loadUserProfile(db, keyBase64, userId);
        if (!profile) {
          throw new Error('저장된 프로필이 없습니다. 먼저 save_my_profile로 출생 정보를 저장하세요.');
        }
        const targetDate = date ?? seoulToday();
        const { name: _name, ...birth } = profile;
        const fortune = JSON.parse(handleGetDailyFortune({ ...birth, targetDate })) as unknown;
        return JSON.stringify({ date: targetDate, context: context ?? null, fortune });
      },
    },
  ];
}
