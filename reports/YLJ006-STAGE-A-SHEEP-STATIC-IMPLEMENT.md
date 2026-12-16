# YLJ-006 阶段A 羊模型静态接入实施报告

- 基线 Commit：`161996bd01d3957b7b332b939e33cdaafeb8d85d`
- 状态（2026-12-16 修正）：阶段A已实施、打包并推送；Creator 3.8.6
  编辑器预览 E3 实测已完成（A3 通过、A4 未演练、A5 部分通过、
  A6 通过，详见文末实测结果）。`287529c9…` 初步审查后已同步
  镜像至 `c9820e84d16a3e89b7612c275be829d2f9e75ad6`；ChatGPT
  复审确认主要镜像问题已修复，本次最后一轮纯交付修正只更新
  三份旧状态文档并重打 ZIP，不改任何游戏代码/物理/场景/玩法/
  动画控制/诊断脚本，不启动阶段B。
- RUN-END 继续 UNVERIFIED；本阶段无动画控制，不进入阶段B。

## 实施内容（方案A）

层级：`Sheep（物理根）→ sheep-visual → fluffy-sheep-runtime（Prefab实例）→ FluffySheep`。

1. 三件资源原样迁入 `assets/resources/sheep/`，SHA256 实算与授权基准逐一一致：
   - `fluffy-sheep-v2.glb` 415784 字节
     `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d`
   - `fluffy-sheep-v2.glb.meta` 21748 字节（原始配对，主 UUID
     `c80d0a86-e394-4b33-8186-497ce73575ae`，42 subMetas）
     `535f3d43facfee03f51e4c19c1030531672852f65b139f46ed96f847da6cd35e`
   - `fluffy-sheep-runtime.prefab` 89768 字节（内容未改）
     `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844`
   - Prefab [169] SkeletalAnimation 六槽实读非空：
     idle `@1f586`（亦 _defaultClip）、charge `@3d705`、sprint `@74d9e`、
     landing `@f9b45`、respawn_sheepish `@a272c`、intro `@c11c5`，
     均指向 GLB 主 UUID；playOnLoad=false。
   - Prefab 自身 .meta 在交付包内缺失（已知）：未伪造 UUID；Creator
     首次导入已生成，UUID `4dc9bf7e-6559-400c-a008-222e7ddae0ac`
     （228 字节，见文末实测结果）。该生成文件不在交付 ZIP/镜像内。
2. `GreyboxMain.ts` 最小修改（新 SHA256
   `59155e94606fb35f922f698ee2141608906dbcaf3d5908f23c54c7104c108afe`，
   原 `a8e24592…`）：运行时 `resources.load('sheep/fluffy-sheep-runtime', Prefab)`
   实例化挂到 sheep-visual；盒体占位整组收进 `box-placeholder` 节点，
   模型加载成功才隐藏，失败自动保持盒体且不阻断物理；
   日志 `[STAGE-A] MODEL-MOUNTED / MODEL-LOAD-FAILED`。
   标定依据（GLB 实算）：原生尺寸约 1.20×1.20×1.27m、脚底本地 y=0、
   头朝 +Z → scale=1、y=-0.65（脚底对齐胶囊底）、yaw=180（头转 -Z
   朝向约定）。历史 60.71 未照抄，最终以 Creator 画面标定。
3. 新增 `evidence/STAGE-A-SHEEP-STATIC.md`（实施说明+零基础实测指南）；
   更新 README、evidence/PACKAGE-DELIVERY-CHECK.md、SHA256SUMS.txt（38 文件）。

## 未改（保护清单核对）

- 物理根/胶囊（r=0.35、cylH=0.6、总高1.3、mass=5）、
  angularFactor=(0,0,0)、移动 4.0/跳跃 vy=5.6/grounded/相机参数：未改。
- 场景文件未改（Level1RingIsland.scene SHA256 `1ee4f331…` 与基线一致）。
- 无 SheepAnimController、无动画播放/状态查询调用、状态机未改。
- DIAG06/DIAG07/LCPC 脚本与证据未改；正式工程与 C11/C12 未碰。

## 验收 A1–A6 状态

- A1 资源完整性：E1 通过（三件 SHA256、六槽、defaultClip、playOnLoad
  实读）；Prefab.meta 已由 Creator 生成，UUID 见文末。
- A2 节点层级：代码结构符合 `Sheep→sheep-visual→fluffy-sheep-runtime→FluffySheep`，
  Prefab 内无刚体/碰撞体（实读对象类型）；E3 Console 已确认
  MODEL-MOUNTED 且 fluffyFound=true。
- A3 静态显示：E3 通过（见文末）。
- A4 盒体回退：代码路径具备（加载失败自动回退；`USE_SHEEP_MODEL=false`
  开关回退），未实际演练，不宣称通过。
- A5 物理回归：E3 部分通过（移动/跳跃/落地/相机正常；台阶/平台
  站立、贴墙一圈未测，见文末）。
- A6 Console：E3 通过（MODEL-MOUNTED、无新增红字，见文末）。

## 交付包

- ZIP（2026-12-16 最后一轮重打）：`yang-liao-ge-jiang-level1-greybox.zip`，
  197496 字节，
  SHA256 `5616c63ac7453fca99be70e2cb90efaa430dc8d936923f0780a923b0d1987c4c`，
  47 条目（含目录），带顶层文件夹。旧 ZIP（196639 字节，
  d2df329e…）已被此版取代，下文镜像修正节中的旧 ZIP 数字为
  当时历史记录，以本节与文末最后一轮修正节为准。
- 回滚：删除 `assets/resources/sheep/` 并还原 GreyboxMain.ts
  （a8e24592…）即回盒体版；或仅把 `USE_SHEEP_MODEL` 置 false。

## 镜像一致性修正（2026-12-16，按 ChatGPT 初步审查反馈）

上一版（`287529c9…`）报告中“Review 副本 cmp/diff IDENTICAL”的表述
不准确，特此更正：当时本地工程目录、本地 Review 副本与 ZIP 解压
目录三者确实一致，但 GitHub 上的 `reports/level1-greybox/` 镜像
并未同步阶段A内容。实算差异（本地工程 39 文件 vs GitHub 镜像
36 文件，逐文件比对 Git Blob SHA）：

- 内容不同 4 个：`README.md`、`SHA256SUMS.txt`、
  `assets/scripts/GreyboxMain.ts`（GitHub 旧版，SHA256 a8e24592…；
  阶段A新版 59155e94…）、`evidence/PACKAGE-DELIVERY-CHECK.md`。
- GitHub 镜像缺失 4 个：`assets/resources/sheep/` 三件资源
  （fluffy-sheep-v2.glb、fluffy-sheep-v2.glb.meta、
  fluffy-sheep-runtime.prefab）与 `evidence/STAGE-A-SHEEP-STATIC.md`。
- GitHub 镜像多出 1 个工程/ZIP 中不存在的旧文件：
  `assets/scenes/README.md`（早期占位说明），本次删除。
- 其余 31 个文件 Blob SHA 一致。

本次修正：把镜像的全部文本文件（38 个，含 Prefab、GLB.meta、
阶段A指南）同步为与工程/ZIP 逐字节一致，并删除上述多余旧文件；
二进制 `fluffy-sheep-v2.glb`（415784 字节）无法经文本推送通道
上传，须经浏览器网页上传到
`reports/level1-greybox/assets/resources/sheep/fluffy-sheep-v2.glb`，
在该文件落地并核对 SHA256 之前，GitHub 镜像不宣称完整一致。

三者对应关系真实校验（2026-12-16 本地实算，退出码均为 0）：
- ZIP 全新解压后 `sha256sum -c SHA256SUMS.txt`：38/38 OK。
  SHA256SUMS.txt 共 38 行，覆盖工程内除其自身外的全部 38 个文件；
  工程文件总数 39（含 SHA256SUMS.txt 本身）。
- `diff -r` 工程目录 vs ZIP 解压目录：无差异（IDENTICAL）。
- `diff -r` 本地 Review 副本 `reports/level1-greybox/` vs ZIP 解压
  目录：无差异（IDENTICAL）。
- `cmp` 本地 ZIP vs Review 副本 ZIP：逐字节相同（196639 字节，
  SHA256 d2df329e…，与上文一致）。
- GreyboxMain.ts SHA256 工程/本地镜像均为
  `59155e94606fb35f922f698ee2141608906dbcaf3d5908f23c54c7104c108afe`。

## 证据区分（DIAG07 E2 日志 vs 阶段A E3 实测）

- `evidence/DIAG07-E2-TEST-LOG.txt` 是 DIAG07 的 Node 自动化测试
  日志（E2），与阶段A无关，只是随工程包一同保留的历史证据；
  它不证明阶段A的任何 Creator 行为。
- 阶段A E3 证据为 2026-12-16 Creator 3.8.6 编辑器预览实测
  （结果见下节）。本次四张 Creator 截图未随 GitHub 交付提供：
  它们只保存在 VM `~/workspace/tools/windows-mcp/stagea/`，
  不在交付 ZIP 内，也不在 GitHub 仓库内，不得暗示已随包交付。
  四张截图清单（字节数 / SHA256）：
  - `29-editor-preview.png` 177076 /
    `a81c2c73eabf1e30913f383a0f4168eff9aff31a228e5ef8de8f201e7b5d3f88`
  - `29b-sheep-zoom.png` 74619 /
    `ef19a4c429e3bc42ea66be24b900b81665d60038652cee95e57d21d2183a63c6`
  - `31-move-w2.png` 175485 /
    `d2cb69d32ae7d870f1ed97128f54ec92912a4d5b34f50e2bab26e4f542cc8ea4`
  - `33-console-bottom.png` 176801 /
    `c20e43c4944f54c66e63dea8de822fd3bbdf29e42d7ee33bf54acd6c8eb77298`
  如需审查方直接查看，须另行上传仓库后再更新本节位置说明。

未经审查与新授权不进入阶段B。

## Creator 实测结果（2026-12-16，E3 编辑器预览）

- 环境：用户 Windows Creator 3.8.6，经 Dashboard 打开
  `Level1RingIsland`，编辑器预览运行。
- Prefab.meta 已由 Creator 生成：UUID
  `4dc9bf7e-6559-400c-a008-222e7ddae0ac`（228 字节）。
- A3 静态显示：通过。毛绒羊正常显示，蹄贴地、不悬空不穿地；
  Console `[STAGE-A] MODEL-MOUNTED ... fluffyFound=true scale=1 y=-0.65`。
- A4 盒体回退：未演练（未改 `USE_SHEEP_MODEL`），不宣称通过。
- A5 物理回归：部分通过。移动、跳跃、落地、grounded、相机跟随
  正常，euler 全 (0,0,0)、不躺倒；台阶/平台站立、贴墙一圈未测。
- A6 Console：通过。预览全程 Error 0，仅导入时 3 条 Warning，
  无 MODEL-LOAD-FAILED。
- 浏览器预览（localhost:7456）灰屏无画面，判定以编辑器预览为准，
  浏览器预览问题未深究，如实标注。
- 证据截图只存 VM（清单与 SHA256 见上节），未随 GitHub 交付。

待 ChatGPT 审查；未经审查与新授权不进入阶段B。

## 最后一轮纯交付修正（2026-12-16，按 ChatGPT 复审 c9820e84 反馈）

只修三份旧状态文档，未改任何游戏代码、物理参数、场景、玩法、
动画控制、诊断脚本，未启动阶段B。三份文档均更新为真实
Creator E3 结果（A3 通过、A4 未演练、A5 部分通过、A6 通过；
三份中仅 RUN-END 仍标 UNVERIFIED）：

- `reports/level1-greybox/README.md` SHA256
  `1ea135e76ec7e66fa482aa57bdb6d166f03a884d17214892d6c5248038e871f2`
- `evidence/STAGE-A-SHEEP-STATIC.md` SHA256
  `b5e908f2c42732a7c6abf6598c6e5dcba1ba2bedbeef1c83ac2b69e1ce653d6f`
- `evidence/PACKAGE-DELIVERY-CHECK.md` SHA256
  `b482f43c1efde55f251a0b8fbf9b6f2c6f8b4cd3e68e964a8dc8852c42eb7050`
- 随之更新 `SHA256SUMS.txt`（38 行，覆盖除自身外全部文件）SHA256
  `24560595d686726ae2eaab4abc9060502ba4ec61daa92e55e629f19583b3b55a`

最终 ZIP：`reports/yang-liao-ge-jiang-level1-greybox.zip`，
197496 字节，47 条目（含目录、带顶层文件夹），SHA256
`5616c63ac7453fca99be70e2cb90efaa430dc8d936923f0780a923b0d1987c4c`。
二进制 ZIP 须经浏览器网页上传覆盖仓库同名文件；在该上传落地并
取回核对字节/SHA256 一致之前，不宣称 GitHub 侧 ZIP 已更新，
最终 HEAD 以 ZIP 上传后的 Commit 为准。

三方核对真实校验（2026-12-16 本地实算，退出码均为 0）：
- 工程目录内 `sha256sum -c SHA256SUMS.txt`：38/38 OK。
- ZIP 全新解压后 `sha256sum -c SHA256SUMS.txt`：38/38 OK；
  解压目录文件总数 39（含 SHA256SUMS.txt 本身）。
- `diff -r` 工程目录 vs ZIP 解压目录：无差异（IDENTICAL）。
- `diff -r` 本地 Review 镜像 `reports/level1-greybox/` vs
  ZIP 解压目录：无差异（IDENTICAL）；工程 vs 本地镜像亦无差异。
- `cmp` 本地 ZIP vs Review 副本 ZIP：逐字节相同（197496 字节，
  SHA256 5616c63a…）。
- GreyboxMain.ts 未改，SHA256 仍
  `59155e94606fb35f922f698ee2141608906dbcaf3d5908f23c54c7104c108afe`。
