羊了个犟 — 蓬松羊 V2.0 一键验收工具 Windows 测试工程（独立测试版本）
================================================================
日期：2026-12-07｜工具版本：sheep-acceptance v1.1.1
对应技术方案：files/蓬松羊V2.0一键验收工具-技术方案-2026-12-07.md
本包 = 正式工程 yang-liao-ge-jiang-v2 的完整复制 + 蓬松羊接入改动 + 一键验收工具
（只改测试区，正式工程未动）。
本版 v1.1.1：修正 ChatGPT 复审 v1.1.0 发现的两处缺陷（E6a 缺失 Sheep 节点不再判通过、
动画采样 3 点→5 点 0%/25%/50%/75%/100%），详见检测报告 v1.1.1
（files/蓬松羊V2.0一键验收工具-检测报告-v1.1.1-2026-12-07.md）。

包内内容
--------
- assets/：第一关完整工程文件；蓬松羊模型在 assets/resources/sheep/fluffy-sheep-v2.glb
  （415,784 字节，SHA-256 96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d，与原始 V2.0 一致）
- tools/acceptance/：Node 静态一键检查器（accept.mjs + glb-check.mjs + README.md），A 级
- extensions/sheep-acceptance/：Creator 3.8.6 编辑器扩展（package.json + main.js + scene.js），B/C 级
- tools/verify/：Node 扫测；tools/typecheck/：tsc 类型检查
- package.json：唯一依赖 typescript ^5.6.3（devDependencies）
- 本包不含 node_modules（原 Linux 工作区的 node_modules 是指向正式工程的符号链接，
  Windows 上无效；按下面步骤重装即可），不含任何 .meta 文件（Creator 导入时自动生成），
  不含 tools/acceptance/out/（验收报告由你在 Windows 上运行后本地生成）。

1) 一键验收（新增，推荐先跑）
--------------------------------
A 级（静态，不用开 Creator）：
  cd yang-liao-ge-jiang-v2-sheep-test
  node tools/acceptance/accept.mjs
  看最后一行：A 级（静态文件检查）：通过，且失败 0 项 → A 级通过。
  报告在 tools/acceptance/out/accept-*.md（.json 机器读，.log 是原始日志）。

B/C 级（Creator 内）：
  1. Cocos Creator 3.8.6 打开本文件夹，等导入完成。
  2. 首次使用：扩展 → 扩展管理器 → 项目 → sheep-acceptance → 启用。
  3. 菜单：羊了个犟 → 蓬松羊 V2.0 一键验收，等弹出报告路径，打开 tools/acceptance/out/accept-extension-*.md。
  4. 报告里 B 级、C 级（采样部分）各有一行结论；标“尚未验证”的项按 tools/acceptance/README.md §三 手动做。
  详细操作见 tools/acceptance/README.md（每步点哪里、看到什么算成功、失败怎么办）。

注意：A 级通过绝不代表 B/C/D 级通过；四级结论各自独立。
D 级（真机性能：Draw Call / FPS / 内存 / 包体）须真机实测，见 README.md §三。
抽样不能替代完整动画视觉验收：采样只在 0%/25%/50%/75%/100% 五个时刻进行，
动画全程的视觉正确性须在预览里人工看全程（README.md §三 R3–R6）。

2) 在 Creator 里打开（Windows）
-------------------------------
1. Cocos Creator 3.8.6 → 打开本文件夹 yang-liao-ge-jiang-v2-sheep-test；确认无红色报错。
2. 资源管理器确认 assets/resources/sheep/fluffy-sheep-v2.glb 已导入（旁边出现 .meta）；
   点开核对：29 网格 / 9 骨骼 / 6 动画 / 5 材质；根节点在原点、朝向相机（脸朝 +Z）、蹄底贴地。
3. 打开第一关场景 level1-first-stubborn.scene：Sheep 节点下不应有多余模型节点
   （模型是运行时由 SheepView 动态挂载的，场景里没有模型节点是正常的）。
   注意：本包默认不含场景文件（场景只在 Windows 正式工程里），须从正式工程复制
   assets/scenes/level1-first-stubborn.scene 到本包 assets/scenes/ 下再打开。
4. 点 ▶ 预览运行，观察：羊是模型形象（不是白球）；开局 intro 播一次约 1.5s 后回待机；
   首次触摸立即打断 intro 正常进蓄力；按住蓄力身体压低后仰随蓄力比加深；松手切 sprint；
   落地压扁回弹一次；失败重生播 respawn_sheepish（蔫→不服气抬头）；胜利后回 idle 待机。
5. 记录 Creator Profiler 的 Draw Call / 帧率 / 内存，与白球版对照；微信开发者工具构建看包体增量。
   详细验收清单与每一步的通过标准，见验收操作说明
   files/蓬松羊V2.0接入-Windows验收操作说明-2026-12-07.md。

3) 在 Windows 命令行跑 Node 测试（可选，与 Creator 验收互补）
---------------------------------------------------------------
   cd yang-liao-ge-jiang-v2-sheep-test
   npm install            （只装 typescript，用于 tsc；约几十 MB）
   npx tsc -p tools/typecheck/tsconfig.json --noEmit
   npx tsc -p tools/typecheck/tsconfig.json
   npm test               （180 项）
   node tools/verify/sweep-v2-data.mjs       （80 项）
   node tools/verify/sweep-v2-failfloat.mjs   （109 项）
   node tools/verify/sweep-v2-flow-logic.mjs  （45 项）
   node tools/verify/sweep-v2-flow.mjs        （202 项）
   node tools/verify/sweep-v2-fxroot.mjs      （35 项）
   node tools/verify/sweep-v2-ground.mjs      （42 项）
   node tools/verify/sweep-v2-hud.mjs         （11 项）
   node tools/verify/sweep-v2-levelview.mjs   （31 项）
   node tools/verify/sweep-v2-sheep.mjs       （48 项，蓬松羊接入）
   node tools/verify/sweep-v2-stepper.mjs     （108 项）
   node tools/verify/sweep-v2-acceptance.mjs  （79 项，验收工具 v1.1.1 专项）
   合计 970 项（npm test 180 + sweep-v2 790），加验收工具后 Linux 已重跑全过、0 失败。

4) 回退
--------
- 回到白球版：删掉 assets/resources/sheep/fluffy-sheep-v2.glb，
  或把 assets/scripts/components/SheepView.ts 换回正式工程原版即可
  （resources.load 失败时自动保持白球）。
- 彻底撤销：直接删除本文件夹；正式工程从未被改动，无需恢复。
- 正式工程采纳接入改动，须 ChatGPT 技术审核 + 用户明确批准，本包不代替审批。
