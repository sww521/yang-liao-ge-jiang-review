# Windows Creator 3.8.6 实机验收与失败回退

> 前提：本方案经 ChatGPT 审核通过、用户明确批准实施，
> v0.1.3 ZIP 已交付且 SHA-256 核对一致。
> 验收标准：只有 Creator 3.8.6 真实环境完成 Prefab 创建、
> 场景显示、保存、关闭重开验证，才能报告试跑通过。
> Mock 通过不等于实机成功。日志示例中 UUID 打码，
> 实机日志为完整值，回传时按约定处理。

## 0. 安装与前置检查（任一不符即停，不自行处理）

- [ ] 关闭 Creator；备份整个测试工程文件夹
      （唯一真正恢复手段）。
- [ ] `extensions/` 下现有 `ylgj-scene-trial`（v0.1.2）
      改名备份为 `ylgj-scene-trial-v012-backup`，不删除；
      解压 v0.1.3 ZIP 放入 `extensions/`，
      核对 `package.json` 版本为 `0.1.3`。
- [ ] Creator 3.8.6 打开测试工程（登记路径白名单内；
      路径若已变先停下确认，不自行改白名单）。
- [ ] `assets/resources/level1/ground-v4.glb` 存在；
      `ground-v4.prefab` 不存在（已存在先确认来源、
      按回退处理后再试跑，不覆盖）。
- [ ] 打开独立预览场景 `level1-assembly-preview`；
      Hierarchy 无同名节点、无旧组装根节点残留；
      Console 已清空。

## 1. 执行菜单①试跑与预期日志

- [ ] 点击菜单「① 试跑全流程」一次，不重复点击；
      记录 Console 全量日志。

预期日志要点（逐项核对，缺一即记录异常）：

- [ ] `ground-v4：GLB uuid=e8630a52-…4b9f`（实机为完整值）
- [ ] `ground-v4：Prefab 子资源 uuid=e8630a52-…@f16a4（gltf-scene）`
      —— **本修复核心证据行**；若出现识别失败错误，
      原样回传全文，停止，不重试、不改 `.meta`。
- [ ] `临时场景节点已创建`，记录 `via` 值
      （`createNode` 或 `instantiate`，如实记录）。
- [ ] Prefab 创建与六项校验通过（mesh 引用数、节点名、
      nameMatch 提示如实记录）。
- [ ] 6 实例摆放完成（G1×4、G5、G6，`L2_Terrain`），
      回退演练拆除确认，待确认记录已写。
- [ ] 全程无 `download failed: import://…` 报错；
      若出现，原样回传报错全文与发生步骤，停止。

## 2. Prefab 文件与场景核对

- [ ] `assets/resources/level1/ground-v4.prefab` 已生成，
      记录大小与修改时间；对应 `.meta` 已生成，
      首次成功试跑把其内容留证回传（按打码约定处理）。
- [ ] Assets 面板中 Prefab 可选中、Inspector 显示正常（截图）。
- [ ] Hierarchy 无临时节点残留、无组装根节点残留；
      场景未被扩展自动保存。

## 3. 保存、关闭、重开验证

- [ ] 确认无残留后手动 Ctrl+S 保存预览场景。
- [ ] 关闭 Creator，重新打开测试工程与预览场景：
      正常打开、Console 无新增报错、Prefab 资产仍在。
- [ ] （可选建议）把 Prefab 拖入预览场景一次确认显示正常
      （形状、材质贴图无缺失），截图后删除实例、
      不保存或保存前撤销，保持场景干净。

## 4. 人工确认（菜单③）

- [ ] 人工检查 Prefab 无误后点击菜单「③ 人工确认试跑通过」；
      确认通过标记写入（菜单③校验 Prefab uuid 未变后才写，
      报错则原样回传、停止）。

## 5. 失败处理与回退方法

试跑任一步失败：

- [ ] 不重复点击菜单①；不重新导入 GLB；不清理 Library；
      不手动改 `.meta` / Prefab / 场景文件。
- [ ] 回传：Console 全量日志、扩展目录 `last-run.json`、
      失败步骤与报错原文、Hierarchy 与 Assets 面板截图。
- [ ] 场景有残留：菜单②拆除（仅预览场景有效，
      场景名不符时扩展自动拒绝，不强行处理）。
- [ ] Prefab 文件已生成但校验未过：人工删除该 Prefab
      及其 `.meta` 后再议（扩展从不自动删 Prefab 文件），
      不带病重跑。
- [ ] 识别失败（步骤 2.5）：零写入、零残留，
      回传错误全文即可，工程无需清理。

扩展回退（验收不通过或需恢复 v0.1.2 时）：

1. 关闭 Creator，不保存场景修改（弹出保存提示选不保存）。
2. 删除 `extensions/ylgj-scene-trial`（v0.1.3），
   `ylgj-scene-trial-v012-backup` 改名回 `ylgj-scene-trial`。
3. 已生成的 Prefab 按上条人工处理；或整工程备份恢复。
4. v0.1.2 原包与 Release 全程未动，可随时重装。

失败不污染保证（逐阶段）：识别失败零写入；加载失败无节点
残留；create-prefab/校验失败时临时节点清理复查、Prefab 文件
留磁盘待人工处理且不写通过标记；组装失败统一回退拆除并复查；
扩展只写自身目录 3 个 JSON，不直接写 `.prefab`/`.scene`/`.meta`，
不写 UUID，不删用户资源，场景保存由用户手动。

## 6. 回传证据清单（验收结论以此为准）

1. Console 全量日志（含子资源 uuid 行、`via` 值、校验结果）。
2. 扩展目录 `last-run.json` 全文。
3. Prefab 大小、修改时间，及其 `.meta` 内容（打码约定）。
4. 截图：Assets 面板 Prefab 选中态、预览场景 Hierarchy、
   （如做）Prefab 拖入场景显示效果。
5. 保存关闭重开结果；菜单③确认结果。

证据齐全后由 ChatGPT 审核判定试跑是否通过；
判定前不扩大到其他资产、不进入批量组装。
