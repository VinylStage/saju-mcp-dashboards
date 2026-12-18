/**
 * Cloudflare Workers 런타임 여부 (navigator.userAgent === 'Cloudflare-Workers')
 * Workers는 전역 스코프에서 타이머를 만들 수 없다.
 */
export function isWorkersRuntime(): boolean {
  return typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';
}
