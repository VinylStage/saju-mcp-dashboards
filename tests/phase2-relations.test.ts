/**
 * Phase 2 B1: 일진-원국 관계에 삼합·방합·원진·삼형 반영
 */
import { calculateSaju } from '../src/lib/saju.js';
import { analyzeRelationWithSaju } from '../src/lib/iljin_analysis.js';
import type { EarthlyBranch, SajuData } from '../src/types/index.js';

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

const types = (s: SajuData, b: EarthlyBranch) =>
  analyzeRelationWithSaju('갑', b, s).relations.map((r) => r.type);

describe('B1 삼합', () => {
  test('원국 인·술 + 일진 오 → 화국 삼합', () => {
    const s = natal('인', '자', '술', '축');
    const r = analyzeRelationWithSaju('갑', '오', s);
    const tri = r.relations.find((x) => x.type === '삼합');
    expect(tri).toBeDefined();
    expect(tri!.pillars).toEqual(['year', 'day']);
    expect(r.harmony).toBe(true);
    expect(r.description).toContain('화국');
  });
  test('삼합 한 글자만 있으면 삼합 아님', () => {
    expect(types(natal('인', '자', '축', '축'), '오')).not.toContain('삼합');
  });
});

describe('B1 방합', () => {
  test('원국 인·묘 + 일진 진 → 목 방합', () => {
    const r = analyzeRelationWithSaju('갑', '진', natal('인', '묘', '유', '유'));
    expect(r.relations.map((x) => x.type)).toContain('방합');
    expect(r.harmony).toBe(true);
  });
});

describe('B1 원진', () => {
  test('원국 미 + 일진 자 → 원진', () => {
    const r = analyzeRelationWithSaju('갑', '자', natal('미', '유', '유', '유'));
    expect(r.relations.find((x) => x.type === '원진')?.pillar).toBe('year');
    expect(r.conflict).toBe(true);
  });
});

describe('B1 삼형', () => {
  test('원국 인·신 + 일진 사 → 寅巳申 삼형', () => {
    const r = analyzeRelationWithSaju('갑', '사', natal('인', '자', '신', '자'));
    const t = r.relations.map((x) => x.type);
    expect(t).toContain('삼형');
    expect(t.filter((x) => x === '형')).toHaveLength(2);
  });
  test('원국 축·술 + 일진 미 → 丑戌未 삼형', () => {
    expect(types(natal('축', '자', '술', '자'), '미')).toContain('삼형');
  });
  test('한 글자만 있으면 삼형 아님', () => {
    expect(types(natal('인', '자', '자', '자'), '사')).not.toContain('삼형');
  });
});

import { analyzeSeUn } from '../src/lib/se_un.js';

describe('B2 세운 bestMonths·cautionMonths는 그해 월간지 기준', () => {
  // 원국 일지 亥, 용신 토
  test('2027: 토 월지(1·4·7·10) + 토 월간(8 戊申, 9 己酉)', () => {
    const best = analyzeSeUn(base, 2027).monthlyHighlights!.bestMonths;
    expect(best).toEqual(expect.arrayContaining([1, 4, 7, 8, 9, 10]));
  });
  test('주의할 달: 일지 亥와 충하는 巳월 = 양력 5월', () => {
    expect(analyzeSeUn(base, 2027).monthlyHighlights!.cautionMonths).toEqual([5]);
  });
  test('해마다 월간이 달라 결과가 바뀐다', () => {
    expect(analyzeSeUn(base, 2027).monthlyHighlights!.bestMonths).not.toEqual(
      analyzeSeUn(base, 2028).monthlyHighlights!.bestMonths
    );
  });
});
