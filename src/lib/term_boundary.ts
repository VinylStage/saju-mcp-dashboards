/**
 * 절입(節入) 경계 공용 함수 — 연주·월주·절입일 판정의 단일 진입점
 * - 세운: 입춘 절입 instant에 교체
 * - 월운: 12절 각 절입 instant에 교체
 * 절입 시각은 solar_terms 테이블(astronomy-engine 생성, 초 단위 절대 시각)을 사용한다.
 */

import { formatInTimeZone } from 'date-fns-tz';
import type { Pillar, SolarTerm } from '../types/index.js';
import { getHeavenlyStemByIndex } from '../data/heavenly_stems.js';
import { getEarthlyBranchByIndex } from '../data/earthly_branches.js';
import { SOLAR_TERMS_JIE, getPreviousJieSolarTermByInstant, getSolarTermsForYear } from '../data/solar_terms.js';

const SEOUL_TZ = 'Asia/Seoul';

/** 월지 순서(인월=0): 입춘, 경칩, 청명, 입하, 망종, 소서, 입추, 백로, 한로, 입동, 대설, 소한 */
const JIE_MONTH_ORDER: SolarTerm[] = [
  '입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설', '소한',
];

export interface TermTransition {
  name: SolarTerm;
  instantKst: string;
}

function toPillar(stemIndex: number, branchIndex: number): Pillar {
  const stem = getHeavenlyStemByIndex(stemIndex);
  const branch = getEarthlyBranchByIndex(branchIndex);
  return {
    stem: stem.korean,
    branch: branch.korean,
    stemElement: stem.element,
    branchElement: branch.element,
    yinYang: stem.yinYang,
  };
}

/** instant가 속한 사주 연도(입춘 기준). 서버 타임존과 무관하게 Asia/Seoul 달력 연도를 쓴다. */
export function getSajuYearAt(instant: Date): number {
  const kstYear = parseInt(formatInTimeZone(instant, SEOUL_TZ, 'yyyy'), 10);
  const ipchun = getSolarTermsForYear(kstYear).find((t) => t.term === '입춘');
  if (ipchun && instant.getTime() < ipchun.timestamp) {
    return kstYear - 1;
  }
  return kstYear;
}

/** 연주: 입춘 절입 instant 기준 */
export function getYearPillarAt(instant: Date): Pillar {
  const sajuYear = getSajuYearAt(instant);
  return toPillar(((sajuYear - 4) % 10 + 10) % 10, ((sajuYear - 4) % 12 + 12) % 12);
}

/** 월지 인덱스(인월=0 … 소한=11): 직전 절(節) 절입 instant 기준 */
export function getMonthIndexAt(instant: Date): number {
  const prevJie = getPreviousJieSolarTermByInstant(instant);
  if (!prevJie) {
    // 테이블은 1900년 대한(1/20)부터 시작한다. 1900-01-01 ~ 1900-01-19의 소한·대설은 근사일(소한 1/6)로 판정한다.
    const [y, m, d] = formatInTimeZone(instant, SEOUL_TZ, 'yyyy-M-d').split('-').map(Number) as [number, number, number];
    if (y === 1900 && m === 1) {
      return d >= 6 ? 11 : 10;
    }
    throw new Error('절기 데이터 범위(1900-2200)를 벗어난 시각입니다.');
  }
  return JIE_MONTH_ORDER.indexOf(prevJie.term);
}

/** 월주: 12절 절입 instant 기준. 월간은 해당 시각의 연주(입춘 기준)로 정한다(오호둔). */
export function getMonthPillarAt(instant: Date, yearPillar: Pillar = getYearPillarAt(instant)): Pillar {
  const monthIndex = getMonthIndexAt(instant);
  const yearStemIndex = getHeavenlyStemIndexByKorean(yearPillar.stem);
  const stemIndex = ((yearStemIndex % 5) * 2 + 2 + monthIndex) % 10;
  const branchIndex = (monthIndex + 2) % 12;
  return toPillar(stemIndex, branchIndex);
}

function getHeavenlyStemIndexByKorean(stem: Pillar['stem']): number {
  return ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'].indexOf(stem);
}

/** 해당 KST 날짜(YYYY-MM-DD)에 12절 절입이 있으면 그 시각을 반환, 없으면 null */
export function getTermTransitionOn(dateYmd: string): TermTransition | null {
  const year = parseInt(dateYmd.slice(0, 4), 10);
  const candidates = [year - 1, year, year + 1].flatMap((y) => getSolarTermsForYear(y));
  for (const t of candidates) {
    if (!SOLAR_TERMS_JIE.includes(t.term)) continue;
    if (formatInTimeZone(new Date(t.timestamp), SEOUL_TZ, 'yyyy-MM-dd') === dateYmd) {
      return { name: t.term, instantKst: formatInTimeZone(new Date(t.timestamp), SEOUL_TZ, "yyyy-MM-dd'T'HH:mm:ssxxx") };
    }
  }
  return null;
}
