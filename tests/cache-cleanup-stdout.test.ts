/**
 * stdio MCP에서 stdout은 프로토콜 채널이므로 캐시 자동 정리 로그가 stdout(console.log)으로 나가면 안 됨 (#47)
 */

type IntervalCallback = () => void;

async function captureIntervalCallback(load: () => Promise<unknown>): Promise<IntervalCallback> {
  const callbacks: IntervalCallback[] = [];
  const spy = jest.spyOn(global, 'setInterval').mockImplementation(((cb: IntervalCallback) => {
    callbacks.push(cb);
    return { unref: () => undefined, hasRef: () => false } as unknown as NodeJS.Timeout;
  }) as unknown as typeof setInterval);
  try {
    await jest.isolateModulesAsync(async () => {
      await load();
    });
  } finally {
    spy.mockRestore();
  }
  expect(callbacks).toHaveLength(1);
  return callbacks[0]!;
}

describe('캐시 자동 정리 로그 출력 채널', () => {
  let logSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    logSpy.mockRestore();
    errorSpy.mockRestore();
  });

  test('performance_cache 정리 로그는 stderr로만 출력', async () => {
    let mod: typeof import('../src/lib/performance_cache.js') | undefined;
    const cb = await captureIntervalCallback(async () => {
      mod = await import('../src/lib/performance_cache.js');
    });
    jest.spyOn(mod!.sajuCache, 'cleanup').mockReturnValue(1);

    cb();

    expect(logSpy).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[Cache Cleanup]'));
  });

  test('api_cache 정리 로그는 stderr로만 출력', async () => {
    let mod: typeof import('../src/lib/api_cache.js') | undefined;
    const cb = await captureIntervalCallback(async () => {
      mod = await import('../src/lib/api_cache.js');
    });
    jest.spyOn(mod!.solarToLunarCache, 'cleanup').mockReturnValue(1);

    cb();

    expect(logSpy).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[Cache Cleanup]'));
  });
});
