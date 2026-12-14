/**
 * Phase 2 B6: 해외 도시명 입력 / B7: 신살 기준 옵션
 */
import { calculateSaju } from '../src/lib/saju.js';
import { findSinSals } from '../src/lib/sin_sal.js';
import { OVERSEAS_CITIES } from '../src/data/longitude_table.js';
import type { EarthlyBranch, SajuData } from '../src/types/index.js';

const pillars = (s: SajuData) => [s.year, s.month, s.day, s.hour].map((p) => `${p.stem}${p.branch}`).join(' ');

describe('B6 해외 도시', () => {
  test('뉴욕 = 경도 -74.006, America/New_York 직접 입력과 같다', () => {
    const byCity = calculateSaju('1990-07-01', '13:45', 'solar', false, 'male', '뉴욕');
    const byOpts = calculateSaju('1990-07-01', '13:45', 'solar', false, 'male', undefined, {
      longitude: OVERSEAS_CITIES['뉴욕']!.longitude,
      timezone: OVERSEAS_CITIES['뉴욕']!.timezone,
    });
    expect(pillars(byCity)).toBe(pillars(byOpts));
    expect(pillars(byCity)).not.toBe(pillars(calculateSaju('1990-07-01', '13:45', 'solar', false, 'male', '서울')));
  });
  test('명시한 birthLongitude가 도시값보다 우선', () => {
    const a = calculateSaju('1990-07-01', '12:00', 'solar', false, 'male', '런던', { longitude: 10 });
    const b = calculateSaju('1990-07-01', '12:00', 'solar', false, 'male', undefined, { longitude: 10, timezone: 'Europe/London' });
    expect(pillars(a)).toBe(pillars(b));
  });
  test('주요 도시 테이블 항목 형식', () => {
    for (const [name, c] of Object.entries(OVERSEAS_CITIES)) {
      expect(name.length).toBeGreaterThan(0);
      expect(Math.abs(c.longitude)).toBeLessThanOrEqual(180);
      expect(() => new Intl.DateTimeFormat('en', { timeZone: c.timezone })).not.toThrow();
    }
  });
});

const base = calculateSaju('1998-06-09', '10:30', 'solar', false, 'male', '서울');
function natal(year: EarthlyBranch, month: EarthlyBranch, day: EarthlyBranch, hour: EarthlyBranch): SajuData {
  return {
    ...base,
    year: { ...base.year, branch: year },
    month: { ...base.month, branch: month },
    day: { ...base.day, branch: day },
    hour: { ...base.hour, branch: hour },
  };
}

describe('B7 신살 기준', () => {
  // 연지 寅(인오술 → 역마 申, 도화 卯), 일지 子(신자진 → 역마 寅, 도화 酉)
  const s = natal('인', '신', '자', '유');
  test('연지 기준: 역마(申) 있음, 도화(卯) 없음', () => {
    const r = findSinSals(s, 'year');
    expect(r).toContain('역마살');
    expect(r).not.toContain('도화살');
  });
  test('일지 기준: 도화(酉) 있음, 역마(寅)는 연지에 있으므로 있음', () => {
    const r = findSinSals(s, 'day');
    expect(r).toContain('도화살');
    expect(r).toContain('역마살');
  });
  test('일지 기준에서 역마 대상이 없으면 없음', () => {
    expect(findSinSals(natal('오', '신', '자', '유'), 'day')).not.toContain('역마살');
  });
  test('화개: 기준 지지 자신은 대상에서 제외 (戌 하나만으로 화개 아님)', () => {
    expect(findSinSals(natal('술', '자', '자', '자'), 'both')).not.toContain('화개살');
    expect(findSinSals(natal('인', '자', '자', '술'), 'year')).toContain('화개살');
  });
  test('calculateSaju 옵션으로 기준 지정, 기본은 both', () => {
    const y = calculateSaju('1998-06-09', '10:30', 'solar', false, 'male', '서울', { sinSalBasis: 'year' });
    expect(y.sinSals).toEqual(findSinSals(y, 'year'));
    expect(base.sinSals).toEqual(findSinSals(base, 'both'));
  });
});
