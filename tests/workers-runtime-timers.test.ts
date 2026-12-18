/**
 * Workers는 전역 스코프 타이머를 금지한다 (#49). Workers 런타임에서는 캐시 자동 정리 타이머를 만들지 않아야 함.
 */

async function countIntervalsOnImport(load: () => Promise<unknown>): Promise<number> {
  let count = 0;
  const spy = jest.spyOn(global, 'setInterval').mockImplementation((() => {
    count++;
    return { unref: () => undefined } as unknown as NodeJS.Timeout;
  }) as unknown as typeof setInterval);
  try {
    await jest.isolateModulesAsync(async () => {
      await load();
    });
  } finally {
    spy.mockRestore();
  }
  return count;
}

describe('Workers 런타임 전역 타이머', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

  beforeEach(() => {
    Object.defineProperty(globalThis, 'navigator', {
      value: { userAgent: 'Cloudflare-Workers' },
      configurable: true,
    });
  });

  afterEach(() => {
    if (original) {
      Object.defineProperty(globalThis, 'navigator', original);
    }
  });

  test('performance_cache import 시 타이머 없음', async () => {
    expect(await countIntervalsOnImport(() => import('../src/lib/performance_cache.js'))).toBe(0);
  });

  test('api_cache import 시 타이머 없음', async () => {
    expect(await countIntervalsOnImport(() => import('../src/lib/api_cache.js'))).toBe(0);
  });
});
