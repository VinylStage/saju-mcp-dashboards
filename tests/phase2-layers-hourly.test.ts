/**
 * Phase 2 B4: 일운에 대운·세운·월운 층 반영 / B5: 시간대별 점수
 */
import { calculateSaju } from '../src/lib/saju.js';
import { getDailyFortune, getHourlyScores } from '../src/lib/fortune.js';
import { handleGetFortuneByPeriod } from '../src/tools/get_fortune_by_period.js';

const saju = calculateSaju('1998-06-09', '10:30', 'solar', false, 'male', '서울');

describe('B4 운 층', () => {
  const f = getDailyFortune(saju, '2027-01-18');
  test('overall = base + 일진 + 관계 + 층', () => {
    const b = f.scoreBreakdown;
    expect(b.layers).toBeDefined();
    expect(f.overallLuck).toBe(Math.round(Math.min(100, Math.max(30, b.base + b.stemElement + b.branchElement + b.relations + b.layers.total))));
  });
  test('층 간지: 대운·세운(입춘 전이라 2026 丙午)·월운(丑월)', () => {
    const l = f.scoreBreakdown.layers;
    expect(l.seUn).toBe('병오');
    expect(l.wolUn.endsWith('축')).toBe(true);
    expect(l.daeUn).toMatch(/^.{2}$/);
    expect(Math.abs(l.total)).toBeLessThanOrEqual(12);
  });
  test('입춘 전후로 세운이 바뀐다', () => {
    expect(getDailyFortune(saju, '2027-02-03').scoreBreakdown.layers.seUn).toBe('병오');
    expect(getDailyFortune(saju, '2027-02-05').scoreBreakdown.layers.seUn).toBe('정미');
  });
});

describe('B5 시간대별 점수', () => {
  const hs = getHourlyScores(saju, '2027-01-18');
  test('12시진, 자시부터', () => {
    expect(hs).toHaveLength(12);
    expect(hs[0]!.branch).toBe('자');
    expect(hs[6]!.range).toBe('11:00-13:00');
  });
  test('시진별 점수가 모두 같지 않다', () => {
    expect(new Set(hs.map((h) => h.score)).size).toBeGreaterThan(1);
  });
  test('hour 조회 응답에 hourlyScores 포함', async () => {
    const r = JSON.parse(
      await handleGetFortuneByPeriod({ birthDate: '1998-06-09', birthTime: '10:30', calendar: 'solar', isLeapMonth: false, gender: 'male', birthCity: '서울', periodType: 'hour', target: '2027-01-18 10:00' } as never)
    );
    expect(r.hourlyScores).toHaveLength(12);
    expect(r.currentHour.branch).toBe('사');
  });
});
