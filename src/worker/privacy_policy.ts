/**
 * 원격 사주 MCP 개인정보 처리방침 (#65)
 * 운영자 이름(개인이면 성명, 보호책임자로도 표기)·연락처는 Worker 변수(PRIVACY_OPERATOR, PRIVACY_CONTACT)로 받는다.
 * 내용을 바꾸면 POLICY_VERSION을 올린다. 동의받은 내용(수집 항목·목적·보유 기간·국외 이전·위탁)이 바뀔 때만 CONSENT_VERSION도 올린다(다시 동의 필요).
 */

export const POLICY_VERSION = '2026-12-21d';

export const CONSENT_VERSION = '2026-12-21b';

export interface PolicyOperator {
  operator: string;
  contact: string;
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function renderPrivacyPolicy({ operator, contact }: PolicyOperator): string {
  const op = escapeHtml(operator);
  const mail = escapeHtml(contact);
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>개인정보 처리방침 · 사주 MCP</title>
<style>body{font-family:system-ui,sans-serif;max-width:44rem;margin:2rem auto;padding:0 1rem;line-height:1.7}h2{font-size:1.1rem;margin-top:1.8rem}table{border-collapse:collapse}td,th{border:1px solid #8884;padding:.3rem .5rem;text-align:left}</style></head>
<body><h1>개인정보 처리방침</h1>
<p>${op}(이하 "운영자")는 이 서버에서 제공하는 원격 사주 MCP(이하 "서비스")를 이용하는 분의 개인정보를 「개인정보 보호법」에 따라 아래와 같이 처리합니다. 버전 ${POLICY_VERSION}(동의 기준 ${CONSENT_VERSION}).</p>

<h2>1. 처리하는 개인정보와 목적</h2>
<table><tr><th>항목</th><th>목적</th><th>수집 방법</th></tr>
<tr><td>Google 계정 고유 식별자</td><td>로그인, 이용자 구분</td><td>Google 로그인</td></tr>
<tr><td>생년월일, 출생 시각, 양력·음력, 성별, 출생지, 부를 이름(선택)</td><td>사주·운세 계산</td><td>이용자가 save_my_profile로 직접 입력</td></tr>
<tr><td>처리방침 동의 기록(버전, 시각)</td><td>동의 사실 확인</td><td>동의 화면</td></tr></table>
<p>로그인 때 Google에서 이메일 주소를 함께 받지만 저장하지 않습니다. 이 정보들은 민감정보가 아니며, 운영자는 다른 목적으로 쓰거나 제3자에게 제공하지 않습니다. 로그인 과정에서 위조 방지용 쿠키를 잠시 쓰며, 추적·광고용 쿠키는 쓰지 않습니다.</p>

<h2>2. 보유 기간과 파기</h2>
<p>출생 정보와 동의 기록은 이용자가 삭제할 때까지 보관합니다. delete_my_profile을 실행하거나 운영자에게 요청하면 서비스 데이터베이스에서 즉시 지웁니다. 다만 데이터베이스 복구 기능(Cloudflare D1 Time Travel)에 암호화된 이전 상태가 최대 30일 남은 뒤 자동으로 영구 삭제됩니다. 로그인 정보(로그인 토큰과 거기에 담긴 Google 계정 고유 식별자)는 로그인한 때부터 최대 30일이 지나면 자동으로 사라집니다.</p>

<h2>3. 처리 위탁</h2>
<table><tr><th>수탁자</th><th>위탁 업무</th></tr>
<tr><td>Cloudflare, Inc.</td><td>서버 운영, 데이터 저장(D1·KV)</td></tr>
<tr><td>Google LLC</td><td>로그인 인증</td></tr></table>

<h2>4. 국외 이전</h2>
<p>근거: 「개인정보 보호법」 제28조의8 제1항 제1호(정보주체의 별도 동의). 동의 화면에서 수집·이용 동의와 따로 받습니다.</p>
<table><tr><th></th><th>Cloudflare, Inc.</th><th>Google LLC</th></tr>
<tr><th>연락처</th><td>privacy@cloudflare.com</td><td>https://support.google.com/policies</td></tr>
<tr><th>이전 국가</th><td>미국(출생 정보·동의 기록 데이터베이스). 로그인 정보는 Cloudflare 전 세계 데이터센터에 저장·복제될 수 있음</td><td>미국</td></tr>
<tr><th>이전 항목</th><td>1항의 항목 전부(출생 정보는 암호화된 상태)</td><td>로그인 요청 정보(인증 코드, 서비스 식별자)</td></tr>
<tr><th>이용 목적</th><td>서버 운영, 데이터 저장·전송</td><td>로그인 인증, 계정 식별자 확인</td></tr>
<tr><th>이전 시점·방법</th><td>로그인하거나 서비스를 이용할 때 가까운 Cloudflare 데이터센터를 거쳐 네트워크로 전송</td><td>로그인할 때 네트워크로 전송</td></tr>
<tr><th>보유 기간</th><td>2항과 같음</td><td>로그인 처리 뒤 서비스는 보관을 요청하지 않음(Google 자체 방침에 따름)</td></tr></table>
<p>국외 이전에 동의하지 않을 수 있습니다. 이 경우 서비스를 이용할 수 없으며, 코드를 받아 직접 운영하는 방법이 있습니다.</p>

<h2>5. 이용자의 권리</h2>
<p>언제든 내 정보를 조회(get_my_profile), 수정(save_my_profile로 다시 저장), 삭제(delete_my_profile)할 수 있습니다. 처리 정지나 동의 철회는 아래 연락처로 요청하면 지체 없이 처리합니다. 현재 처리방침에 동의하지 않았거나 철회한 뒤에도 delete_my_profile로 삭제할 수 있습니다.</p>

<h2>6. 만 14세 미만</h2>
<p>만 14세 미만은 서비스를 이용할 수 없습니다. 동의 화면에서 만 14세 이상임을 확인합니다.</p>

<h2>7. 안전성 확보 조치</h2>
<p>출생 정보는 이용자별로 AES-256-GCM으로 암호화해 저장하고, 암호화 키는 서버 비밀값으로만 보관합니다. 통신은 HTTPS로만 받고(http 접속은 https로 넘김), 데이터베이스와 키에는 운영자 계정만 접근할 수 있습니다.</p>

<h2>8. 개인정보 보호책임자와 문의</h2>
<p>개인정보 보호책임자: ${op} · <a href="mailto:${mail}">${mail}</a></p>
<p>개인정보 침해 신고·상담: 개인정보침해신고센터(국번 없이 118), 개인정보분쟁조정위원회(1833-6972).</p>

<h2>9. 변경</h2>
<p>내용이 바뀌면 이 페이지에 새 버전을 올려 공지합니다. 수집 항목, 목적, 보유 기간, 국외 이전, 위탁처처럼 동의받은 내용이 바뀌면 동의 기준 버전을 올리고 다음 연결 때 다시 동의를 받습니다. 그 전에는 서비스를 이용할 수 없습니다.</p>
</body></html>`;
}
