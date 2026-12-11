# ground-v4 Prefab 子资源修复 v0.1.3 — Windows 实机验证准备

## 验证目标

验证 v0.1.3 试验扩展在 Cocos Creator 3.8.6 真实环境中，能否
正确读取 `ground-v4.glb.meta`、唯一识别 gltf-scene Prefab
子资源（`@f16a4`）、通过子 UUID 成功加载并创建临时模型节点、
生成独立 `ground-v4.prefab`、在专用预览场景组装 6 个地面
实例并完成回退演练；失败时严格失败关闭，不产生错误 Prefab
或残留节点；菜单②拆除仍受场景名称安全门保护。

## 当前状态（2026-12-11）

- v0.1.3 ZIP 已构建并公开交付，提交 `322609a6`，路径
  `deliveries/ground-v4-v013-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11-v013.zip`，
  22,656 字节，SHA-256 `a0a0942e…`。
- 只读审查结论：ZIP 内 4 文件与已审核隔离构建副本逐项一致
  （main.js `d7add431…`、scene.js `1009123c…`、
  package.json `08aa1642…`、layout-trial.json `0a8f326e…`）；
  `SUB_UUID_RE`（L410）、格式门（L482）、
  `resolvePrefabSubUuid`（L501，六项识别条件）、步骤 2.5
  （L744 起）与子 UUID 传递（L757）与已审核方案一致；
  v0.1.2 安全门（工程路径登记、场景名白名单
  `level1-assembly-preview`、菜单② ping 场景检查、六项
  Prefab 校验、组装失败统一回退、禁止回退主 UUID）
  全部保留，67 项安全回归全过。
- **本目录只是验证准备文档。实机试跑尚未授权、尚未执行。**
  安装 v0.1.3、菜单①、菜单③、菜单②预览场景操作、
  菜单②游戏场景安全门测试、菜单④ 是六项独立授权，
  每一项都须单独明确授权后才能做，不得把其中一项授权
  解释为其他操作也获授权。普通失败优先停止并收集日志，
  不因一次失败自行执行菜单②或④，不自行卸载、替换或
  恢复扩展，不自行删除节点/Prefab/资源/场景，
  不擅自保存任何场景。

## 已通过 vs 未验证（严格区分）

已通过（Node/Mock，非实机）：子资源识别 43 项、真实
`.meta` 24 项格式门 13 项、67 项安全回归、语法与加载
检查、无回退静态检查。

尚未验证（须 Creator 3.8.6 实机）：子 UUID 经
`assetManager.loadAny` 能否成功加载 Prefab；临时节点
创建走 `createNode` 还是 `instantiate`；`scene:create-prefab`
在 3.8.6 是否生效；独立 Prefab 能否通过六项校验；
6 实例组装与回退演练的真实画面；保存/重开后引用完整性。

## 文档清单

- `preflight-checklist.md` — 试跑前检查清单
- `windows-step-by-step.md` — 逐步操作说明（零编程基础）
- `expected-logs.md` — 预期日志、成功标准、失败判据
- `rollback-plan.md` — 失败回退步骤
- `acceptance-report-template.md` — 验收记录模板

## 安全边界（全程有效）

- 正式工程 `D:\桌面文件\yang-liao-ge-jiang` 严禁触碰，
  不打开、不复制、不改名。
- 只用测试工程
  `D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test`。
- 已有完整备份 `yang-liao-ge-jiang-v2-sheep-test-BACKUP-2026-12-11`，
  试跑前再确认它存在且完整。
- 不手工编辑任何代码；不删除/修改 GLB、`.meta`、Library、
  Prefab 或游戏场景；不重新导入 GLB。
