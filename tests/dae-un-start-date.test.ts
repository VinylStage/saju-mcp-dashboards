/**
 * #10 (B7) 대운 시작 일자
 * 1998-06-09 10:30 남 서울: 소서 1998-07-07 16:30:24 (astronomy-engine), 경과 28일 6시간 → 9년 5개월 0일 → 입운 2007-11-09 (spec v1, #28)
 */
import { calculateSaju } from '../src/lib/saju.js';
import { calculateDaeUn } from '../src/lib/dae_un.js';
import { handleGetDaeUn } from '../src/tools/get_dae_un.js';

const saju = calculateSaju('1998-06-09', '10:30', 'solar', false, 'male', '서울');

describe('대운 시작 일자', () => {
  test('첫 대운 己未 2007-11-09, 辛酉 2027-11-09', () => {
    const p = calculateDaeUn(saju);
    expect(`${p[0]!.stem}${p[0]!.branch}`).toBe('기미');
    expect(p[0]!.startDate).toBe('2007-11-09');
    expect(`${p[2]!.stem}${p[2]!.branch}`).toBe('신유');
    expect(p[2]!.startDate).toBe('2027-11-09');
  });

  test('get_dae_un 출력에 시작 일자 포함', () => {
    const out = handleGetDaeUn({
      birthDate: '1998-06-09', birthTime: '10:30', birthCity: '서울', gender: 'male', age: 29,
    });
    expect(out).toContain('2027-11-09');
  });
});
