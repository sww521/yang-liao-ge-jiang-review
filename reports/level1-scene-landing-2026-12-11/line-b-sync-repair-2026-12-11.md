# 线 B 同步修复记录（2026-12-11）

## 结论

- 协调员汇总报告记录的三项线间未对齐中，两项机械同步问题（①扩展 layout.json 引用 v1 旗/蘑菇、③接线文件数据源为布局 v1）已修复并逐项核对通过；第 ② 项（线 D 契约 B1–B10）只做“未实现”标注，未擅自实施。
- 核对：`node --check` 3 文件通过；`tsc --noEmit --strict` TSC_EXIT=0；修复范围内 v1 旗/蘑菇资产名与裸 v1 布局引用 grep 0 残留；接线静态表 62 行与布局 v2 逐项比对 0 差异；原件 SHA 全部未变。
- 本文件只记录本次修复，不重写协调员汇总报告。修复完成，停下等 ChatGPT 审核。本轮不推送、不发 Release。

## 修复方法

- 每处替换先按出现次数断言（计数不符即停、不落盘），再写入；中途两次因断言不符停下（README 表格内资产名无反引号、两处“源自”一处有反引号一处无），均未产生半改文件，核对原文后修正模式重做。
- 只改线 B/线 E 的引用与标注，不改线 A 布局 v2、不改线 C 映射表、不改线 D 契约、不改任何原件、不碰正式工程、不改物理/碰撞/玩法。

## 一、修复 1：线 B 引用 v2 资产

- 依据：先读扩展 main.js 确认 asset 字段解析方式——`main.js` 以 `name + '.glb'` 解析 asset 字段（`ASSET_TO_GLB` 映射），故改 asset 名即改 GLB 源；再读线 C 映射表 C01/C02 确认 v2 正确引用形式为 `finish-flag-n3-v2` / `mushroom-v2`，与修复后引用一致，线 C 未动。
- 改动：
  - `line-b/extension/ylgj-prefab-auto/layout.json`：旗 1 处 `finish-flag-n3` → `finish-flag-n3-v2`；蘑菇 4 处 `mushroom` → `mushroom-v2`；meta 的 `source` 改为 `level1-layout-v2-corrected.json (95 instances)`、`source_sha256` 改为 v2 全值 `31a543c9…`；note 追加一行说明旗/蘑菇已同步 v2、弹簧视觉偏移与 B/C 材质标注未随 layout.json 携带（见“仍待裁决”第 2 条）。
  - `line-b/extension/ylgj-prefab-auto/main.js`：第 6/270 行数据源陈述改为 v2 文件名；第 63/91 行第 2 批旗名、第 79/93 行第 4 批蘑菇名改为 v2。
  - `line-b/extension/README-windows.md`：第 47/141 行旗名、第 50/143 行蘑菇名改为 v2；第 276/303 行“源自”改为 v2 文件名；第 190–191 行旗差距条改为“终点旗已由线 A 修正为 v2 三角旗（待 ChatGPT 审核）”。
  - `line-b/extension/checklist.md`：第 95–96 行源文件与 SHA 改为 v2；第 179 行旗差距条同上改为 v2 已交付待审核。
  - `line-b/auto-assembly-design-2026-12-11.md`：第 9 行依据改为修正后布局数据（v2 文件名、SHA `31a543c9…`）；第 80/82 行分批表旗/蘑菇名改为 v2；§3（第 96–99 行）唯一数据源改为 v2 文件名与全值 SHA；§5.2（第 178–180 行）“组装与接线暂用已生产的矩形旗资产”改为“改用 v2 资产（`level1/finish-flag-n3-v2`），待 ChatGPT 审核”。
- 试验包 `line-b/trial/ylgj-scene-trial/layout-trial.json` 与 trial main.js 无旗/蘑菇引用，不改（SHA 与交付记录一致，见下）。

## 二、修复 3：接线数据源改为布局 v2

- 改动：
  - `line-b/runtime-wiring/level1-assembly-layout.ts`：第 10 行数据源改为 `level1-layout-v2-corrected.json`（95 实例，SHA `31a543c9…`）；`LEVEL1_PROP_PATHS` 中 `finishFlagN3` 改为 `level1/finish-flag-n3-v2`、`mushroom` 改为 `level1/mushroom-v2`；第 49/127/163 行 `level1-layout.json` 字样改为 v2 文件名；第 96–98 行旗注释与第 165–166 行蘑菇注释更新为“v2 已交付”。
  - `line-b/runtime-wiring/level1-assembly-wiring-2026-12-11.md`：第 18/21/24 行数据源与资产名同理改为 v2；§四验证项中弹簧条改为“按布局 v2 呈现（visual_offset_logic_y=20，底座盘落在地面顶面；逻辑 y 仍是 40）；偏移由扩展组装还是接线分支落实，待线 B 方案定”；终点旗条改为“形状核对已定纯红三角旗（线 A 已交付 v2 三角旗 finish-flag-n3-v2，待 ChatGPT 审核）”。
  - `line-e/windows-operation-guide-2026-12-11.md`：第 205/209 行旗 GLB 与 Prefab 路径、第 230/231 行蘑菇 GLB 与 Prefab 路径改为 v2；第 237/428 行数据源改为 v2 文件名与 line-a 路径。

## 三、标注 2：线 D 契约 B1–B10（未实现，只标注）

- 核实：修复前 grep 确认 E19/E20/E21、R2/R3/R4/R5、“B1/契约”在线 B 代码（main.js/scene.js/trial main.js）与文档中均为 0 处。
- 标注位置（两处，只写标注，不改代码）：
  - `line-b/unverified-list-2026-12-11.md` 末新增“七、线 D 契约 B1–B10（未实现）”一节：写明契约由线 D 定义（回退方案 §5 清单与 §1 日志文本表）、v0.4.0 未实现；逐条列 B1–B10 摘要；逐字列出 E19/E20/E21、R2–R5 新日志文本；写明是否由线 B 实现等 ChatGPT 裁决。
  - `line-b/auto-assembly-design-2026-12-11.md` 末新增“§12 线 D 契约 B1–B10（未实现，等 ChatGPT 裁决）”一节：同上摘要，新日志文本逐字见未验证清单 §七与线 D 回退方案 §1。
- 标注后复核：E19/E20/E21 在线 B 中只出现在上述两节标注处；三份代码文件（扩展 main.js/scene.js、试验包 main.js）中 E19/E20/E21/R2/R3/R4/R5 仍为 0 处——契约未实现的状态没有变，只是从“未标注”变为“已标注未实现”。

## 四、逐文件改动（改前 → 改后 SHA-256）

改前 SHA 取自线 B 交付报告 §二文件表（线 E 改前 SHA 协调员汇总仅记前 12 位 `abf73cde8d16…`，全值未留存）。

| 文件 | 行数（前 → 后） | 改前 SHA-256 | 改后 SHA-256 |
|---|---|---|---|
| `line-b/extension/ylgj-prefab-auto/layout.json` | 889 → 889 | `bb51c88c8925d3c067d81d73be1e6c0d500577be32e8d13b8667f94aea93d809` | `55a75641cb6b9fbabcc5f0f465c7a77581d35fdac04785827bb5d8fe35c1d38d` |
| `line-b/extension/ylgj-prefab-auto/main.js` | 1272 → 1272 | `7a0a8c1144434ceb7bb1480121e5761e4ffaea2488a4dfcbf4c44e59869e4527` | `b440e32fbaa756454e36695316f237bb30703bfcd708812435f9d6da7ee3d250` |
| `line-b/extension/README-windows.md` | 311 → 310 | `3976af80b10345a57b16d18bf10101e8985e5712b8905e13e840c35758138f14` | `1e2016b5baf404011cf0bc7d0d7726d028dc25fa6f5f0c0cae74f5e65260ff63` |
| `line-b/extension/checklist.md` | 181 → 180 | `ff401bcb11831fba4599991f05c33561b8ca448923fb1380fb58268b6c1834b8` | `29e2a9b18b08ae74ff21e91b7eb3585b76e512248c716aa566c0a398fe40816b` |
| `line-b/auto-assembly-design-2026-12-11.md` | 480 → 486 | `7579f696320a4cd5c4d730f50878c45a51b3bfc6dc45439e3645ef6ae74b9c77` | `c46d825368842ba3fb318e6fdb96505180a0bd6eec7fbb40c0c6751603382e5d` |
| `line-b/runtime-wiring/level1-assembly-layout.ts` | 236 → 236 | `94720549e544f513905a4a6f28fe0a02158f8ede57080e3e984a8e2cc99fd665` | `280d606e1b1e28e167ba6c17c99a830019069ebfac405e2f76125f469f4ea61e` |
| `line-b/runtime-wiring/level1-assembly-wiring-2026-12-11.md` | 144 → 145 | `bb84c561d104196bf179c6c8297e0fd66b7ced2b05649b307db334456ca7220b` | `6c628d2f31efc9bbe8a04ed8167dedcec5954ebb133708971ba74426b68ddebb` |
| `line-e/windows-operation-guide-2026-12-11.md` | 429 → 429 | `abf73cde8d16…`（仅前 12 位） | `1cf120af468b829048601b077ce2f793e3b4042bd56ea2b75cf74004d4ef3aeb` |
| `line-b/unverified-list-2026-12-11.md` | 68 → 92 | `f91148adea25791e0d3f59f9c0dff0d499dbf33abfa02c96ec24cb8e03056335` | `a79501d1d7660f8835b48e40b7fc7a9103ffca661b413d20b62f69864643fbfc` |

行数变化说明：README/checklist 各 −1 行（两行写法的旗差距条改为一行）；设计文档 +6 行（§5.2 改写 +1 行、新增 §12 共 5 行）；接线说明 +1 行（弹簧验证条 2 行改为 3 行）；未验证清单 +24 行（新增 §七）。

## 五、核对结果

1. `node --check`：扩展 main.js、scene.js、试验包 main.js 全部通过。
2. `tsc --noEmit --strict`：TSC_EXIT=0。方法：测试工程 TypeScript 5.6.3（`~/workspace/cocos/yang-liao-ge-jiang-v2-sheep-test/node_modules/.bin/tsc`），在 `/tmp/line-b-sync-tsc/` 隔离编译（接线文件 + 真实 `types.ts`）。任务书提到的 `/tmp/mesh-swap-tsc/cc-stub.d.ts` 已不存在（/tmp 被清），本轮未用桩声明，改用真实 `types.ts`（测试工程 `assets/scripts/core/types.ts`，无 import 的纯 TS，含 `LevelDef`；隔离编译副本 SHA `42095fa9…` 与工程原件一致）。局限：`types.ts` 是真实工程类型文件，不是 Creator 官方类型声明；tsc 通过只证明类型层面无错，不证明 Creator 编辑器/运行时行为。
3. grep 0 残留（修复范围：线 B 扩展/设计文档/接线/未验证清单/试验包 + 线 E）：v1 旗/蘑菇资产名（`finish-flag-n3`、`mushroom`，不含 `-v2`）0 处；裸 v1 布局文件名（`level1-layout.json`）与 v1 SHA（`903bfec7…`）0 处。
4. 扩展 layout.json：JSON 合法；88 实例；旗 `finish-flag-n3-v2` ×1、蘑菇 `mushroom-v2` ×4；meta 的 source 与 source_sha256 已为 v2（SHA 全值 `31a543c9613f156152f4f3ed07c3e7591532faaaa7bf6a9fef8681ac22cedc65`）。
5. 接线与布局 v2 一致性：接线静态表 62 行（背景 22 + 装饰 40）与 v2 逐项比对 0 差异（asset 路径、x、y、depth、scale 全对）；蘑菇静态行 4 行；v2 中蘑菇为 `mushroom-v2` ×4（decor-29..32）、旗为 `finish-flag-n3-v2` ×1（finish-flag）；v2 唯一无资产实例为 `floater-b-greybox`（灰盒，符合排除约定）。机关道具 9 个坐标与测试工程 `first-level.ts` FIRST_LEVEL_V2（只读）逐项一致：旗 (3760,240)、星星 (1670,180)、检查点 A (1260,60)、B (2340,60)、C (3050,160)、石柱 (620,60)、弹簧 (1480/2370/3480, y=40)；`propPlacements` 取 `level.mechanisms` 运行时推导，非静态表。
6. 原件未动：原布局 `903bfec7…`、V2.1 GLB `01fbb4ea…`、v1 旗 GLB `88d421e7…`、v1 蘑菇 GLB `060f26c0…`、v0.3.0 五文件（main.js `60e2b81e…`、scene.js `85587b1f…`、package.json `cef2b455…`、README `0939af25…`、checklist `e895ead9…`）全部与交付时记录一致；协调员汇总报告 SHA `97170c59…`（251 行）未动；线 B 汇报 `line-b-report-2026-12-11.md` 未动；正式工程未访问；测试工程文件只读（`types.ts` 仅复制到 /tmp 做编译，未改工程内文件）。

## 六、有意未改的项（修复范围外，均为历史/对照记录）

- 线 C 映射表：v1 旗/蘑菇行（B04 与蘑菇行）与 C01/C02 v2 行并存，属映射表自身的历史对照；C01/C02 的 v2 路径与修复后引用一致，按边界未动线 C。
- 线 A 差异说明：v1↔v2 对照表与 v1 文件名均为 v1→v2 差异说明本身，未动。
- 线 D 回退方案：§2.2/B9/§4 表中重取步骤仍写 v1 文件名 `level1-layout.json`（见“仍待裁决”第 3 条）；契约文本本身未动。
- 协调员汇总报告与线 B 汇报：记录的是交付时状态与未对齐发现，未重写。
- 试验包两处：`layout-trial.json:3` 的 source 标签（`level1-layout.json, ground-v4 only`，试验包只含 ground-v4，v1/v2 地面数据相同）与 trial `main.js:211` 注释（“源自 level1-layout.json 的 88 个运行时实例”，已过期）；试验包两文件 SHA 与交付记录一致（`0a8f326e…` / `a55666e2…`），未改。
- 设计文档 §11 样板对照与试验包 `expected-results-trial.md:100` 的“生产资产矩形旗/红帽” prose 是交付时对照记录，未改；线 B 报告 §四“原件 SHA 抽查”表是交付时历史记录，未改。

## 七、仍待 ChatGPT 裁决的事项

1. 线 D 契约 B1–B10 是否由线 B 实现、实现范围与顺序（本轮只标注，未实现）。
2. 弹簧视觉偏移落实：扩展 layout.json 与 main.js 均无 `visual_offset_logic_y` 字段处理，弹簧按 layout y=40 直放；同理浮岛 B/C 材质标注（B 底深色带、C 顶亮边）只在 v2 的 `visual_overrides` 里，扩展 layout.json 未携带。线 A 差异说明 §8 已写明落实偏移是线 B 组装实现责任，待裁决。
3. 线 D 回退方案重取步骤仍写 v1 文件名，是否同步为 v2（本轮按边界未改线 D）。
4. 试验包两处有意未改的标签/注释（见 §六）是否改。
5. 其余落地准备待决项（浮岛 B/C 交叠、远山/天空统一方案、羊脸三选一、G1 接缝等）与本轮无关，仍按汇总报告待 ChatGPT 审核。
