/**
 * spec v1 (절기 기준 대운·세운·월운 정밀화) 검증 벡터 T1~T5
 */
import { calculateSaju } from '../src/lib/saju.js';
import { calculateDaeUnPrecise } from '../src/lib/dae_un.js';
import { getYearPillarAt, getMonthPillarAt, getTermTransitionOn } from '../src/lib/term_boundary.js';
import { handleGetDaeUn } from '../src/tools/get_dae_un.js';
import { getSolarTermsForYear } from '../src/data/solar_terms.js';
import { analyzeWolUn } from '../src/lib/wol_un.js';
import { getDailyFortune } from '../src/lib/fortune.js';

const gz = (p: { stem: string; branch: string }) => `${p.stem}${p.branch}`;
const kst = (s: string) => new Date(`${s}+09:00`);

describe('T1 순행(양남) 1998-06-09 10:30 male 서울', () => {
  const saju = calculateSaju('1998-06-09', '10:30', 'solar', false, 'male', '서울');
  const r = calculateDaeUnPrecise(saju);

  test('원국', () => {
    expect([gz(saju.year), gz(saju.month), gz(saju.day), gz(saju.hour)]).toEqual(['무인', '무오', '정해', '을사']);
  });

  test('기준절 소서, 경과 28일 6시간 0분, 대운수 9년 5개월 0일, 입운 2007-11-09', () => {
    expect(r.direction).toBe('forward');
    expect(r.referenceTerm.name).toBe('소서');
    expect(Math.abs(new Date(r.referenceTerm.instantKst).getTime() - kst('1998-07-07T16:30:25').getTime())).toBeLessThan(30_000);
    expect(r.elapsed).toMatchObject({ days: 28, hours: 6, minutes: 0 });
    expect(r.daewoonNumber).toEqual({ years: 9, months: 5, days: 0, precision: 'minute' });
    expect(r.entryDate).toBe('2007-11-09');
  });

  test('대운 시작일·간지·만 나이·세는 나이', () => {
    const rows = r.periods.slice(0, 5).map((p) => [p.index, p.ganzhi, p.startDate, p.startAgeInternational, p.startAgeKorean]);
    expect(rows).toEqual([
      [1, '기미', '2007-11-09', 9, 10],
      [2, '경신', '2017-11-09', 19, 20],
      [3, '신유', '2027-11-09', 29, 30],
      [4, '임술', '2037-11-09', 39, 40],
      [5, '계해', '2047-11-09', 49, 50],
    ]);
  });
});

describe('T2 역행(양녀) 같은 입력 female', () => {
  const saju = calculateSaju('1998-06-09', '10:30', 'solar', false, 'female', '서울');

  test('minute: 1년 0개월 21일, 입운 1999-06-30', () => {
    const r = calculateDaeUnPrecise(saju, 'minute');
    expect(r.direction).toBe('backward');
    expect(r.referenceTerm.name).toBe('망종');
    expect(r.elapsed).toMatchObject({ days: 3, hours: 4, minutes: 16 });
    expect(r.daewoonNumber).toEqual({ years: 1, months: 0, days: 21, precision: 'minute' });
    expect(r.entryDate).toBe('1999-06-30');
    expect(r.periods.slice(0, 5).map((p) => p.ganzhi)).toEqual(['정사', '병진', '을묘', '갑인', '계축']);
  });

  test('hour: 1년 0개월 20일, 입운 1999-06-29', () => {
    const r = calculateDaeUnPrecise(saju, 'hour');
    expect(r.daewoonNumber).toEqual({ years: 1, months: 0, days: 20, precision: 'hour' });
    expect(r.entryDate).toBe('1999-06-29');
  });
});

describe('T3 UTC+8 절기표 미보정 회귀', () => {
  test('9년 4개월 25일 / 2007-11-03이 나오면 안 된다', () => {
    const saju = calculateSaju('1998-06-09', '10:30', 'solar', false, 'male', '서울');
    const r = calculateDaeUnPrecise(saju);
    expect(r.entryDate).not.toBe('2007-11-03');
    expect(r.daewoonNumber).not.toMatchObject({ years: 9, months: 4, days: 25 });
  });
});

describe('T4 세운·월운 경계', () => {
  const term = (year: number, name: string) => getSolarTermsForYear(year).find((t) => t.term === name)!.timestamp;
  const around = (ms: number) => [new Date(ms - 60_000), new Date(ms + 60_000)];

  test('2026 대설 11:52 己亥→庚子월', () => {
    const [b, a] = around(term(2026, '대설'));
    expect(gz(getMonthPillarAt(b!))).toBe('기해');
    expect(gz(getMonthPillarAt(a!))).toBe('경자');
  });

  test('2027 소한 23:09 庚子→辛丑월', () => {
    const [b, a] = around(term(2026, '소한'));
    expect(gz(getMonthPillarAt(b!))).toBe('경자');
    expect(gz(getMonthPillarAt(a!))).toBe('신축');
  });

  test('2027 입춘 10:46 丙午년 辛丑월 → 丁未년 壬寅월', () => {
    const [b, a] = around(term(2027, '입춘'));
    expect(gz(getYearPillarAt(b!))).toBe('병오');
    expect(gz(getMonthPillarAt(b!))).toBe('신축');
    expect(gz(getYearPillarAt(a!))).toBe('정미');
    expect(gz(getMonthPillarAt(a!))).toBe('임인');
  });

  test('2027 경칩 04:39 壬寅→癸卯월', () => {
    const [b, a] = around(term(2027, '경칩'));
    expect(gz(getMonthPillarAt(b!))).toBe('임인');
    expect(gz(getMonthPillarAt(a!))).toBe('계묘');
  });

  test('절입 시각은 스펙 값과 30초 이내', () => {
    const exp: Array<[number, string, string]> = [
      [2026, '대설', '2026-12-07T11:52:32'],
      [2026, '소한', '2027-01-05T23:09:58'],
      [2027, '입춘', '2027-02-04T10:46:18'],
      [2027, '경칩', '2027-03-06T04:39:33'],
    ];
    for (const [y, n, s] of exp) {
      expect(Math.abs(term(y, n) - kst(s).getTime())).toBeLessThan(30_000);
    }
  });

  test('termTransition: 2027-01-05는 소한 절입, 평일은 null', () => {
    const t = getTermTransitionOn('2027-01-05');
    expect(t?.name).toBe('소한');
    expect(t?.instantKst.startsWith('2027-01-05T23:')).toBe(true);
    expect(getTermTransitionOn('2027-01-06')).toBeNull();
  });

  test('1월 1일~입춘 직전은 전년 간지', () => {
    expect(gz(getYearPillarAt(kst('2027-01-15T12:00:00')))).toBe('병오');
    expect(gz(getYearPillarAt(kst('2027-02-04T12:00:00')))).toBe('정미');
  });
});

describe('T5 경도 보정 독립성', () => {
  test('진태양시 보정 유무와 무관하게 시주 乙巳, 대운수·입운일 동일', () => {
    const corrected = calculateSaju('1998-06-09', '10:30', 'solar', false, 'male', '서울');
    const plain = calculateSaju('1998-06-09', '10:30', 'solar', false, 'male', '서울', { longitude: 135 });
    expect(gz(corrected.hour)).toBe('을사');
    expect(gz(plain.hour)).toBe('을사');
    const a = calculateDaeUnPrecise(corrected);
    const b = calculateDaeUnPrecise(plain);
    expect(a.entryDate).toBe(b.entryDate);
    expect(a.daewoonNumber).toEqual(b.daewoonNumber);
  });
});

describe('get_dae_un 응답 확장 (하위 호환)', () => {
  test('기존 목록 유지 + 정밀 계산 JSON 추가', () => {
    const out = handleGetDaeUn({ birthDate: '1998-06-09', birthTime: '10:30', birthCity: '서울', gender: 'male' });
    expect(out).toContain('## 전체 대운 목록');
    expect(out).toContain('2007-11-09');
    const json = out.split('```json')[1]!.split('```')[0]!;
    const parsed = JSON.parse(json);
    expect(parsed.entryDate).toBe('2007-11-09');
    expect(parsed.daewoonNumber.precision).toBe('minute');
  });

  test('daewoonPrecision 옵션이 응답에 반영', () => {
    const out = handleGetDaeUn({
      birthDate: '1998-06-09', birthTime: '10:30', birthCity: '서울', gender: 'female', daewoonPrecision: 'hour',
    });
    const parsed = JSON.parse(out.split('```json')[1]!.split('```')[0]!);
    expect(parsed.daewoonNumber).toEqual({ years: 1, months: 0, days: 20, precision: 'hour' });
  });
});

describe('월 단위·일 단위 도구가 같은 경계를 쓴다 (P2)', () => {
  const saju = calculateSaju('1998-06-09', '10:30', 'solar', false, 'male', '서울');

  test('월운 2026-12: 대설 절입~소한 절입, 庚子월', () => {
    const w = analyzeWolUn(saju, 2026, 12, '병');
    expect(`${w.stem}${w.branch}`).toBe('경자');
    expect(w.termStart.startsWith('2026-12-07 11:52')).toBe(true);
    expect(w.termEnd.startsWith('2027-01-05 23:')).toBe(true);
  });

  test('월운 2027-01: 소한 절입~입춘 절입, 辛丑월', () => {
    const w = analyzeWolUn(saju, 2027, 1, '정');
    expect(`${w.stem}${w.branch}`).toBe('신축');
    expect(w.termStart.startsWith('2027-01-05 23:')).toBe(true);
    expect(w.termEnd.startsWith('2027-02-04 10:46')).toBe(true);
  });

  test('일운: 절입일에 termTransition, 평일에는 없음', () => {
    const d = getDailyFortune(saju, '2027-01-05');
    expect(d.termTransition?.name).toBe('소한');
    expect(d.termTransition?.instantKst.startsWith('2027-01-05T23:')).toBe(true);
    expect(getDailyFortune(saju, '2027-01-06').termTransition).toBeUndefined();
  });
});
