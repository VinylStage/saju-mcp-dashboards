/**
 * get_dae_un 도구 핸들러
 * 대운(大運) 조회 기능
 */

import { calculateSaju } from '../lib/saju.js';
import {
  calculateDaeUn,
  calculateDaeUnPrecise,
  getDaeUnAtAge,
  formatDaeUnList,
  formatDaeUn,
  type DaewoonPrecision,
} from '../lib/dae_un.js';
import type { CalendarType, Gender } from '../types/index.js';
import { getManAgeForFortuneYear } from '../utils/date.js';
import { birthOptionsFromArgs, type BirthOptionArgs } from '../lib/birth_options.js';

export interface GetDaeUnArgs extends BirthOptionArgs {
  birthDate: string;
  birthTime: string;
  birthCity?: string;
  calendar?: CalendarType;
  isLeapMonth?: boolean;
  gender: Gender;
  /** 특정 만 나이의 대운 조회 (targetYear와 동시에 주면 targetYear 우선) */
  age?: number;
  /** 운이 들어오는 양력 연도 — 해당 연도 말 기준 만 나이로 대운 구간 조회 */
  targetYear?: number;
  limit?: number;
  /** 대운수 환산 정밀도: minute(기본) | hour | day */
  daewoonPrecision?: DaewoonPrecision;
}

export function handleGetDaeUn(args: GetDaeUnArgs): string {
  try {
    const {
      birthDate,
      birthTime,
      birthCity,
      calendar = 'solar',
      isLeapMonth = false,
      gender,
      age,
      targetYear,
      limit = 10,
      daewoonPrecision = 'minute',
    } = args;

    if (!['minute', 'hour', 'day'].includes(daewoonPrecision)) {
      throw new Error(`daewoonPrecision은 minute, hour, day 중 하나여야 합니다: ${daewoonPrecision}`);
    }

    // 1. 사주 계산
    const sajuData = calculateSaju(
    birthDate,
    birthTime,
    calendar,
    isLeapMonth,
    gender,
    birthCity,
    birthOptionsFromArgs(args)
  );

    // 2. 대운 계산
    const daeUnPeriods = calculateDaeUn(sajuData);

    let result = '';

    const resolvedAge =
      targetYear !== undefined
        ? getManAgeForFortuneYear(sajuData.solarBirthDate, targetYear)
        : age;

    // 3. 특정 만 나이(또는 운 연도 기준 만 나이)의 대운 조회
    if (resolvedAge !== undefined) {
      const currentDaeUn = getDaeUnAtAge(sajuData, resolvedAge);

      if (currentDaeUn) {
        const ageLabel =
          targetYear !== undefined
            ? `${targetYear}년 운 기준 만 ${resolvedAge}세`
            : `만 ${resolvedAge}세`;
        result += `## ${ageLabel} 대운\n\n`;
        result += formatDaeUn(currentDaeUn) + '\n\n';
        result += `### 대운 분석\n\n`;
        result += `- **천간**: ${currentDaeUn.stem} (${currentDaeUn.stemElement})\n`;
        result += `  - 상반기 5년(${currentDaeUn.startAge}-${currentDaeUn.startAge + 4}세)의 주요 운세 영향\n\n`;
        result += `- **지지**: ${currentDaeUn.branch} (${currentDaeUn.branchElement})\n`;
        result += `  - 하반기 5년(${currentDaeUn.startAge + 5}-${currentDaeUn.endAge}세)의 주요 운세 영향\n\n`;
      } else {
        result += `${resolvedAge}세(만 나이)에 해당하는 대운 정보를 찾을 수 없습니다.\n\n`;
      }
    }

    // 4. 전체 대운 목록
    result += `## 전체 대운 목록\n\n`;
    result += formatDaeUnList(daeUnPeriods, limit);

    // 5. 정밀 계산 (입운일·대운수·대운별 시작일)
    result += `\n\n## 대운 정밀 계산\n\n`;
    result += '```json\n' + JSON.stringify(calculateDaeUnPrecise(sajuData, daewoonPrecision, limit), null, 2) + '\n```';

    return result;
  } catch (error) {
    if (error instanceof Error) {
      return `오류가 발생했습니다: ${error.message}`;
    }
    return '알 수 없는 오류가 발생했습니다.';
  }
}
