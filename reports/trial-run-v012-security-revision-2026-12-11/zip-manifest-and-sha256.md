# v0.1.2 安全修订 · 更新后的 manifest 与 SHA-256

> **本轮未重建、未推送试验 ZIP。** 下面的 manifest 是安全修订后
>  package 内容的核对清单（main.js / scene.js 为修订后版本，
> package.json / layout-trial.json 未动）；v0.1.2 ZIP 本身未变，
> 其 SHA-256 仍为旧值。若 ChatGPT 审核通过、需要重建 ZIP，
> 须按此 manifest 重新打包并再次 `sha256sum -c` 核对。

## 修订后 package 内容（SHA-256）

| 文件 | 行数 | SHA-256 |
|---|---|---|
| `ylgj-scene-trial/main.js` | 1097 | `af9182a1246b828acc2b1beb87f4d0768d98f50efc7a0f75985ea309c5b2090c` |
| `ylgj-scene-trial/scene.js` | 261 | `1009123c922c0709227a0a595107260744f06cf72ae0dae751e0a3328ec4a1ff` |
| `ylgj-scene-trial/package.json` | v0.1.2 | `4ce858524df564afc2cb089b8d2e10601e8f83d09cbbdbc179ffa3d9ffbb3813` |
| `ylgj-scene-trial/layout-trial.json` | 未动 | `0a8f326e1da7c944fbb6c637f6ba807f5f2fa4be685bfa3d0d6f60f80d88b635` |

## v0.1.2 ZIP（未重建、未推送，本轮不提供新 ZIP）

- 文件名：`ylgj-trial-run-ground-v4-2026-12-11-v012.zip`
- 大小：64658 字节
- SHA-256：`4a7bcba7b6555d0c6a0adbef7a5b056656b02e9af706cc0ede5cddb2da1cf37a`
- 注意：该 ZIP 内仍是安全修订前的代码（main.js 1075 行、scene.js 255 行），
  不要用它验证本次修订；本次修订的代码以本目录 `main.js` / `scene.js` 为准。
