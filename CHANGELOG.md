# Changelog

## [2.0.3](https://github.com/VinylStage/saju-mcp-dashboards/compare/v2.0.2...v2.0.3) (2026-12-20)


### Bug Fixes

* **worker:** tell the connected AI to ask the user to reconnect for consent ([#82](https://github.com/VinylStage/saju-mcp-dashboards/issues/82)) ([87698dd](https://github.com/VinylStage/saju-mcp-dashboards/commit/87698ddc03341d67e150dd897a1c5a614aaf4dc1)), refs [#81](https://github.com/VinylStage/saju-mcp-dashboards/issues/81)

## [2.0.2](https://github.com/VinylStage/saju-mcp-dashboards/compare/v2.0.1...v2.0.2) (2026-12-20)


### Bug Fixes

* **worker:** require re-consent only when consented items change ([#78](https://github.com/VinylStage/saju-mcp-dashboards/issues/78)) ([7e7ce30](https://github.com/VinylStage/saju-mcp-dashboards/commit/7e7ce308aa5c1cac9442696f3deb2ce2da195a6c)), refs [#77](https://github.com/VinylStage/saju-mcp-dashboards/issues/77)

## [2.0.1](https://github.com/VinylStage/saju-mcp-dashboards/compare/v2.0.0...v2.0.1) (2026-12-20)


### Bug Fixes

* **worker:** show the personal operator as privacy officer ([#74](https://github.com/VinylStage/saju-mcp-dashboards/issues/74)) ([978d43d](https://github.com/VinylStage/saju-mcp-dashboards/commit/978d43d164e86bc5d3b8b33d14ea2a1b5284917e)), refs [#73](https://github.com/VinylStage/saju-mcp-dashboards/issues/73)

## [2.0.0](https://github.com/VinylStage/saju-mcp-dashboards/compare/v1.2.0...v2.0.0) (2026-12-20)


### ⚠ BREAKING CHANGES

* **worker:** users must reconnect the connector and accept the new consent screen.
* **worker:** existing connections get 403 until the user disconnects and reconnects the connector in Claude and accepts the consent screen.
* **worker:** self-hosted servers must set the Worker vars PRIVACY_OPERATOR and PRIVACY_CONTACT and run `wrangler d1 migrations apply <db> --remote` (adds the consents table) before deploying, or sign-in stops with a configuration error.

### Features

* **worker:** require privacy-policy consent and document self-hosting ([#66](https://github.com/VinylStage/saju-mcp-dashboards/issues/66)) ([598dcec](https://github.com/VinylStage/saju-mcp-dashboards/commit/598dcec33d60d8793480e53c8d3211f857f0a587)), refs [#65](https://github.com/VinylStage/saju-mcp-dashboards/issues/65)


### Bug Fixes

* **worker:** block MCP tokens without consent to the current privacy policy ([#69](https://github.com/VinylStage/saju-mcp-dashboards/issues/69)) ([f711b7a](https://github.com/VinylStage/saju-mcp-dashboards/commit/f711b7adadeed96da7dae507efbefe64c9dd127e)), refs [#68](https://github.com/VinylStage/saju-mcp-dashboards/issues/68)
* **worker:** separate overseas-transfer consent, allow deletion without consent, force https ([#71](https://github.com/VinylStage/saju-mcp-dashboards/issues/71)) ([f74ee55](https://github.com/VinylStage/saju-mcp-dashboards/commit/f74ee55b5103d52b84b20157ed07404601afa393)), refs [#70](https://github.com/VinylStage/saju-mcp-dashboards/issues/70)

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
