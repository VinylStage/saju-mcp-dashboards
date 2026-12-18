import { decryptJson, encryptJson, generateKeyBase64 } from '../../src/worker/crypto.js';

describe('프로필 암호화 (AES-256-GCM, #53)', () => {
  const key = generateKeyBase64();

  test('키는 32바이트', () => {
    expect(Buffer.from(key, 'base64')).toHaveLength(32);
  });

  test('암호화 후 복호화하면 원래 값', async () => {
    const value = { birthDate: '1990-03-15', birthTime: '08:20', gender: 'female' };
    const sealed = await encryptJson(value, key, 'user-1');
    expect(sealed).not.toContain('1990-03-15');
    expect(await decryptJson(sealed, key, 'user-1')).toEqual(value);
  });

  test('같은 값도 매번 다른 암호문 (IV 무작위)', async () => {
    const a = await encryptJson({ a: 1 }, key, 'u');
    const b = await encryptJson({ a: 1 }, key, 'u');
    expect(a).not.toBe(b);
  });

  test('다른 사용자 ID로는 복호화 실패 (AAD 결합)', async () => {
    const sealed = await encryptJson({ a: 1 }, key, 'user-1');
    await expect(decryptJson(sealed, key, 'user-2')).rejects.toThrow('복호화');
  });

  test('다른 키로는 복호화 실패', async () => {
    const sealed = await encryptJson({ a: 1 }, key, 'u');
    await expect(decryptJson(sealed, generateKeyBase64(), 'u')).rejects.toThrow('복호화');
  });

  test('32바이트가 아닌 키는 거부', async () => {
    await expect(encryptJson({ a: 1 }, Buffer.alloc(16).toString('base64'), 'u')).rejects.toThrow('32바이트');
  });
});
