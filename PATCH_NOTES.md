# 패치노트 / Patch notes

버전마다 쓰는 사람에게 달라진 점만 적어요. 커밋 단위 전체 목록은 [CHANGELOG.md](CHANGELOG.md)와 [Releases](https://github.com/VinylStage/saju-mcp-dashboards/releases)에 있어요.

What changed for users in each version. The full list of commits is in [CHANGELOG.md](CHANGELOG.md) and on the [Releases](https://github.com/VinylStage/saju-mcp-dashboards/releases) page.

## 1.2.0

### 설치 없이 Claude 커넥터로 연결해요

- **새 기능**: 사주 MCP를 웹에 올렸어요. Claude 설정의 커스텀 커넥터에 `https://saju.sacrumimpietatis.com/mcp`를 넣으면 설치 없이 쓸 수 있어요. 직접 배포하는 방법은 README에 있어요. ([#50](https://github.com/VinylStage/saju-mcp-dashboards/pull/50))
- **새 기능**: Google 계정으로 로그인하면 내 출생 정보를 암호화해 저장하고, 아침 브리핑에서 오늘 운세를 바로 받아볼 수 있어요. 저장한 정보는 언제든 지울 수 있어요. ([#54](https://github.com/VinylStage/saju-mcp-dashboards/pull/54))
- **개선**: 원격 서버의 첫 응답이 빨라졌어요. ([#52](https://github.com/VinylStage/saju-mcp-dashboards/pull/52))
- **버그 수정**: 로그인 도중 시간이 지나 만료되면 오류 화면 대신 다시 연결하라는 안내가 나와요. ([#58](https://github.com/VinylStage/saju-mcp-dashboards/pull/58))
- **알려진 이슈**: 지금은 등록된 테스트 사용자만 로그인할 수 있어요. 사주 계산 도구는 저장한 정보를 자동으로 쓰지 않아서, 출생 정보를 함께 알려 줘야 해요.

### Connect as a Claude connector, no install needed

- **New**: The saju MCP server now runs on the web. Add `https://saju.sacrumimpietatis.com/mcp` as a custom connector in Claude settings and use it without installing anything. The README explains how to deploy your own copy. ([#50](https://github.com/VinylStage/saju-mcp-dashboards/pull/50))
- **New**: Sign in with Google to save your birth details encrypted, then get today's reading straight from your morning brief. You can delete what you saved at any time. ([#54](https://github.com/VinylStage/saju-mcp-dashboards/pull/54))
- **Improvements**: The hosted server answers its first request faster. ([#52](https://github.com/VinylStage/saju-mcp-dashboards/pull/52))
- **Bug fixes**: If sign-in expires halfway, you now see a note telling you to connect again instead of an error page. ([#58](https://github.com/VinylStage/saju-mcp-dashboards/pull/58))
- **Known issues**: Only registered test users can sign in for now. The calculation tools do not use your saved details on their own, so include your birth details when you ask.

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
