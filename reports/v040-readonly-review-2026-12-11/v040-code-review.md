# v0.4.0 代码审查报告

## 结论先行

v0.4.0 是真实可读的完整代码（不是空壳或宣传稿）：9 个菜单、
29 资产分 4 批、88 实例分层组装、两段式人工确认标记、失败即停、
登记路径安全门都有对应实现。但它停留在 2026-12-11 落地准备时点，
**没有吸收此后 v0.1.2 安全修订与 v0.1.3 子 UUID 修复**，三处硬伤
见 README 总览。未修复前安装跑批量，必然在第 1 批第一个资产
重演 v0.1.2 的主 UUID 加载失败；即使只点试跑菜单①，也会因格式门
误判在已建好的 ground-v4 校验上报错。

## 一、现状：来源、版本、入口、依赖

| 项 | 事实 |
|---|---|
| 来源 | 2026-12-11 第一关场景落地准备线 B 交付，目录 `hidden_files/level1-scene-landing-2026-12-11/line-b/extension/ylgj-prefab-auto/`；由 v0.3.0（8 资产批量）扩展而来，scene.js 头注释自述 v0.4.0 相对 v0.3.0 新增 placeAssembly/removeAssembly/verifyAssembly |
| 版本 | `package.json` version `0.4.0`，name `ylgj-prefab-auto`，editor `>=3.8.0`，package_version 2 |
| 入口 | main `./main.js`（1272 行，59,005 B，SHA-256 `b440e32f…`）；场景脚本 `./scene.js`（256 行，10,794 B，SHA `921839f9…`）；数据 `layout.json`（13,971 B，88 实例，SHA `55a75641…`） |
| 菜单 | 9 项：①试跑 ground-v4 ②③④⑤批量第 1–4 批 ⑥组装预览 ⑦拆除预览 ⑧人工确认 ⑨清除标记；路径 `i18n:menu.extension/YLGJ Prefab Auto` |
| 依赖 | Node 内置 `fs`/`path`；编辑器 API：`Editor.Project.path`、`Editor.App.path`、`Editor.Message.request('asset-db', …)`、`Editor.Ipc.sendToPanel('scene','scene:create-prefab',…)`、`execute-scene-script` 桥；场景进程 `cc`（director/assetManager/instantiate/Node/Vec3）。无第三方包、无网络、无 child_process |
| 资产范围 | GLB_NAMES 29 件（已有 8 + 机关道具 5 + 天空 6 + 装饰 10）；BATCHES 4 批（7/5/6/10）；EXCLUDED 5 件严禁（3 FX 预览 + 羊 V2.1 两名） |
| 安全门 | ALLOWED_PROJECT_PATHS 仅登记测试工程完整路径一条；projectGuard（L217）规范化比对、fail-closed；preflightExcludedCheck（L300）扫 `assets/resources/level1/` 目录名命中严禁即拒绝 |
| 标记文件 | 扩展目录内 JSON：trial-pending/passed、batch<N>-pending/passed、last-run.json、assemble-last-run.json；不进 assets |

## 二、审查仓库存在情况

仓库 `sww521/yang-liao-ge-jiang-review`（公开）本地副本
`review-repo/reports/level1-scene-landing-2026-12-11/` 内有：

- 扩展文本全套：`line-b/extension/ylgj-prefab-auto/` 四文件，
main.js 与本地原件逐字一致（cmp 一致，59,005 B）；
README-windows.md、checklist.md。
- 设计/未验证/接线文档、线 A/C/D/E 文档、汇总报告（文本 54 文件，
提交 `0fcd2f3b`，据既往记录）。
- 试验包旧版代码 `line-b/trial/ylgj-scene-trial/` 为坏版 v0.1.0
（加载即 ReferenceError 的版本），**不要用**；v0.1.3 试验包 ZIP
在 `deliveries/ground-v4-v013-2026-12-11/`（提交 `322609a6`）。
- **没有 v0.4.0 构建 ZIP/Release 包**：仓库内只有扩展源码文本，
无可直接安装的打包件；本轮亦未建包（禁止项）。
- 本地副本非 git 仓库，提交历史以既往推送记录为准（`0fcd2f3b`
文本、`322609a6` ZIP、`037677d9` 验收文档修订等），本轮未联网复核
全部历史提交。

## 三、与 v0.1.3 试验扩展差异表

| 维度 | v0.4.0 正式扩展 | v0.1.3 试验包 | 影响 |
|---|---|---|---|
| 菜单 | 9 项（试跑+4 批+组装+拆除+确认+清除） | 4 项（试跑+拆除+确认+清除） | 正式版功能面大，未实机 |
| 资产 | 29 件分 4 批 | 只 ground-v4 1 件 | — |
| layout | 88 实例（29 资产，L0 13/L1 9/L2 10/L3 3/L4 13/L6 40） | 6 实例（ground-v4，L2） | 组装规模未验证 |
| 子 UUID 修复 | **无**：步骤 3 传主 UUID；无 SUB_UUID_RE/resolvePrefabSubUuid/步骤 2.5 | 有：六项识别唯一 gltf-scene 子资源后传子 UUID，失败关闭不回退 | **阻断**：批量必重演 v0.1.2 失败 |
| 格式门 | 裸 `UUID_RE`（L529）校验全部子 UUID，真实 `@` 后缀必误判 | `SUB_UUID_RE` 接受 `@<子 id>` | **阻断**：连已建 Prefab 校验都过不了 |
| scene 拆除安全门 | removeAssembly 无场景名检查；disassembleRun 无 ping 检查 | scene.js 独立场景名检查，游戏场景拒绝删除 | **阻断**：误点菜单⑦无拦截 |
| removeNode 复查 | 删除后不复查 | 删除后从场景根复查 uuid 不在树上才算成功 | 残留可能被误报已清理 |
| 门控标记 | 试跑+4 批两段式 pending/passed，batchGate+recheck | 试跑两段式 | 正式版逻辑更全，未实机 |
| 路径白名单 | 同一登记测试工程路径一条 | 同左 | 一致 |
| MODEL_SCALE | 60.71 | 60.71 | 一致 |
| scene.js 其余 | ping/createModelNode/placeAssembly/verifyAssembly 与试验包同构 | 同左（多两处安全修订） | placeAssembly 88 实例未实机 |
| 实机状态 | **从未在 Creator 运行过**（package.json 描述自述「未在 Windows 实测」） | 已实机验收通过 | 不得借试验包结论背书正式版 |

## 四、七项功能逐项核对（读代码判定）

### 1. 多资产导入 —— 部分实现（无自动导入）

- 代码证据：GLB_NAMES 29 件（L51–88）、BATCHES（L89–96）、
runList（L886）逐个 createOnePrefab、失败即停；
preflightExcludedCheck（L300）目录名预检。
- 判定：**批量转 Prefab 已实现；GLB 文件导入未实现**——扩展不拷
文件、不调导入接口，假设 GLB 已人工放进 `assets/resources/level1/`
并完成导入。现状工程内只有已有 8 件，21 件新 GLB 未拷入，
第 2–4 批必然在「找不到 GLB」停下。
线 D 契约 E19/E20（自动导入日志）亦未实现。

### 2. 地面块批量实例化 —— 代码已实现，未验证

- 代码证据：layout.json L2 共 10 实例（ground-v4×6、ground-140/240/
360/thin-240 各 1）；assemblePreview（L409）生成 placements，
scale=60.71×layout.scale（L458）；scene.js placeAssembly
实例化并 setPosition/setScale/setRotationFromEuler。
- 判定：逻辑完整；88 实例一次摆放的编辑器表现
（试验包只验证过 6 实例）。

### 3. 分层摆放 —— 代码已实现，未验证

- 代码证据：LAYER_NODES（L110）六层；scene.js LAYER_NODE_NAMES
建 L0_Sky/L1_FarView/L2_Terrain/L3_Floaters/L4_Props/L6_Decor
父节点，实例按 layer 挂载，返回 layerCounts；未知层记 errors
不中断其余实例。
- 判定：已实现；分层计数与目视遮挡。
注：L5 羊、L7 效果不在预览组装内（运行时逻辑），设计如此。

### 4. 场景组装 —— 代码已实现（仅预览场景），未验证

- 代码证据：assemblePreview 先 ping 查场景名，非
`level1-assembly-preview` 拒绝（L418–424）；缺 Prefab 实例留空
记 missing、部分组装明确报告不冒充完整（L433–488）；
placeAssembly 先删旧组装根再重摆，不叠加；assembleRun（L1103）
查 4 批确认标记，缺批只警告仍可部分组装。
- 判定：预览组装已实现；**正式游戏场景组装未实现也
不应由扩展做**——正式场景靠运行时接线（见依赖分析），扩展
只产 Prefab + 预览核对。88 实例完整组装。

### 5. 安全回退 —— 部分实现

- 代码证据：removeAssembly 删组装根并核对无同名残留；
cleanupSceneNode（L500）清理临时节点；createOnePrefab 外层
异常兜底清理（L762）；扩展不自动删 Prefab/GLB、不自动保存场景
。
- 缺口：removeAssembly 无场景名安全门、removeNode 无删除复查、
disassembleRun 无 ping 检查（见差异表）；线 D 契约 B1–B10
（E21 不一致矩阵、R2–R5 日志等）0 处实现。
- 判定：回退骨架已实现，安全门缺失属阻断项，须回灌试验包修订。

### 6. 失败关闭 —— 已实现（但被格式门误伤）

- 代码证据：projectGuard fail-closed（L217）；batchGate（L369）
无上一批人工确认标记拒绝；recheckBatchPrefabs（L387）uuid
不符拒绝；verifyPrefabFile 六项校验（L666）任一失败/无法判定
返回 ok:false；runList 失败即停、已完成不受影响、重跑跳过
已校验通过者；withLock（L150）单运行锁；confirmBatch（L1166）
确认前重查 uuid、不跳批。
- 判定：失败关闭逻辑已实现；但格式门误判会让正常
资产也被关闭（假阳性），修复前不可用。

### 7. 重复执行保护 —— 已实现，未验证

- 代码证据：Prefab 已存在且校验通过则 skipped 跳过、从不覆盖
（L798–810）；已存在但校验失败报错停下、不自动删；
placeAssembly 重摆前删旧根；createModelNode 同名节点存在
即拒绝（scene.js）；标记两段式防跳批。
- 判定：已实现；重复跑批/重组装的实机表现
。

## 五、其他代码观察

- `sendCreatePrefab`（L490）主路径 `Editor.Ipc.sendToPanel` +
无官方依据的回退消息路径，与试验包同；v0.1.3 实机已证明
主路径在 3.8.6 生效（Prefab 成功生成），
回退路径去留仍待裁决。
- 日志会打印完整 UUID（L791 等 `log(name + '：GLB uuid=' + glbUuid)`）；
Console 截图外发前须打码，报告材料一律打码。
- layout.json meta 自述：弹簧 visual_offset 与浮岛 B/C 材质标注
未携带，待组装实现落实——v0.4.0 代码未落实，
组装预览中弹簧底座/浮岛分层呈现与线 A 修正方案有差距。
- resetAll（L1228）不进运行锁、只删标记文件，与试验包菜单④
同类；正式版一次清全部批次标记，误点代价高于试验包，
授权粒度须单独控制。
