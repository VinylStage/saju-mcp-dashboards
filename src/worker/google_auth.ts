/**
 * Google 로그인 흐름 (#53)
 * MCP 클라이언트(OAuth) → 동의 화면 → Google(OIDC, PKCE) → 콜백에서 사용자 ID로 권한 부여.
 * Google에는 openid email 범위만 요청하고, 사용자 ID는 Google `sub`로 만든다.
 */

import type { AuthRequest, OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import { recordConsent } from './consent_store.js';
import { CONSENT_VERSION } from './privacy_policy.js';
import type { D1Like } from './profile_store.js';

export interface GoogleAuthEnv {
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  PRIVACY_OPERATOR: string;
  PRIVACY_CONTACT: string;
  DB: D1Like;
}

interface UpstreamData {
  verifier: string;
  policyVersion: string;
}

export interface UserProps {
  userId: string;
}

export const SAJU_SCOPE = 'saju';
const GOOGLE_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const CALLBACK_PATH = '/callback';

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function pkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

function decodeJwtPayload(jwt: string): Record<string, unknown> {
  const part = jwt.split('.')[1];
  if (!part) throw new Error('Google 응답의 id_token 형식이 올바르지 않습니다.');
  const binary = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
}

function consentPage(clientName: string, redirectHost: string, handle: string): string {
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>사주 MCP 연결</title>
<style>body{font-family:system-ui,sans-serif;max-width:32rem;margin:2rem auto;padding:0 1rem;line-height:1.6}button{padding:.6rem 1.2rem;margin-right:.5rem}</style></head>
<body><h1>사주 MCP 연결</h1>
<p><strong>${escapeHtml(clientName)}</strong>(${escapeHtml(redirectHost)})이 내 사주 정보에 접근하려고 합니다.</p>
<ul>
<li>Google 계정으로 로그인합니다. 저장하는 것은 계정 식별자뿐이고 이메일은 저장하지 않습니다.</li>
<li>입력한 출생 정보는 암호화해 미국(Cloudflare)에 보관하고, 언제든 delete_my_profile로 지울 수 있습니다.</li>
<li>운세는 참고용이며 판단의 근거가 되지 않습니다.</li>
</ul>
<form method="post"><input type="hidden" name="handle" value="${escapeHtml(handle)}">
<p><label><input type="checkbox" name="privacy" value="yes" required> <a href="/privacy" target="_blank" rel="noopener">개인정보 처리방침</a>에 따른 개인정보 수집·이용에 동의합니다. (필수)</label><br>
<label><input type="checkbox" name="transfer" value="yes" required> 개인정보 국외 이전(Cloudflare·Google, 미국 등, <a href="/privacy" target="_blank" rel="noopener">처리방침</a> 4항)에 동의합니다. (필수)</label><br>
<label><input type="checkbox" name="age14" value="yes" required> 만 14세 이상입니다. (필수)</label></p>
<button name="action" value="approve">동의하고 Google로 로그인</button><button name="action" value="deny">거부</button></form>
</body></html>`;
}

const INVALID_REQUEST_MESSAGE =
  '로그인 요청이 올바르지 않거나 만료되었습니다. Claude에서 커넥터를 다시 연결해 처음부터 시도하세요.';

/** OAuth 라이브러리가 요청을 거부하면(파라미터 없음·만료) 500 대신 400 안내 (#57) */
async function readOAuthRequest<T>(step: () => Promise<T>): Promise<T | Response> {
  try {
    return await step();
  } catch (error) {
    console.error('oauth request rejected:', error instanceof Error ? error.message : error);
    return new Response(INVALID_REQUEST_MESSAGE, {
      status: 400,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }
}

function withHeaders(response: Response, headers: Headers): Response {
  headers.forEach((value, key) => response.headers.append(key, value));
  return response;
}

export async function handleAuthorize(request: Request, env: GoogleAuthEnv, oauth: OAuthHelpers): Promise<Response> {
  if (request.method === 'GET') {
    const read = await readOAuthRequest(async () => {
      const authRequest = await oauth.parseAuthRequest(request);
      const consent = await oauth.describeConsent(authRequest);
      return { consent, ...(await oauth.beginConsent(authRequest)) };
    });
    if (read instanceof Response) return read;
    const { consent, handle, headers } = read;
    return withHeaders(
      new Response(consentPage(consent.clientName, consent.redirectHost, handle), {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      }),
      headers
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return new Response(INVALID_REQUEST_MESSAGE, { status: 400, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  const handle = String(form.get('handle') ?? '');
  if (form.get('action') !== 'approve') {
    const denied = await readOAuthRequest(() => oauth.denyConsent(request, handle));
    if (denied instanceof Response) return denied;
    return withHeaders(new Response(null, { status: 302 }), denied.headers);
  }

  if (form.get('privacy') !== 'yes' || form.get('transfer') !== 'yes' || form.get('age14') !== 'yes') {
    return new Response('개인정보 수집·이용 동의, 국외 이전 동의, 만 14세 이상 확인이 모두 필요합니다. 뒤로 가서 세 항목에 체크하세요.', {
      status: 400,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }

  const missing = (
    ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'PRIVACY_OPERATOR', 'PRIVACY_CONTACT'] as const
  ).filter((name) => !env[name]?.trim());
  if (missing.length > 0) {
    console.error('sign-in misconfigured, empty:', missing.join(', '));
    return new Response('서버 설정 오류로 Google 로그인을 시작할 수 없습니다. 관리자에게 알려 주세요.', {
      status: 500,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }

  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  const upstream = await readOAuthRequest(async () => {
    const approved = await oauth.approveConsent(request, handle, { scope: [SAJU_SCOPE] });
    const data: UpstreamData = { verifier, policyVersion: CONSENT_VERSION };
    return oauth.beginUpstream(approved.request, { data, headers: approved.headers });
  });
  if (upstream instanceof Response) return upstream;

  const google = new URL(GOOGLE_AUTHORIZE_URL);
  google.searchParams.set('client_id', env.GOOGLE_CLIENT_ID);
  google.searchParams.set('redirect_uri', new URL(CALLBACK_PATH, request.url).toString());
  google.searchParams.set('response_type', 'code');
  google.searchParams.set('scope', 'openid email');
  google.searchParams.set('state', upstream.state);
  google.searchParams.set('code_challenge', await pkceChallenge(verifier));
  google.searchParams.set('code_challenge_method', 'S256');
  google.searchParams.set('prompt', 'select_account');

  const response = new Response(null, { status: 302, headers: { location: google.toString() } });
  return withHeaders(response, upstream.headers);
}

export async function handleCallback(
  request: Request,
  env: GoogleAuthEnv,
  oauth: OAuthHelpers,
  fetchImpl: FetchLike = fetch
): Promise<Response> {
  const code = new URL(request.url).searchParams.get('code');
  const resumed = await readOAuthRequest(() => oauth.finishUpstream<UpstreamData>(request));
  if (resumed instanceof Response) return resumed;
  if (resumed.data.policyVersion !== CONSENT_VERSION) {
    return new Response('개인정보 처리방침이 바뀌었습니다. Claude에서 커넥터를 다시 연결해 새 처리방침에 동의하세요.', {
      status: 400,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }
  if (!code) {
    return new Response('Google 로그인이 취소되었거나 실패했습니다.', { status: 400 });
  }

  const tokenResponse = await fetchImpl(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: new URL(CALLBACK_PATH, request.url).toString(),
      grant_type: 'authorization_code',
      code_verifier: resumed.data.verifier,
    }).toString(),
  });
  if (!tokenResponse.ok) {
    const detail = (await tokenResponse.json().catch(() => ({}))) as { error?: unknown; error_description?: unknown };
    console.error(
      'google token exchange failed:',
      tokenResponse.status,
      String(detail.error ?? 'unknown'),
      String(detail.error_description ?? '')
    );
    return new Response('Google 토큰 교환에 실패했습니다. 다시 시도하세요.', { status: 502 });
  }

  const { id_token: idToken } = (await tokenResponse.json()) as { id_token?: string };
  const claims = decodeJwtPayload(idToken ?? '');
  if (claims.aud !== env.GOOGLE_CLIENT_ID || typeof claims.sub !== 'string' || !claims.sub) {
    return new Response('Google 응답을 확인할 수 없습니다.', { status: 502 });
  }

  const userId = `google-${claims.sub}`;
  await recordConsent(env.DB, userId, resumed.data.policyVersion);
  const props: UserProps = { userId };
  const { redirectTo } = await oauth.completeAuthorization({
    request: resumed.request as AuthRequest,
    userId,
    metadata: {},
    scope: [SAJU_SCOPE],
    props,
  });
  return withHeaders(new Response(null, { status: 302, headers: { location: redirectTo } }), resumed.headers);
}
