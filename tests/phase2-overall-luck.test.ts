/**
 * Phase 2 B3: overallLuck이 날짜 카운터(톱니형)가 아니라 일진 함수인지 검증
 */
import { calculateSaju } from '../src/lib/saju.js';
import { getDailyFortune } from '../src/lib/fortune.js';

const saju = calculateSaju('1998-06-09', '10:30', 'solar', false, 'male', '서울');

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const start = '2026-12-01';
const dayPart = (date: string) => {
  const b = getDailyFortune(saju, date).scoreBreakdown;
  return b.base + b.stemElement + b.branchElement + b.relations;
};
const series = Array.from({ length: 120 }, (_, i) => dayPart(addDays(start, i)));

describe('B3 overallLuck', () => {
  test('60일(같은 일진) 간격 일진 몫 점수가 같다 (운 층 제외)', () => {
    for (let i = 0; i < 60; i++) expect(series[i + 60]).toBe(series[i]);
  });
  test('같은 날 다른 사주는 다른 점수 → 날짜 카운터 아님', () => {
    const other = calculateSaju('1990-02-14', '08:00', 'solar', false, 'female', '부산');
    const diffs = Array.from({ length: 60 }, (_, i) => getDailyFortune(other, addDays(start, i)).overallLuck - getDailyFortune(saju, addDays(start, i)).overallLuck);
    expect(diffs.some((d) => d !== 0)).toBe(true);
  });
});
