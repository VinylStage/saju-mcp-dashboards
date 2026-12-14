/**
 * 대운(大運) 계산 시스템
 * 10년 단위의 큰 흐름 운세 분석
 */

import type { SajuData, HeavenlyStem, EarthlyBranch, WuXing } from '../types/index.js';
import { getHeavenlyStemByIndex } from '../data/heavenly_stems.js';
import { getEarthlyBranchByIndex } from '../data/earthly_branches.js';
import { SOLAR_TERMS, getNextJieSolarTermByInstant, getPreviousJieSolarTermByInstant } from '../data/solar_terms.js';
import type { SolarTermComplete } from '../data/solar_terms.js';
import { daeUnCache, generateDaeUnCacheKey } from './performance_cache.js';
import { getBirthInstantsForSaju } from '../utils/date.js';
import { formatInTimeZone } from 'date-fns-tz';

export interface DaeUnPeriod {
  startAge: number;
  endAge: number;
  stem: HeavenlyStem;
  branch: EarthlyBranch;
  stemElement: WuXing;
  branchElement: WuXing;
  pillarIndex: number; // 몇 번째 대운인지 (0부터 시작)
  startDate: string; // 대운 시작 일자 (KST, YYYY-MM-DD). 입운일(출생+대운수 달력 가산) + 10년×n
}

/**
 * 대운 계산 메인 함수 (캐싱 적용)
 */
export function calculateDaeUn(
  sajuData: SajuData,
  lifespan: number = 120
): DaeUnPeriod[] {
  // 캐시 체크
  const cacheKey = generateDaeUnCacheKey(
    sajuData.birthDate,
    sajuData.birthTime,
    sajuData.birthOptions
      ? `${sajuData.birthCity}|${JSON.stringify(sajuData.birthOptions)}`
      : sajuData.birthCity,
    sajuData.year.stem,
    sajuData.month.stem,
    sajuData.gender
  );
  const cached = daeUnCache.get(cacheKey);
  if (cached) {
    return cached as DaeUnPeriod[];
  }

  const daeUnPeriods: DaeUnPeriod[] = [];

  // 1. 대운 시작 나이 계산 (간단화: 남자 양년생/여자 음년생은 순행, 그 외는 역행)
  const { startAge, entry } = calculateDaeUnStart(sajuData);

  // 2. 대운 순행/역행 결정
  const isForward = isDaeUnForward(sajuData);

  // 3. 월주 기준으로 대운 계산
  const monthStemIndex = getHeavenlyStemIndex(sajuData.month.stem);
  const monthBranchIndex = getEarthlyBranchIndex(sajuData.month.branch);

  // 최대 12개 대운 (120세까지)
  const maxPeriods = Math.ceil((lifespan - startAge) / 10);

  for (let i = 0; i < maxPeriods; i++) {
    let stemIndex: number;
    let branchIndex: number;

    if (isForward) {
      // 순행: 월주에서 순방향
      stemIndex = (monthStemIndex + i + 1) % 10;
      branchIndex = (monthBranchIndex + i + 1) % 12;
    } else {
      // 역행: 월주에서 역방향
      stemIndex = (monthStemIndex - i - 1 + 10) % 10;
      branchIndex = (monthBranchIndex - i - 1 + 12) % 12;
    }

    const stem = getHeavenlyStemByIndex(stemIndex);
    const branch = getEarthlyBranchByIndex(branchIndex);

    daeUnPeriods.push({
      startAge: startAge + i * 10,
      endAge: startAge + (i + 1) * 10 - 1,
      stem: stem.korean,
      branch: branch.korean,
      stemElement: stem.element,
      branchElement: branch.element,
      pillarIndex: i,
      startDate: ymdToString(addYmd(entry, i * 10, 0, 0)),
    });
  }

  // 캐시에 저장
  daeUnCache.set(cacheKey, daeUnPeriods);

  return daeUnPeriods;
}

/**
 * 특정 나이의 대운 조회
 */
export function getDaeUnAtAge(
  sajuData: SajuData,
  age: number
): DaeUnPeriod | null {
  const daeUnPeriods = calculateDaeUn(sajuData);

  for (const period of daeUnPeriods) {
    if (age >= period.startAge && age <= period.endAge) {
      return period;
    }
  }

  return null;
}

/**
 * 대운 시작 나이 계산 (만세력 기준 - 정통 계산법)
 * 
 * 만세력 전통 공식:
 * - 3일 = 1년 (12개월)
 * - 1일 = 4개월
 * - 1시진(2시간) = 10일
 * - 1시간 = 5일 = 20개월
 * 
 * 출처: 명리정종, 적천수 등 전통 명리서
 */
const MS_PER_DAY = 1000 * 60 * 60 * 24;

export type DaewoonPrecision = 'minute' | 'hour' | 'day';

interface Ymd {
  y: number;
  m: number;
  d: number;
}

interface DaewoonCore {
  direction: 'forward' | 'backward';
  referenceTerm: SolarTermComplete | null;
  elapsedMs: number;
  totalDays: number;
  number: { years: number; months: number; days: number };
  entry: Ymd;
}

function ymdToString({ y, m, d }: Ymd): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** 달력 가산: 년·월은 말일 보정, 일은 단순 가산 */
function addYmd({ y, m, d }: Ymd, years: number, months: number, days: number): Ymd {
  const total = y * 12 + (m - 1) + years * 12 + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const base = Date.UTC(ny, nm - 1, Math.min(d, daysInMonth(ny, nm)));
  const out = new Date(base + days * MS_PER_DAY);
  return { y: out.getUTCFullYear(), m: out.getUTCMonth() + 1, d: out.getUTCDate() };
}

/** 경과 시간 → 대운수(년·월·일). 3일=1년, 1일=4개월, 1시간=5일, 1분=2시간, 30일=1개월 정규화 */
function convertElapsedToDaewoonNumber(
  elapsedMs: number,
  precision: DaewoonPrecision
): { years: number; months: number; days: number } {
  const totalSec = Math.max(0, Math.floor(elapsedMs / 1000));
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const mi = Math.floor((totalSec % 3600) / 60);

  let years = Math.floor(d / 3);
  let months = (d % 3) * 4;
  let days = 0;
  if (precision !== 'day') {
    days += h * 5;
  }
  if (precision === 'minute') {
    days += Math.floor((mi * 2) / 24);
  }
  months += Math.floor(days / 30);
  days %= 30;
  years += Math.floor(months / 12);
  months %= 12;
  return { years, months, days };
}

function computeDaewoonCore(sajuData: SajuData, precision: DaewoonPrecision): DaewoonCore {
  const birth = getBirthInstantsForSaju(
    sajuData.solarBirthDate,
    sajuData.birthTime,
    sajuData.birthCity,
    sajuData.birthOptions
  ).termInstant;
  const direction = isDaeUnForward(sajuData) ? 'forward' : 'backward';
  const referenceTerm =
    direction === 'forward' ? getNextJieSolarTermByInstant(birth) : getPreviousJieSolarTermByInstant(birth);
  const elapsedMs = referenceTerm
    ? Math.abs(new Date(referenceTerm.datetime).getTime() - birth.getTime())
    : 15 * MS_PER_DAY;
  const number = convertElapsedToDaewoonNumber(elapsedMs, precision);
  const [by, bm, bd] = formatInTimeZone(birth, 'Asia/Seoul', 'yyyy-MM-dd').split('-').map(Number) as [number, number, number];
  const entry = addYmd({ y: by, m: bm, d: bd }, number.years, number.months, number.days);
  return { direction, referenceTerm, elapsedMs, totalDays: elapsedMs / MS_PER_DAY, number, entry };
}

/**
 * 대운 시작: startAge(3일=1년 내림, 기존 규칙)와 입운일
 */
function calculateDaeUnStart(sajuData: SajuData): { startAge: number; entry: Ymd } {
  const core = computeDaewoonCore(sajuData, 'minute');
  return {
    startAge: daeUnStartAgeFromThreeDayRule(core.totalDays),
    entry: core.entry,
  };
}

export interface DaewoonPeriodPrecise {
  index: number;
  ganzhi: string;
  ganzhiHanja: string;
  startDate: string;
  startAgeInternational: number;
  startAgeKorean: number;
}

export interface DaewoonPrecise {
  direction: 'forward' | 'backward';
  referenceTerm: { name: string; nameHanja: string; instantKst: string };
  elapsed: { days: number; hours: number; minutes: number; seconds: number };
  daewoonNumber: { years: number; months: number; days: number; precision: DaewoonPrecision };
  entryDate: string;
  periods: DaewoonPeriodPrecise[];
  warnings: string[];
}

function koreanStandardTimeWarnings(birthDate: string): string[] {
  const year = parseInt(birthDate.slice(0, 4), 10);
  const out: string[] = [];
  if (year >= 1954 && year <= 1961) {
    out.push('1954~1961년은 한국 표준시가 UTC+8:30이던 시기입니다. 출생 시각 해석을 확인하세요.');
  }
  if ((year >= 1948 && year <= 1960) || (year >= 1987 && year <= 1988)) {
    out.push('서머타임 시행 구간(1948~1960 일부, 1987~1988)입니다. 입력 시각이 시계 표기인지 확인하세요.');
  }
  return out;
}

/**
 * 대운 정밀 계산 (spec v1 §2.3~2.6)
 * 입운일 = 출생 instant + 대운수(달력 가산), n번째 대운 = 입운일 + 10×(n-1)년
 */
export function calculateDaeUnPrecise(
  sajuData: SajuData,
  precision: DaewoonPrecision = 'minute',
  limit: number = 10
): DaewoonPrecise {
  const core = computeDaewoonCore(sajuData, precision);
  const periods = calculateDaeUn(sajuData).slice(0, limit);
  const [by, bm, bd] = sajuData.solarBirthDate.split('-').map(Number) as [number, number, number];
  const totalSec = Math.floor(core.elapsedMs / 1000);
  const term = core.referenceTerm;
  const termData = SOLAR_TERMS.find((t) => t.name === term?.term);

  return {
    direction: core.direction,
    referenceTerm: {
      name: term?.term ?? '',
      nameHanja: termData?.hanja ?? '',
      instantKst: term
        ? formatInTimeZone(new Date(term.datetime), 'Asia/Seoul', "yyyy-MM-dd'T'HH:mm:ssxxx")
        : '',
    },
    elapsed: {
      days: Math.floor(totalSec / 86400),
      hours: Math.floor((totalSec % 86400) / 3600),
      minutes: Math.floor((totalSec % 3600) / 60),
      seconds: totalSec % 60,
    },
    daewoonNumber: { ...core.number, precision },
    entryDate: ymdToString(core.entry),
    periods: periods.map((p, i) => {
      const start = addYmd(core.entry, i * 10, 0, 0);
      const stemData = getHeavenlyStemByIndex(getHeavenlyStemIndex(p.stem));
      const branchData = getEarthlyBranchByIndex(getEarthlyBranchIndex(p.branch));
      const international =
        start.y - by - (start.m < bm || (start.m === bm && start.d < bd) ? 1 : 0);
      return {
        index: i + 1,
        ganzhi: `${p.stem}${p.branch}`,
        ganzhiHanja: `${stemData.hanja}${branchData.hanja}`,
        startDate: ymdToString(start),
        startAgeInternational: international,
        startAgeKorean: start.y - by + 1,
      };
    }),
    warnings: koreanStandardTimeWarnings(sajuData.solarBirthDate),
  };
}

/** 전통 3일 = 1년: 경과 일(소수 포함)을 3으로 나눈 몫(내림), 0~10세로 제한 */
function daeUnStartAgeFromThreeDayRule(totalDays: number): number {
  const years = Math.floor(totalDays / 3);
  return Math.max(0, Math.min(10, years));
}

/**
 * 대운 순행/역행 결정
 * - 양남음녀: 순행
 * - 음남양녀: 역행
 */
function isDaeUnForward(sajuData: SajuData): boolean {
  const yearStemYinYang = sajuData.year.yinYang;
  const gender = sajuData.gender;

  // 양년생 남자 또는 음년생 여자 → 순행
  if (
    (yearStemYinYang === '양' && gender === 'male') ||
    (yearStemYinYang === '음' && gender === 'female')
  ) {
    return true;
  }

  // 음년생 남자 또는 양년생 여자 → 역행
  return false;
}

/**
 * 천간 인덱스 찾기
 */
function getHeavenlyStemIndex(stem: HeavenlyStem): number {
  const stems: HeavenlyStem[] = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  return stems.indexOf(stem);
}

/**
 * 지지 인덱스 찾기
 */
function getEarthlyBranchIndex(branch: EarthlyBranch): number {
  const branches: EarthlyBranch[] = [
    '자',
    '축',
    '인',
    '묘',
    '진',
    '사',
    '오',
    '미',
    '신',
    '유',
    '술',
    '해',
  ];
  return branches.indexOf(branch);
}

/**
 * 대운 포맷팅
 */
export function formatDaeUn(daeUn: DaeUnPeriod): string {
  return `${daeUn.startAge}-${daeUn.endAge}세 (${daeUn.startDate}~): ${daeUn.stem}${daeUn.branch} (${daeUn.stemElement}/${daeUn.branchElement})`;
}

/**
 * 대운 목록 포맷팅
 */
export function formatDaeUnList(daeUnPeriods: DaeUnPeriod[], limit: number = 10): string {
  return daeUnPeriods
    .slice(0, limit)
    .map((period) => formatDaeUn(period))
    .join('\n');
}
