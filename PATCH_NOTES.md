# 패치노트 / Patch notes

버전마다 쓰는 사람에게 달라진 점만 적어요. 커밋 단위 전체 목록은 [CHANGELOG.md](CHANGELOG.md)와 [Releases](https://github.com/VinylStage/saju-mcp-dashboards/releases)에 있어요.

What changed for users in each version. The full list of commits is in [CHANGELOG.md](CHANGELOG.md) and on the [Releases](https://github.com/VinylStage/saju-mcp-dashboards/releases) page.

## 2.0.3

### 다시 동의가 필요하면 Claude가 알려 줘요

- **개선**: 다시 동의가 필요할 때 Claude가 이유(처음 동의인지, 동의받은 내용이 바뀌었는지)와 재연결 방법, 처리방침 주소를 함께 알려 줘요. 그동안 사주 결과를 추측해 답하지 않아요. ([#82](https://github.com/VinylStage/saju-mcp-dashboards/pull/82))

### Claude tells you when consent is needed again

- **Improvements**: When you need to agree again, Claude now says why (first time, or the terms you agreed to changed), how to reconnect, and where the policy is, instead of guessing a reading. ([#82](https://github.com/VinylStage/saju-mcp-dashboards/pull/82))

## 2.0.2

### 처리방침 문구만 바뀌면 다시 연결하지 않아도 돼요

- **개선**: 수집 항목, 목적, 보유 기간, 국외 이전, 위탁처처럼 동의받은 내용이 바뀔 때만 다시 동의를 받아요. 그 밖의 변경은 처리방침 페이지에 공지해요. 2.0.0 이후 처리방침에 이미 동의했다면 그대로 쓰면 돼요. ([#78](https://github.com/VinylStage/saju-mcp-dashboards/pull/78))

### No reconnect for wording-only policy changes

- **Improvements**: You are asked to agree again only when what you agreed to changes: the data collected, its purpose, retention, transfer abroad or processors. Other edits are announced on the policy page. If you already accepted the 2.0.0 or 2.0.1 policy, nothing to do. ([#78](https://github.com/VinylStage/saju-mcp-dashboards/pull/78))

## 2.0.1

### 처리방침의 운영자 표기를 바로잡았어요

- **버그 수정**: 처리방침의 운영자와 개인정보 보호책임자가 실제 운영자 이름으로 표시돼요. 처리방침 버전이 올라가서, 업데이트 뒤 커넥터를 다시 연결해 동의해 주세요. ([#74](https://github.com/VinylStage/saju-mcp-dashboards/pull/74))
- **개선**: 직접 운영하는 서버는 운영자 이름과 문의 메일을 Cloudflare 대시보드 변수로만 넣을 수 있어요. 배포해도 지워지지 않아요. ([#74](https://github.com/VinylStage/saju-mcp-dashboards/pull/74))

### Correct operator in the privacy policy

- **Bug fixes**: The privacy policy now names the actual operator as the privacy officer. The policy version changed, so reconnect the connector in Claude and accept it again. ([#74](https://github.com/VinylStage/saju-mcp-dashboards/pull/74))
- **Improvements**: Self-hosters can keep the operator name and contact email only in Cloudflare dashboard variables, and deploys leave them in place. ([#74](https://github.com/VinylStage/saju-mcp-dashboards/pull/74))

## 2.0.0

### 개인정보 처리방침 동의를 받아요

- **새 기능**: 연결할 때 개인정보 수집·이용, 국외 이전, 만 14세 이상 확인에 각각 동의해야 해요. 처리방침은 서버의 `/privacy`에서 볼 수 있어요. ([#66](https://github.com/VinylStage/saju-mcp-dashboards/pull/66), [#71](https://github.com/VinylStage/saju-mcp-dashboards/pull/71))
- **새 기능**: 내 Cloudflare 계정에 직접 세팅하는 자세한 안내와, AI에게 세팅을 맡기는 절차를 넣었어요. 직접 세팅을 권장해요. ([#66](https://github.com/VinylStage/saju-mcp-dashboards/pull/66))
- **보안**: 현재 처리방침에 동의하지 않은 연결은 도구를 쓸 수 없어요. 저장한 정보 삭제는 동의 없이도 돼요. http 접속은 https로 넘겨요. ([#69](https://github.com/VinylStage/saju-mcp-dashboards/pull/69), [#71](https://github.com/VinylStage/saju-mcp-dashboards/pull/71))
- **업데이트 뒤 할 일**: Claude에서 커넥터를 연결 해제한 뒤 다시 연결해 동의해 주세요. 직접 운영하는 서버라면 Worker 변수 `PRIVACY_OPERATOR`, `PRIVACY_CONTACT`를 넣고 D1 마이그레이션을 적용한 뒤 배포해야 해요.

### Privacy consent is now required

- **New**: Connecting now asks for three separate agreements: collection and use of your data, transfer of it abroad, and confirmation that you are 14 or older. The policy is at `/privacy` on the server. ([#66](https://github.com/VinylStage/saju-mcp-dashboards/pull/66), [#71](https://github.com/VinylStage/saju-mcp-dashboards/pull/71))
- **New**: Step-by-step docs for running the server on your own Cloudflare account, plus a procedure an AI agent can follow to set it up for you. Self-hosting is the recommended route. ([#66](https://github.com/VinylStage/saju-mcp-dashboards/pull/66))
- **Security**: Connections without consent to the current policy can no longer use the tools, though you can still delete your saved data. Plain http is redirected to https. ([#69](https://github.com/VinylStage/saju-mcp-dashboards/pull/69), [#71](https://github.com/VinylStage/saju-mcp-dashboards/pull/71))
- **After updating**: Disconnect and reconnect the connector in Claude and accept the consent screen. If you run your own server, set the Worker vars `PRIVACY_OPERATOR` and `PRIVACY_CONTACT` and apply the D1 migrations before deploying.

## 1.2.0

### 설치 없이 Claude 커넥터로 연결해요

- **새 기능**: 사주 MCP를 내 Cloudflare 계정에 올려 Claude 커스텀 커넥터로 쓸 수 있어요. 설치 없이 어느 기기에서나 연결돼요. 세팅 방법은 README에 있어요. ([#50](https://github.com/VinylStage/saju-mcp-dashboards/pull/50))
- **새 기능**: Google 계정으로 로그인하면 내 출생 정보를 암호화해 저장하고, 아침 브리핑에서 오늘 운세를 바로 받아볼 수 있어요. 저장한 정보는 언제든 지울 수 있어요. ([#54](https://github.com/VinylStage/saju-mcp-dashboards/pull/54))
- **개선**: 원격 서버의 첫 응답이 빨라졌어요. ([#52](https://github.com/VinylStage/saju-mcp-dashboards/pull/52))
- **버그 수정**: 로그인 도중 시간이 지나 만료되면 오류 화면 대신 다시 연결하라는 안내가 나와요. ([#58](https://github.com/VinylStage/saju-mcp-dashboards/pull/58))
- **알려진 이슈**: Google 앱이 테스트 상태면 등록한 테스트 사용자만 로그인할 수 있어요. 사주 계산 도구는 저장한 정보를 자동으로 쓰지 않아서, 출생 정보를 함께 알려 줘야 해요.

### Connect as a Claude connector, no install needed

- **New**: Deploy the saju MCP server to your own Cloudflare account and add it to Claude as a custom connector, with nothing to install on your devices. The README explains how. ([#50](https://github.com/VinylStage/saju-mcp-dashboards/pull/50))
- **New**: Sign in with Google to save your birth details encrypted, then get today's reading straight from your morning brief. You can delete what you saved at any time. ([#54](https://github.com/VinylStage/saju-mcp-dashboards/pull/54))
- **Improvements**: The hosted server answers its first request faster. ([#52](https://github.com/VinylStage/saju-mcp-dashboards/pull/52))
- **Bug fixes**: If sign-in expires halfway, you now see a note telling you to connect again instead of an error page. ([#58](https://github.com/VinylStage/saju-mcp-dashboards/pull/58))
- **Known issues**: While the Google app is in testing, only its registered test users can sign in. The calculation tools do not use your saved details on their own, so include your birth details when you ask.

## 1.1.2

### 버전 관리를 시작해요

이 버전부터 번호를 하나로 맞추고 버전마다 패치노트를 적어요. 1.1.2는 지금까지 쌓인 기능을 묶은 기준 버전이에요.

- **새 기능**: Claude Desktop에 설치 스크립트 한 번으로 사주 MCP 서버를 연결할 수 있어요. Windows, macOS, Linux 모두 돼요. ([#36](https://github.com/VinylStage/saju-mcp-dashboards/pull/36))
- **새 기능**: 일운 점수에 대운·세운·월운이 함께 반영되고, 하루를 시간대별 점수로도 볼 수 있어요. 해외 출생지도 넣을 수 있어요. ([#42](https://github.com/VinylStage/saju-mcp-dashboards/pull/42), [#44](https://github.com/VinylStage/saju-mcp-dashboards/pull/44), [#46](https://github.com/VinylStage/saju-mcp-dashboards/pull/46))
- **개선**: 절기 경계와 대운 시작일을 천문 계산으로 정밀하게 구해요. ([#30](https://github.com/VinylStage/saju-mcp-dashboards/pull/30))
- **버그 수정**: 대운 순행·역행을 연간 음양으로 판단하도록 바로잡았어요. ([#26](https://github.com/VinylStage/saju-mcp-dashboards/pull/26))
- **보안**: 웹 대시보드의 데이터 경로로 다른 파일을 읽을 수 없게 막았어요. ([#40](https://github.com/VinylStage/saju-mcp-dashboards/pull/40))

### Versions start here

From this version on there is one version number, and each release gets patch notes. 1.1.2 is the baseline that collects everything built so far.

- **New**: One install script connects the saju MCP server to Claude Desktop on Windows, macOS and Linux. ([#36](https://github.com/VinylStage/saju-mcp-dashboards/pull/36))
- **New**: Daily scores now take the 10-year, yearly and monthly cycles into account, a day can be scored hour by hour, and birthplaces outside Korea are supported. ([#42](https://github.com/VinylStage/saju-mcp-dashboards/pull/42), [#44](https://github.com/VinylStage/saju-mcp-dashboards/pull/44), [#46](https://github.com/VinylStage/saju-mcp-dashboards/pull/46))
- **Improvements**: Solar term boundaries and the start of the 10-year cycles come from astronomical calculation. ([#30](https://github.com/VinylStage/saju-mcp-dashboards/pull/30))
- **Bug fixes**: The direction of the 10-year cycles now follows the yin or yang of the birth year stem. ([#26](https://github.com/VinylStage/saju-mcp-dashboards/pull/26))
- **Security**: The web dashboard's data path can no longer be used to read other files. ([#40](https://github.com/VinylStage/saju-mcp-dashboards/pull/40))
