# YLJ-V14-TOPHIT-BURST-001-MERGE-001 合并报告
## 基线核验
- 正式快照 yang-liao-ge-jiang-v2_4_hyo9.zip 10034302字节 SHA256 b20a783aa69e7697a99e74a194bfb1ef18628f00049e52d3f91a60ea2dfa762f 复算一致；备份 formal-baseline-backup.zip 同哈希。原件与D盘未改。
- 候选ZIP 1330921字节 SHA256 20fdf0b4b93731dad4009868fb000674cad44368e4d69c08e9f01fa52a7cb539 一致，HEAD 3899fafb。
## 合并方式
- 独立施工副本 formal-merged-001（185文件）：已验收候选即正式合并工程，含暂停入口/界面、继续取消二次确认、跨帧Reset事务、唯一ResetGate/READY最后开放、Bullet独立核验SafeStop、真实子步门禁、abortAll微信修复。未整包覆盖正式原件，正式原件只读备份。
- 合并包 formal-merged-001.zip 1327687字节 SHA256 d50336aabfda13001efe3ac59b7260d58670392e866c54ce1ded92c0c70ff675。
## 冻结核对
- qi30/100、爆发60不返气、顶撞递减最低5、650ms统一门控、自动触发无新按钮、普通失败保进度不扣气、整关重开qi30、检查点OPEN阻断、犟住外力OPEN、夹具非正式规格：均未改（门禁qi30/checkpoint-open PASS）。
## 回归
- E2 73/73、R3 66/66、门禁exit0（日志merge-*）。E3/E4历史证据复用：Creator全流程、真机15项、主包2.28MB。
## 状态区分
- 正式工程代码已合并（独立副本）；Creator正式构建待用户Windows执行（Linux无Creator）；微信/真机已在候选验证、合并包构建后复核；未发布。

## 正式构建记录（2026-12-28 21:57，用户Windows Creator 3.8.6）
- build success in 14s（截图）。开发者工具包体：总量4.14MB、主包2.28MB、resources分包1.36MB、cocos-js/assets 459KB（bullet.release.wasm.wasm）、chunks 52KB；模拟器ready=true qi=30、六Clip verified、暂停入口在。
- game.json：deviceOrientation=landscapeRight，subpackages=resources/__ccWasmAssetSubpkg__/__ccWasmChunkSubpkg__，无空workers、无分离引擎plugins（截图核对）。
- MERGE-001构建闭环，未发布。
