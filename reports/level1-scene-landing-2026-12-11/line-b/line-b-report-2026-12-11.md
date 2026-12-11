# 线 B 汇报：自动组装方案与最小可运行试验包（2026-12-11）

- 任务：Cocos Creator 3.8.6 自动组装方案与最小可运行试验包（核心线）。
- 状态：**已完成，停下等 ChatGPT 审核。不推送、不发 Release。**
- 工作区：`hidden_files/level1-scene-landing-2026-12-11/line-b/`（全部新目录，
  不得覆盖任何已交付文件，未覆盖 Prefab 扩展 v0.3.0）。

## 一、结论（先给结果）

- 自动组装分两层：① 编辑器层（已交付代码）：扩展 v0.4.0 把 29 个 GLB 转同名
  Prefab（4 批、逐批人工确认门控），再按内置 layout.json 在专用预览场景
  自动建分层父节点、摆放 88 个实例；② 运行时层（只给提案，不实施）：
  新数据模块 `level1-assembly-layout.ts`（纯函数，`tsc --noEmit` 通过，
  冒烟验证 props 9 / backdrop 22 / decor 40 / 合计 71）与精确接线说明，
  须 ChatGPT 审核通过 + 用户明确批准后才改 LevelView.ts / scene3d-layout.ts。
- 单资产试验包（独立扩展 `ylgj-scene-trial` v0.1.0）只做 ground-v4 全流程：
  建 Prefab → 摆 6 实例 → 核对 → 回退演练；试验包通过是跑批量与完整组装的前提。
- 7 张样板图已逐张看过，设计文档 §11 与试验包 `expected-results-trial.md` §3
  逐张写清对照什么、达到还是有差距，差距逐项列出；阶段二四项缺口原样保留，
  未写成已证明。终点旗已定纯红三角旗（生产资产矩形旗，差异待线 A 修正）；
  图 7 真实游戏距离档脸部可读性未证明，不得写成已证明。
- 最大未验证项仍是 v0.3.0 的两项：`scene:create-prefab` 在 3.8.6 是否生效；
  真实 `.glb.meta` 结构（0 个真实文件核对过）。新增发现：
  `contributions.scene` 字符串形在 3.8.6 是否被接受未核实——本版已改官方文档
  对象形消除该疑问，但对象形本身也须 Windows 实测确认。
- 任务执行中收到的新要求（用户 2026-12-11 11:43 再次强调，7 张样板图为准绳；
  《羊羊大师》参考视频已在本地 media_library 找到，属 D 线对照标准）已执行：
  设计文档与试验包文档补写了逐张对照节，已写完的部分未推倒重写，只追加对照
  内容并重新核对 SHA（见 §四）。

## 二、交付文件（文件名、行数、SHA-256）

| 文件 | 行数 | SHA-256 |
|---|---|---|
| `auto-assembly-design-2026-12-11.md` | 480 | `7579f696320a4cd5c4d730f50878c45a51b3bfc6dc45439e3645ef6ae74b9c77` |
| `extension/README-windows.md` | 311 | `3976af80b10345a57b16d18bf10101e8985e5712b8905e13e840c35758138f14` |
| `extension/checklist.md` | 181 | `ff401bcb11831fba4599991f05c33561b8ca448923fb1380fb58268b6c1834b8` |
| `extension/ylgj-prefab-auto/layout.json` | 889 | `bb51c88c8925d3c067d81d73be1e6c0d500577be32e8d13b8667f94aea93d809` |
| `extension/ylgj-prefab-auto/main.js` | 1272 | `7a0a8c1144434ceb7bb1480121e5761e4ffaea2488a4dfcbf4c44e59869e4527` |
| `extension/ylgj-prefab-auto/package.json` | 1（单行 JSON） | `93a04e47c95c8ef453c7e873b3de83d64faaa027eb461fefe98d1ba615801dce` |
| `extension/ylgj-prefab-auto/scene.js` | 256 | `921839f963a86072b593bf079aaf3287a37f591b4f210b2a0be29ea8f02b49df` |
| `runtime-wiring/level1-assembly-layout.ts` | 236 | `94720549e544f513905a4a6f28fe0a02158f8ede57080e3e984a8e2cc99fd665` |
| `runtime-wiring/level1-assembly-wiring-2026-12-11.md` | 144 | `bb84c561d104196bf179c6c8297e0fd66b7ced2b05649b307db334456ca7220b` |
| `trial/README-windows-trial.md` | 196 | `f32c16fff3a72a0663821291e52ba60c0cc1d62a2db62d3bc3fbbb7183094022` |
| `trial/checklist-trial.md` | 104 | `1bfcef7c16e67438f4767a69e9d18250597b57171b925514021982579f8ff006` |
| `trial/expected-results-trial.md` | 110 | `d9e3c7bf28dca6f94ae6cfd53cd4b768415bfab911a46336db47718b10d07ea9` |
| `trial/ylgj-scene-trial/layout-trial.json` | 67 | `0a8f326e1da7c944fbb6c637f6ba807f5f2fa4be685bfa3d0d6f60f80d88b635` |
| `trial/ylgj-scene-trial/main.js` | 899 | `a55666e23948e805c0dc66ad72dd56df109f2236ef23d8dab193e64d3b086ad8` |
| `trial/ylgj-scene-trial/package.json` | 1（单行 JSON） | `578a6a3be91e905e9f45fe341a2382d2ff4d0f1d7dd07ed3502a65ab7c407ddd` |
| `trial/ylgj-scene-trial/scene.js` | 250 | `a9f176e8ff62e7308c86d284a893b3bda04431d7699a6fb237f022f52692ea14` |
| `unverified-list-2026-12-11.md` | 68 | `f91148adea25791e0d3f59f9c0dff0d499dbf33abfa02c96ec24cb8e03056335` |
| `line-b-report-2026-12-11.md` | — | 本文件（汇报发出后行数与 SHA 以实际文件为准） |

## 三、验证结果（本机能做的已做，不能做的如实标注）

- `node --check` 通过：扩展 main.js / scene.js、试验包 main.js / scene.js（4 文件）。
- `package.json`、`layout.json`、`layout-trial.json` 均可 `JSON.parse` 解析。
- 菜单与导出一致性：扩展 9 项菜单的消息方法全部在 `exports.methods` 里；
  试验包 4 项菜单同上；`contributions.scene` 均为对象形。
- 内置布局数据：扩展 layout.json 88 实例 / 29 资产 / 分层 L0=13、L1=9、L2=10、
  L3=3、L4=13、L6=40；试验包 layout-trial.json 6 实例（ground-v4）。
- 接线模块：`tsc --noEmit --strict` 通过（TSC_EXIT=0，对真实 `types.ts` /
  `first-level.ts` 编译）；运行时冒烟：props 9（石柱 1、弹簧 3、终点旗 1、
  星星 1、检查点 3）、backdrop 22、decor 40、合计 71；星星 centerOrigin=true、
  位置 (1670,180)；弹簧 y=40。
- 官方文档核实（2026-12-11）：`execute-scene-script` 与 `contributions.scene`
  对象形已核实（官方手册 3.5 scene-script 页原文）；`scene:create-prefab`
  只在 2.4/3.0/3.3 版 FAQ 查到，3.8 版手册未查到；`query-asset-info` 有官方论坛
  官方人员回答证实；`Editor.Message.send('scene','create-prefab')` 与
  `asset-db refresh-asset` 查不到官方依据，标“未核实”。详见设计文档 §7。
- 未在 Windows 验证：扩展与试验包的全部运行行为（Prefab 创建、组装、回退、
  安全门、排除检查）、真实 `.glb.meta` 结构、运行时加载回退、M1/M2/M3。
  完整未验证清单见 `unverified-list-2026-12-11.md`（28 项）。

## 四、原件 SHA 抽查（未变）

| 原件 | SHA-256（本轮开始时 / 结束时一致） |
|---|---|
| `level1-scene-production-2026-12-11/scene/level1-layout.json` | `903bfec7ed678fd0f4c4b693ddbba211b302513f99596d3d40ca635c05391581`（与生产目录 `sha256.txt` 一致） |
| v0.3.0 `ylgj-prefab-auto/main.js` | `60e2b81e6fb2c542b0891ad0f9a520360b422cc82597aa84e8cace27b9cd6446` |
| v0.3.0 `ylgj-prefab-auto/scene.js` | `85587b1f1e238444f29bae50ac6ed7ace0c8561d60c24f1015324e9d1c3f5a1b` |
| v0.3.0 `ylgj-prefab-auto/package.json` | `cef2b4558dfec2c6c679f7c7887942f9577b2bc4ed16c792a0ad0d9276d640ee` |
| v0.3.0 `README-windows.md` | `0939af25f79ffedf70feca59d9690d18067d79ee8f267472b3244dfb7ea66ea9` |
| v0.3.0 `checklist.md` | `e895ead954010caae2d3a0451367bfd6dec0a9939527675e5214a1e5645b6dfe` |

- 测试工程文件（`scene3d-layout.ts`、`LevelView.ts`、`first-level.ts`）本轮只读，
  mtime 仍为 2026-12-10 / 2026-12-05，未修改。
- v0.3.0 目录、生产目录、测试工程、正式工程（未访问）均未动。

## 五、相对 v0.3.0 的改动（扩展 v0.4.0）

1. 资产 8 → 29 个，批量改为 4 批、逐批人工确认门控（试跑 → 第 1 批 → 第 2 批 →
   第 3 批 → 第 4 批；每批脚本校验通过只写 `batchN-pending.json`，人工确认
   （菜单 ⑧）后才写 `batchN-passed.json`）。
2. 新增预览组装（菜单 ⑥）与拆除回退（菜单 ⑦）：专用预览场景
   `level1-assembly-preview` 里建 `Level1_Assembly_Preview` 根节点 +
   L0/L1/L2/L3/L4/L6 六个分层父节点，按 layout.json 摆 88 实例；缺 Prefab
   留空记入报告，只算部分组装。
3. 试跑升级为全流程（菜单 ①）：ground-v4 建 Prefab → 摆 6 实例 → 核对 →
   回退演练 → 写试跑报告；全流程通过才写待确认记录。
4. `contributions.scene` 由字符串形改为官方文档对象形。
5. 新增排除检查：`level1/` 里出现 FX 预览件 / 羊 V2.1 即拒绝运行。
6. 备用路径③已删除（v0.3.0 仅禁用，本版连代码一并删除）。
7. v0.3.0 的全部安全机制原样保留：完整规范化绝对路径登记、模块级运行锁、
   六项 Prefab 校验、试跑标记两段式、批量前重验、异常兜底、只读校验。

## 六、等 ChatGPT 审核的事项（本线不擅自定）

1. `scene:create-prefab` 在 3.8.6 的生效性（试跑揭示）与 `.glb.meta` 结构假设
   的核对（首次试跑留证）。
2. 终点旗矩形旗资产与已定纯红三角旗的差异修正（属线 A，本线只记录）。
3. 浮岛 B/C 交叠 20、弹簧底座埋入 20、下方空天与远山裁切、G1 接缝、星星无光晕、
   蘑菇红帽张力、检查点新造型、天空 3D 与 2D 视差冲突——是否修正与怎么修正。
4. 运行时接线提案（`runtime-wiring/`）是否批准实施；`BackdropRoot` /
   `DecorRoot` 两个可选父节点建还是不建。
5. 羊脸真实距离可读性三选一（拉近镜头 / 接受“辨认” / HUD 辅助）——本线不碰羊。
