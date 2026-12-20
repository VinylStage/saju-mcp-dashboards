# Changelog

## [1.2.0](https://github.com/VinylStage/saju-mcp-dashboards/compare/v1.1.2...v1.2.0) (2026-12-20)


### Features

* **worker:** Cloudflare Workers remote MCP PoC on saju.sacrumimpietatis.com ([#50](https://github.com/VinylStage/saju-mcp-dashboards/issues/50)) ([fb6f522](https://github.com/VinylStage/saju-mcp-dashboards/commit/fb6f5229f6cc018c7f60969dfe2b17eccd1ec468))
* **worker:** Google sign-in, per-user encrypted profiles and morning brief ([#54](https://github.com/VinylStage/saju-mcp-dashboards/issues/54)) ([7040e7b](https://github.com/VinylStage/saju-mcp-dashboards/commit/7040e7be3adb151fff3bc665390e180dbf874ef2)), refs [#53](https://github.com/VinylStage/saju-mcp-dashboards/issues/53)


### Bug Fixes

* **worker:** answer invalid or expired sign-in requests with a 400 and a Korean message ([#58](https://github.com/VinylStage/saju-mcp-dashboards/issues/58)) ([e776a14](https://github.com/VinylStage/saju-mcp-dashboards/commit/e776a14a4aaf5ba88240bb19e24fd0ace2d7af51)), refs [#57](https://github.com/VinylStage/saju-mcp-dashboards/issues/57)
* **worker:** log Google's error code when the token exchange fails ([#64](https://github.com/VinylStage/saju-mcp-dashboards/issues/64)) ([077edb7](https://github.com/VinylStage/saju-mcp-dashboards/commit/077edb7d29d6c73442af5e6af11ccdedf3733500)), refs [#63](https://github.com/VinylStage/saju-mcp-dashboards/issues/63)
* **worker:** stop sign-in with a clear error when the Google client settings are empty ([#62](https://github.com/VinylStage/saju-mcp-dashboards/issues/62)) ([6b1ed89](https://github.com/VinylStage/saju-mcp-dashboards/commit/6b1ed8977f2d44b23281e97fcb98ce424cf6c138)), refs [#61](https://github.com/VinylStage/saju-mcp-dashboards/issues/61)


### Performance Improvements

* **worker:** warm request path in global scope to cut cold-start CPU ([#52](https://github.com/VinylStage/saju-mcp-dashboards/issues/52)) ([dbec448](https://github.com/VinylStage/saju-mcp-dashboards/commit/dbec448c7b37a136a810d98a1d2ca8b551cefa63))
