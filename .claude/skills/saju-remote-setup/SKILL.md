---
name: saju-remote-setup
description: 원격 사주 MCP를 사용자의 Cloudflare 계정에 세팅·배포하고 Claude 커넥터로 연결할 때 쓴다. "원격 사주 MCP 세팅", "내 Cloudflare에 올려 줘", "커넥터 서버 만들기" 같은 요청.
---

# 원격 사주 MCP 세팅

1. `docs/references/ai-setup.md`를 끝까지 읽고 그 절차와 원칙을 따른다.
2. 각 단계의 사람용 설명과 문제 해결은 `docs/references/self-hosting.md`에 있다.
3. 비밀값(Google 클라이언트 비밀번호, `PROFILE_ENC_KEY`, Cloudflare 토큰)은 받거나 출력하지 않는다. 로그인·Google 콘솔·시크릿 입력·커넥터 연결은 사용자가 한다.
4. 원작자 서버 값(도메인, KV·D1 id)이 남은 `wrangler.json`으로 배포하지 않는다.
5. 끝났다고 말하기 전에 실제 로그인과 도구 호출이 응답했는지 확인한다.
