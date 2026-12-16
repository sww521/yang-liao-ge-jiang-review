# YLJ-006 阶段A A4/A5 验收报告（待 ChatGPT 独立审查）

状态：用户于 2026-12-16 下午在 Windows Creator 3.8.6 编辑器预览亲自操作两包并回传 Console 全文日志；执行者按日志逐项判定如下，**不自宣最终通过**，提交 ChatGPT 独立审查。未进入阶段B，未改代码/物理/场景。本报告为工程验收整理，不包装成产品进步；已读仓库 `AGENTS.md`，11 号纲领不改变本验收授权边界。

## 基线与证据

- 基线 Commit：`b6038a671795844e23e3a78ee618b7bd655b2716`；测试包交付 HEAD：`257ffb4943cce150a4a3179f65a9bd25ec3ff371`。
- 正常包 `yang-liao-ge-jiang-A4-NORMAL-model.zip`：197893 字节，SHA256 `d030dd706361e452150485d6f7d43ee2a03562159dd91c88167021a2e51933f6`（交付时实算，见测试包交付报告）。
- 回退包 `yang-liao-ge-jiang-A4-FALLBACK-load-fail.zip`：198411 字节，SHA256 `86064c80ef1ee213bc7914de9669f72a6ff891966cbf78f5d9850e63c7c9399e`（同上）。
- 正常包日志 `reports/YLJ006-STAGE-A-A4-A5-NORMAL-LOG-2026-12-16.txt`：401480 字节，SHA256 `efe3a3b9682cf9da7252e35a5c1b376d5f17db17bde1fdd0f921517de92b7e27`，日志时段 2026-12-16 15:15:19–15:27:18（Asia/Shanghai），含两轮预览 runId `YLJ006-20261216072323-7396`、`YLJ006-20261216072501-0f9d`。
- 回退包日志 `reports/YLJ006-STAGE-A-A4-A5-FALLBACK-LOG-2026-12-16.txt`：195194 字节，SHA256 `a68c5685d6192c75123713858c0bc99d08c36b152454f0a7e33b3045f57da412`，日志时段 2026-12-16 15:29:00–15:31:26，runId `YLJ006-20261216073033-786f`。
- 场景均为 `Level1RingIsland`（日志 `[SCENE] adopt` 记录 Ground/Step1/Step2/Platform/CrateA/CrateB/Pillar/Sheep）。日志中工程路径为用户电脑 `D:\桌面文件\羊测试\yang-liao-ge-jiang-A4-NORMAL-model\...`，与测试包对应。
- 截图：本轮未随附截图文件入仓；画面项（毛绒羊/盒体羊显示）依据用户操作目测与日志关键行判定，日志为主要证据。此限制如实标注，不以日志冒充画面证据。

## 逐项判定（E3，Creator 3.8.6 编辑器预览）

| 项目 | 结果 | 日志证据 |
|---|---|---|
| A4正常：毛绒羊显示、盒体隐藏、MODEL-MOUNTED | 通过 | 两轮预览各 1 条 `[STAGE-A] MODEL-MOUNTED hierarchy=Sheep>sheep-visual>fluffy-sheep-runtime>FluffySheep fluffyFound=true scale=1 y=-0.6499999999999999 yaw=180 boxPlaceholderHidden=true animationControl=none`（15:23:24、15:25:01）；MODEL-LOAD-FAILED 0 条 |
| A4回退：盒体自动显示、MODEL-LOAD-FAILED、移动跳跃正常 | 通过 | 1 条 `[STAGE-A] MODEL-LOAD-FAILED path=sheep/fluffy-sheep-runtime-MISSING-A4-TEST error=Error: Bundle resources doesn't contain sheep/fluffy-sheep-runtime-MISSING-A4-TEST fallback=box-placeholder-visible`（15:30:33）；MODEL-MOUNTED 0 条；TICK 25 条含 move/idle/jump-up/fall，grounded=true 20 条（TICK 口径） |
| A5 Step1顶面站立 | 通过 | Step1 pos=(6,0.25,-4) size=(4,0.5,4)，顶面 y=0.5；15:25:21 state=idle pos=(5.21,1.15,-3.67) grounded=true（羊中心=顶面+0.65，坐标在 Step1 范围内） |
| A5 Step2顶面站立 | 通过 | Step2 pos=(11,0.75,-4) size=(4,1.5,4)，顶面 y=1.5；15:25:25、15:25:27 state=idle pos=(10.79,2.15,-3.67) grounded=true vel=0 |
| A5 Platform顶面站立 | 通过 | Platform pos=(11,0.75,3) size=(5,1.5,5)，顶面 y=1.5；15:25:38、15:25:40 state=idle pos=(11.31,2.15,2.57) grounded=true vel=0（坐标在 Platform 范围内） |
| A5 贴墙连续行走一圈 | 通过（见限制说明） | 15:25:42–15:26:33 TICK 轨迹沿地面四边连续行走：东侧 x≈17.72、北侧 z≈11.63、西侧 x≈-17.62、南侧 z≈-11.28 后回到东侧，全程 y=0.65、euler=(0.0,0.0,0.0)；其后 15:26:37–15:27:12 在 Platform 周边继续移动。未见穿透/卡死/翻滚记录 |
| A5 回归确认（移动/跳跃/落地/相机） | 移动/跳跃/落地通过；相机为用户目测 | 正常包 TICK 111 条：idle/move/jump-up/fall 均有，grounded=true 106 条（TICK 口径）；全部 339 条 euler 记录均为 (0.0,0.0,0.0)，无翻滚。相机跟随日志无直接记录，依据用户操作目测，未单独录屏 |

## 异常与限制（如实记录）

1. 正常包日志含 3 条导入 Warning（三个场景 importer version lower，15:15:36）与 2 条 `[PreviewInEditor] IPC message has been lost` Warning（15:24:57、15:27:18，停止预览时）；回退包含 1 条同类 IPC Warning（15:31:25）。两日志均无 ` - error:` 级别行；MODEL-LOAD-FAILED 为回退包预期日志，非红字报错。IPC Warning 与此前 DIAG07 记录的现象一致，只记录不归因。
2. 贴墙一圈的日志轨迹主要沿地面边界四边行走，并非指南所写贴 Platform/Pillar 四面逐面行走的录屏证据；判定依据为轨迹连续、未穿透/卡死/翻滚加用户目测。审查方如认为须严格按指南补录屏，此项可降级为部分通过再补测，执行者不自行放宽标准。
3. 正常包第一轮预览（15:23:23 起）羊长时间 idle 于出生点，第二轮（15:25:01 起）完成移动/跳跃/台阶/平台/贴边行走；判定以第二轮为主，第一轮 MODEL-MOUNTED 作为重复证据。
4. RUN-END 仍 UNVERIFIED（既有结论不变，本轮未测）；骨骼动画播放、触屏、微信真机未测，不在本轮范围。

## 结论

A4 正常/回退、A5 Step1/Step2/Platform 顶面站立均有 E3 日志证据支持通过；贴墙一圈与相机跟随为日志轨迹加用户目测支持，限制已标注。阶段A 是否整体通过、是否可进入阶段B，待 ChatGPT 独立审查与用户新授权，执行者不自宣通过、不启动阶段B。
