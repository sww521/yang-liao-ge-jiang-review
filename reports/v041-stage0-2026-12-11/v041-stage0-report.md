# v0.4.1 阶段 0 隔离实施报告（2026-12-11）

- 授权：ChatGPT 已明确授权阶段 0，用户 2026-12-11 18:06 转达。
- 范围：独立隔离目录复制 v0.4.0 扩展实施 8 项必修 + Mock + ZIP。
  未改 v0.4.0 原件（SHA 前后一致，见 §4），未碰 Windows/正式工程，
  未安装、未跑 Creator、未发 Release。**Mock 与静态检查不等于
  Creator 实机验证。**

## 1. 8 项修复逐项说明

1. **子 UUID 回灌**：main.js L576 新增 `SUB_UUID_RE`；L660
   `resolvePrefabSubUuid` 六项识别（唯一 gltf-scene、imported===true、
   id 有效字符串、key===sub.id、sub.uuid===glbUuid+'@'+sub.id、
   name===目标名+'.prefab'），失败关闭不回退主 UUID；
   createOnePrefabInner 步骤 2.5（L994 起）识别后 L1015
   createModelNode 改传子 UUID（原 v0.4.0 传主 UUID 的唯一调用点已改）。
2. **格式门**：readAndValidateGlbMeta 子 UUID 校验改用 SUB_UUID_RE，
   接受 `@<子id>` 后缀。
3. **安全回灌**：scene.js L27 PREVIEW_SCENE_NAME、removeAssembly
   独立场景名检查（L229 起）、removeNode 删除后复查（L145 起）；
   main.js disassembleRun 先 ping 校验场景名（L1368 拒绝日志），
   游戏场景拒绝且不调用 removeAssembly。
4. **菜单⑨整改**：resetScope（L1483 起）进 withLock + projectGuard；
   两段式确认（状态仅内存：范围+时间戳+清单快照；60 秒惰性失效
   无定时器，第二次点击比时间戳；等待期不持锁；范围不一致不构成
   确认；清单与快照不一致放弃删除）；逐批清除菜单 ⑩–⑭
   （试跑/第 1–4 批，清上游连带下游标记一并失效删除并逐个 log）；
   删除清单逐个 log，不含 last-run.json 与既有
   assemble-last-run.json；误导注释已修正（锁注释与菜单注释）。
   package.json 菜单扩为 14 项、版本 0.4.1。
5. **B3**：recheckBatchPrefabs 增加上一批 Prefab 文件六项复核
   （L436 拒绝日志），损坏拒绝下一批。
6. **B6/E21**：consistencyGate（L713 起）三处状态对照判定 +
   E21 契约格式日志 + 七组合处理建议；组合 4 刷新后仍查不到
   fail-closed 停下保留文件禁止重建；组合 6 刷新前后记录三处
   状态、仍不一致停下保留、恢复一致重跑六项校验核对标记、
   禁止自动删除覆盖；组合 2 在创建流程同步记 E21；F1
   .meta 结构不符只记 E6 无法判定、不记 E21。
7. **B5**：组装结果写 last-run.json（tag=assemble，L1327），
   整文件覆盖为最近一次操作记录，字段结构与 runList 一致
   （tag/startedAt/finishedAt/results，失败带 error）；
   不再写入 assemble-last-run.json。
8. **layout**：三弹簧实例加 visualOffsetY=20（映射自布局 v2
   visual_offset_logic_y）；assemblePreview 呈现 y=逻辑 y+偏移
   （L498，呈现 60、逻辑 40 不动）；validateLayout 自检
   （L305 起：88 实例/29 资产/六层/id 不重复，失败即停）。

## 2. 测试统计（全部 Mock/静态，非 Creator 实机）

| 套件 | 通过 | 失败 | 说明 |
|---|---|---|---|
| test-v041-mock.js（真实加载扩展副本+假 Editor/假工程） | 30 | 0 | 加载14方法、菜单⑨全套（单击不删/双击删下游/上游保留/两报告保留/逐个log/范围不一致/60秒惰性失效/安全门/运行锁）、子UUID传参、识别失败关闭、F1、组合4/2/6 fail-closed 不误删不覆盖、B3、B5、弹簧偏移、88摆放、布局自检、游戏场景拆除拒绝 |
| test-b6-combos.js（提取判定函数直测） | 7 | 0 | 七组合逐项 |
| test-resolve-v041.js（旧识别用例对 v0.4.1） | 43 | 0 | A1–A17 |
| test-format-gate-v041.js（旧格式门对 v0.4.1） | 13 | 0 | B1–B8 |
| 旧回归 run-regression-candidate.js（v0.1.3 基线） | 67 | 0 | 试验包菜单结构与正式扩展不同，原样对 v0.1.3 跑作基线 |
| 旧加载 test-load-check.js（v0.1.3） | 4 | 0 | v0.4.1 加载由 test-v041-mock L1 覆盖（14 方法） |
| node --check main.js/scene.js | 通过 | — | 语法检查 |

原始输出在 tests/raw-*.txt。

## 3. 构建与安全检查

- ZIP：`ylgj-prefab-auto-v041-2026-12-11.zip`，30,728 B，
  SHA-256 `e4e9feaba67ca90a188dbaa51cd7b1b602cb9cb63d0eb4b0de7818675f24c567`。
  顶层 `ylgj-prefab-auto/` 恰好 4 文件（main.js 75,302 B/1567 行
  SHA `c37e7548…`；scene.js 11,759 B/267 行 SHA `c1851b2c…`；
  layout.json 16,528 B SHA `b624ad16…`；package.json 4,236 B
  SHA `2bc950d4…`，版本 0.4.1）。解压回验 4 文件逐字一致；
  不含 tests/夹具。
- 静态检查：createModelNode 唯一调用点传子 UUID，无主 UUID 回退
  路径；unlinkSync 仅 3 处（待确认记录 2 处 + resetScope 清单
  1 处），删除清单不含两报告文件；交付物无完整 UUID、无个人
  邮箱、无测试夹具。

## 4. 原件未变核对

v0.4.0 原件 SHA 前后一致：main.js `b440e32f…`、scene.js
`921839f9…`、layout.json `55a75641…`、package.json `93a04e47…`。

## 5. 未解决问题与未验证事项

- 未在 Windows Creator 3.8.6 实机验证：扩展加载、14 菜单显示、
  批量/组装/拆除/清除的编辑器真实行为、create-prefab 批量
  生效性、88 实例组装、FPS/内存/包体/Draw Call 全部待实机。
- 组合 4「关闭重开工程后再查」为人工步骤，扩展只能刷新+停下
  提示，无法代操作重开工程。
- 磁盘 Prefab uuid 取自 `.prefab.meta`，该结构假设待实机核对。
- 阶段 0 完成不代表获准安装或进入阶段 1；等 ChatGPT 审核。

## 第一轮代码审核修订（2026-12-11，阶段 0 内）

ChatGPT 第一轮审核暂不通过，6 类阻断已在隔离副本修订（main.js 1567→1640 行，SHA `44993941…`；scene.js/layout.json/package.json 未改）。Mock≠Creator 实机验证。

1. **组合 4 刷新恢复不直接放行**：刷新前记录 asset-db 状态、磁盘 `.prefab.meta` UUID、路径/大小/SHA-256；刷新后重新查询 asset-db 与磁盘 UUID；恢复可见后重跑六项校验且确认 asset-db UUID 与磁盘 UUID 一致；任一无法读取/不一致/校验失败 fail-closed 停下保留文件与 `.meta` 记录证据，禁止自动删除覆盖重建；一致且全过才放行。原 check4 未参与判断问题已消除。
2. **组合 6 磁盘 UUID 三态**：`diskPrefabState` 区分 valid/missing/unreadable；asset-db 有记录而磁盘 UUID 缺失或无法读取不再按组合 1 放行，保留文件记录证据停下；六项校验补充第 ⑦ 项：磁盘 `.prefab.meta` 存在性/可读性/UUID 有效性；组合 6 刷新前后记录含路径/大小/SHA-256。
3. **组合 3 刷新后重核验**：文件出现后重新查询 asset-db、重读磁盘 UUID、核对一致、重跑六项校验；任一不一致或无法判定停下保留证据，不直接继续。
4. **入口统一（防绕过）**：`consistencyGate` 为唯一三处核对入口，5 个调用点——createOnePrefabInner 新建前/已存在跳过（expectMarker=false，当前批次无标记正常，只有 gate 返回 action:'create' 即磁盘确无文件才新建）、recheckBatchPrefabs 上一批复核（expectMarker=true，gate 返回 create 同样拒绝）、batch1 试跑复核（true）、confirmBatch 试跑与批次确认前核对（true）。原 createOnePrefabInner asset-db 已查到直接普通校验的绕过分支已删除；组装路径只读 asset-db 查存在性、不创建不删除 Prefab，不属 Prefab 状态变更入口。
5. **布局白名单**：validateLayout 增加 29 种批准资产明确白名单（checkpoint-n5、cloud-large/medium/small、clover、crate-v4、finish-flag-n3-v2、floater-140、floater-a-v4、flower-daisy/yellow、grass-tuft-a/b、ground-140/240/360、ground-thin-240、ground-v4、mountain-far/mid/near、mushroom-v2、rock-a/b、spring-n2、star-n4、stone-pillar-n1、tree-pine/round），每实例 asset 须在白名单、id/asset 有效非空字符串，保留 88/六层/id 不重复，任一不符停止组装。
6. **新增 Mock** `tests/test-v041-revision1.js`（原始输出 `tests/raw-v041-revision1.txt`）：9 项全覆盖（组合4 三例、组合6 三子例、组合3 两例、inner 不绕过+一致跳过、白名单外拒绝、id/asset 空缺拒绝、真实 layout 通过），11/0；已有 Prefab 失败用例断言文件内容不变、不删、不覆盖、不重建。旧 Mock 两处夹具补 `.prefab.meta`（新规则下无 meta 属组合 6），B3 断言口径同步。

**重跑统计**：新修订 Mock 11/0；v0.4.1 Mock 30/0；B6 七组合 7/0；识别 43/0；格式门 13/0；旧回归 67/0（v0.1.3 基线）；旧加载 4/0；node --check 通过。静态检查：createModelNode 唯一调用点传子 UUID、无主 UUID 回退；unlinkSync 3 处（标记文件）；交付物无完整 UUID/邮箱/夹具。

**重建 ZIP**：`ylgj-prefab-auto-v041-2026-12-11.zip` 32,144 B，SHA-256 `c444d27e02d191041d4882cecebc82230d4fba0a00bffbb25f6d1c8ea218aa3b`，顶层 4 文件，解压回验逐字一致。v0.4.0 原件四文件 SHA 前后未变（main `b440e32f…`）。

**未验证**：Windows Creator 实机全部未验（加载/14 菜单/批量组装拆除清除真实行为/FPS/包体/DC）；组合 4 重开工程为人工步骤；磁盘 `.prefab.meta` UUID 字段结构待实机核对。等 ChatGPT 复审，不安装、不进阶段 1。

## 第二轮代码审核修订（2026-12-11，阶段 0 内）

ChatGPT 第一轮复审仍不通过，只处理两项（main.js 1640→1652 行，
SHA `759ba9d2…`；scene.js/layout.json/package.json 未改）。
Mock≠Creator 实机验证。

1. **组合 3 危险放行修复（阻断）**：`consistencyGate` 组合 3 分支
   刷新后重新查询 asset-db 并重读磁盘状态，分三支——
   ①asset-db 仍有 UUID、磁盘仍无 Prefab：fail-closed 返回
   `ok:false, combo:3`，E21 记录 asset-db UUID、磁盘路径及状态，
   停止操作；绝不返回 `action:'create'`，不创建/删除/覆盖任何
   文件（防止 asset-db 仍有旧资源记录时 `scene:create-prefab`
   同名重建）。②asset-db 记录消失、磁盘也无文件：按组合 5
   返回 `ok:true, combo:5, action:'create'` 允许新建。
   ③磁盘文件出现：保留原有 UUID 一致性检查 + 完整文件校验，
   任一无法判定或不一致停止。未改其他入口；gate 注释与
   createOnePrefabInner 注释同步为「action:'create' 仅当
   asset-db 与磁盘两处皆无」。
   新增 Mock（`tests/test-v041-revision1.js` R10/R10b/R11，
   原始输出 `tests/raw-v041-revision1.txt`）：刷新后仍有 UUID
   磁盘仍无 → gate 拒绝且经 inner 入口同样停下、不调新建；
   记录消失磁盘仍无 → 组合 5 允许新建；两例断言无意外
   删除/覆盖/创建。`tests/test-b6-combos.js` C3 同步新口径，
   新增 C3b。
2. **真实七项文件校验测试**：新增 `tests/test-verify-real.js`
   （原始输出 `tests/raw-verify-real.txt`），实际执行 main.js
   真实 `verifyPrefabFile()`/`verifyPrefabFileSafe()` 及其真实
   依赖（checkGlbFile/readAndValidateGlbMeta/diskPrefabState/
   collectPrefabRefs/路径函数，逐字提取），不替换被测函数；
   唯一注入 Editor.Project.path 指向合成夹具工程
   `tests/fixtures-verify/project/`（合成 Mock 夹具、合成 UUID，
   非 Creator 实机数据，不进 ZIP）。28/0，覆盖：有效文件+
   有效网格引用通过、Prefab 不存在/空/非法 JSON/错误顶层/
   顶层非数组、`.prefab.meta` 缺失/损坏/UUID 无效、GLB 不存在/
   magic 错误/版本错误/长度不一致/文件过小、`.glb.meta` 缺失
   （indeterminate）/无 subMetas/子资产 uuid 非法/非法 JSON/
   主 UUID 不一致、网格引用缺失/指向其他 GLB/悬空子 UUID/
   expectedType 不符或缺失（indeterminate）、Safe 包装结构化
   返回。
   **真实函数 Mock 与假依赖 Mock 区分**：本套件为真实函数
   Mock（被测校验逻辑为真实实现，仅工程路径指向合成夹具）；
   `test-v041-revision1.js`/`test-b6-combos.js` 为假依赖 Mock
   （consistencyGate/inner/validateLayout 为真实提取，但
   verifyPrefabFileSafe 被替换为预设 true/false 假函数），
   其结论只证明判定/入口逻辑，不证明文件校验本身——该局限
   由本套件补足，两者不可互相替代。

**重跑统计**：真实校验 28/0；revision1 14/0（原 11 + R10/R10b/R11）；
B6 8/0（原 7 + C3b）；v0.4.1 Mock 30/0；识别 43/0；格式门 13/0；
旧回归 67/0（v0.1.3 基线）；旧加载 4/0；node --check main.js/
scene.js 通过。静态检查：createModelNode 唯一调用点（L1095）
传子 UUID、无主 UUID 回退；unlinkSync 3 处均为标记文件，
删除清单不含 last-run.json 与既有 assemble-last-run.json；
扩展交付物无完整 UUID、无邮箱、无夹具（合成夹具仅在
tests/fixtures-verify/，不进 ZIP）。

**重建 ZIP**：`ylgj-prefab-auto-v041-2026-12-11.zip` 32,307 B，
SHA-256 `6d311c4dcc00916949929db09ef16ebe8bfad7577cda6d174efb8045d72cca7b`，
顶层 `ylgj-prefab-auto/` 恰好 4 文件（main.js 83,177 B/1652 行
`759ba9d2…`；scene.js 11,759 B `c1851b2c…`；layout.json
16,528 B `b624ad16…`；package.json 4,236 B `2bc950d4…`，
版本 0.4.1），解压回验逐字一致。v0.4.0 原件四文件 SHA
前后未变（main `b440e32f…`、scene `921839f9…`、layout
`55a75641…`、package `93a04e47…`）。

**未验证**：Windows Creator 实机全部未验（加载/14 菜单/批量
组装拆除清除真实行为/FPS/包体/DC）；组合 4 重开工程为人工
步骤；磁盘 `.prefab.meta` UUID 字段结构待实机核对；合成夹具
只证明校验函数对合成输入的判定，不证明 Creator 真实文件
形态。等 ChatGPT 独立复审，不安装、不进阶段 1。

## 第三轮代码审核修订（2026-12-11，阶段 0 内）

阻断：AssetDB 查询失败被错误当成资源不存在。旧
`queryAssetInfo()` 请求成功无资源与请求抛错同返 `null`，
`refreshAsset()` 吞刷新异常；磁盘无文件时 consistencyGate
可能错误按组合 5 放行 `action:'create'`。本轮只改隔离副本
`main.js`（88,959 B/1731 行，SHA `17105f84…`），scene.js/
layout.json/package.json 未改；不安装、不进阶段 1。
Mock ≠ Creator 实机验证。

**修复**：
1. 新增严格三态查询 `queryAssetInfoStrict(url)`（L259）：
   `{state:'exists',uuid,info}` 查询成功且存在、UUID 有效；
   `{state:'absent'}` 查询成功确认不存在（返回 null/undefined）；
   `{state:'error',reason}` 查询抛错、返回结构异常（非对象/
   数组/无 uuid）或 UUID 无效——无法判定。旧 `queryAssetInfo`
   已删除，代码中 `queryAssetInfo(` 调用 0 处，无绕过入口。
2. 查询失败/结构异常/UUID 无效一律 fail-closed：返回
   `ok:false`，记录失败原因与资源路径，不按组合 5 放行、
   不返回 `action:'create'`、不创建/删除/覆盖 Prefab 或
   `.meta`。组合 5 仅在初查 `state:'absent'`（确认不存在）
   且磁盘无文件时到达。
3. `refreshAsset(url)`（L755）明确返回 `{ok:true}` /
   `{ok:false,reason}`；组合 3/4/6 刷新失败即停止保留现有
   文件，不把未知状态当刷新成功；刷新后查询失败同样停止。
4. 调用点排查表（全部迁移至严格查询，逐处处理）：

   | 调用点 | 处理 |
   |---|---|
   | consistencyGate 初查（L775） | error → `ok:false, combo:'query-error'`，记录原因+磁盘路径，禁止新建 |
   | 组合 6 刷新（L787）/刷新后查询（L793） | 刷新失败或查询 error → 停止保留 Prefab 与 .meta |
   | 组合 4 刷新（L821）/刷新后查询（L827） | 同上，禁止重建 |
   | 组合 3 刷新（L863）/刷新后查询（L869） | 刷新失败或查询 error → 停止，禁止组合 5/新建；确认 absent 才组合 5 |
   | recheckBatchPrefabs GLB 查询（L456） | 非 exists 拒绝下一批，error 与 absent 文案区分 |
   | assemblePreview Prefab 查询（L499） | error → 整组装停止（状态未知不做部分组装）；absent 才记 missing 留空 |
   | createOnePrefabInner GLB 查询（L1100） | error → fail-closed 停止不新建；absent → 找不到 GLB |
   | 创建后轮询查询（L1195/L1205）+刷新（L1200） | 查询/刷新失败 → 停止，Prefab 可能已生成但状态未知，保留文件人工核对，不当未生成 |
   | batch1 试跑 GLB 查询（L1423） | 非 exists 拒绝，error/absent 区分 |
   | confirmBatch 试跑 GLB（L1555）/批次 GLB（L1589） | 非 exists 拒绝确认 |

**新增真实依赖行为 Mock** `tests/test-assetdb-strict.js`
（原始输出 `tests/raw-assetdb-strict.txt`，18/0）：被测为真实
`queryAssetInfoStrict`/`refreshAsset`/`consistencyGate`/
`createOnePrefabInner`（逐字提取），不替换 queryAssetInfo 为
固定返回值；唯一注入 `Editor.Message.request` 假实现模拟
asset-db 成功/不存在/抛错/异常结构/刷新失败，驱动真实包装
错误分支。覆盖：包装三态+7 种异常结构、refreshAsset 成功/
失败、初查抛错+磁盘无文件 gate 与 inner 均拒绝、初查异常
结构拒绝、组合 3 刷新后查询抛错拒绝/确认不存在允许组合 5/
刷新失败停止、组合 4/6 刷新失败与刷新后查询抛错停止保留、
inner GLB 查询抛错拒绝、对照确认不存在组合 5 放行。拒绝用例
断言文件不变、无删除/写入/创建。`verifyPrefabFileSafe` 为
预设假函数（文件校验由 test-verify-real.js 真实套件覆盖），
本套件只证明查询判定与 fail-closed 入口逻辑。旧
test-b6-combos/test-v041-revision1 夹具同步改为经
Editor 假实现驱动真实严格包装（不再注入 queryAssetInfo 假函数）。

**重跑统计**：新严格查询套件 18/0；真实校验 28/0；
revision1 14/0；B6 8/0；v0.4.1 Mock 30/0；识别 43/0；
格式门 13/0；旧回归 67/0（v0.1.3 基线）；旧加载 4/0；
node --check main.js/scene.js 通过。静态检查：
`queryAssetInfo(` 0 处；createModelNode 唯一调用点（L1158）
传子 UUID、无主 UUID 回退；unlinkSync 3 处均为标记文件，
删除清单不含 last-run.json 与既有 assemble-last-run.json；
交付物无完整真实 UUID、无邮箱、无夹具。

**重建 ZIP**：`ylgj-prefab-auto-v041-2026-12-11.zip`
33,520 B，SHA-256
`9f0902d5aca4d573c6d6b80947e962c806bd581c5c8169888e20698bd94fa904`，
顶层 `ylgj-prefab-auto/` 恰好 4 文件（main.js 88,959 B/
1731 行 `17105f84…`；scene.js 11,759 B `c1851b2c…`；
layout.json 16,528 B `b624ad16…`；package.json 4,236 B
`2bc950d4…`，版本 0.4.1），解压回验逐字一致，夹具不进 ZIP。
v0.4.0 原件四文件 SHA 前后未变（main `b440e32f…`、scene
`921839f9…`、layout `55a75641…`、package `93a04e47…`）。

**未验证**：Windows Creator 实机全部未验（asset-db 真实
返回形态、refresh-asset 真实行为、加载/菜单/批量组装拆除
清除、FPS/包体/DC）；组合 4 重开工程为人工步骤；
`.prefab.meta` 结构待实机核对。等 ChatGPT 独立复审，
不安装、不进阶段 1。

## 第四轮修订（refreshAsset 显式失败返回值，2026-12-11）

- 阻断：`refreshAsset()` 只要请求不抛异常就返回成功，消息处理函数正常返回 `false` 时仍判刷新成功，组合 3/4/6 会继续刷新后核验。
- 修复：`refreshAsset()` 接收返回值，明确返回 `false` 时判失败并返回 `{ok:false, reason}`（reason 含资源路径与「refresh-asset 明确返回 false」）；返回 `undefined` 等无明确失败信号时仍判成功，不擅自判失败；抛错路径保留原有处理。组合 3/4/6 刷新失败即停止的既有逻辑随之生效，不返回 `action:'create'`，不创建/删除/覆盖 Prefab 或 `.meta`，已有文件保留。
- 新增真实函数测试（test-assetdb-strict.js S13–S16，原始输出 raw-assetdb-strict.txt）：refresh-asset 返回 false 时 refreshAsset 返回失败；返回 undefined 时返回成功；组合 3/4/6 刷新返回 false 后立即停止且断言无创建/删除/覆盖、已有文件保留。原有抛错测试（S2b/S7/S8 等）保留并全过，成功路径未破坏。
- 测试统计：assetdb-strict 23/0；真实校验 28/0；revision1 14/0；B6 8/0；Mock 30/0；识别 43/0；格式门 13/0；旧回归 67/0（v0.1.3 基线）；旧加载 4/0；node --check 通过。Mock≠Creator 实机验证；refresh-asset 真实返回值形态待 Windows 实机核对。
- 修改文件：ylgj-prefab-auto/main.js、tests/test-assetdb-strict.js、tests/raw-assetdb-strict.txt、本报告。v0.4.0 原件未改，未安装，未进阶段 1。不自行认定阶段 0 通过，等待 ChatGPT 独立复审。
