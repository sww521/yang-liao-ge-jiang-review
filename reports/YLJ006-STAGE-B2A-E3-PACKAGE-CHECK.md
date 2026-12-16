# B2a E3 测试包完整性校验报告
依据：B2a 最终代码审查通过 f50d993ca5e2aeb1e4d33f0f3d7237eb3e3dabc4；B1 冻结 579f16cf9a4405359942a20998e82bfe9eabc29b。YLJ-006 临时灰盒，与正式工程 YLJ-001 分离。
本轮只加文档（B2A-E3-GUIDE/CHECKLIST/RECORD-TEMPLATE），未改任何代码/场景/Prefab/GLB/Meta/物理。
- ZIP reports/yang-liao-ge-jiang-STAGE-B2A.zip：229216 字节，SHA256 9fbcfa4c99f51d8cd28f12570c3e0037b1d5779c68706c4c60dd2fa734c6896c，顶层文件夹 yang-liao-ge-jiang-STAGE-B2A，58 条目（50 文件）。
- 全新解压 sha256sum -c SHA256SUMS.txt：49/49 OK。
- 代码零改动：GreyboxMain.ts、SheepAnimController.ts 与审查通过源码抽取逐字节 IDENTICAL。
- 场景 Level1RingIsland.scene SHA256 1ee4f331…；Prefab dfe9b7bb…；GLB 96e75c59…；GLB.meta 535f3d43…（与阶段A基准一致）。
- package.json creator.version=3.8.6；场景入口 assets/scenes/Level1RingIsland.scene，编辑器预览。
- 已知缺口如实标注：单项开关无手动按键（仅代码接口，E2 已验），E3 第13项记 E2已验/E3无按键，不要求用户改代码；耳朵微动强制关闭为预期。
- Gemini（3.6-flash，用户当次批准）反方意见采纳：日志≠画面通过、看不清写无法确认、连续打断项；不采纳让用户 Console 敲代码测单项开关（违零基础/不改代码）。
状态：测试包待 ChatGPT 审查，合格后用户才 Creator E3；不自宣 E3 通过，E2 不冒充 E3。
