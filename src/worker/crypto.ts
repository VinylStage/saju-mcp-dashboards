/**
 * 사용자 프로필 암호화 (#53)
 * AES-256-GCM(WebCrypto). 사용자 ID를 추가 인증 데이터(AAD)로 묶어 다른 사용자 행으로 옮겨도 복호화되지 않게 한다.
 * 저장 형식: `v1.<iv base64>.<암호문+태그 base64>`
 */

const VERSION = 'v1';
const IV_BYTES = 12;
const KEY_BYTES = 32;

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function importKey(keyBase64: string): ReturnType<typeof crypto.subtle.importKey> {
  const raw = fromBase64(keyBase64);
  if (raw.length !== KEY_BYTES) {
    throw new Error(`암호화 키는 32바이트(base64)여야 합니다. 현재 ${raw.length}바이트입니다.`);
  }
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export function generateKeyBase64(): string {
  return toBase64(crypto.getRandomValues(new Uint8Array(KEY_BYTES)));
}

export async function encryptJson(value: unknown, keyBase64: string, userId: string): Promise<string> {
  const key = await importKey(keyBase64);
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const plain = new TextEncoder().encode(JSON.stringify(value));
  const sealed = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(userId) },
    key,
    plain
  );
  return `${VERSION}.${toBase64(iv)}.${toBase64(new Uint8Array(sealed))}`;
}

export async function decryptJson<T = unknown>(sealed: string, keyBase64: string, userId: string): Promise<T> {
  const key = await importKey(keyBase64);
  const [version, ivText, dataText] = sealed.split('.');
  if (version !== VERSION || !ivText || !dataText) {
    throw new Error('복호화할 수 없는 형식입니다.');
  }
  let plain: ArrayBuffer;
  try {
    plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64(ivText), additionalData: new TextEncoder().encode(userId) },
      key,
      fromBase64(dataText)
    );
  } catch {
    throw new Error('복호화에 실패했습니다. 키 또는 사용자가 맞지 않습니다.');
  }
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}
