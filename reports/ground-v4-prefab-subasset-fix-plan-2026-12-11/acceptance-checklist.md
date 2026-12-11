# Windows Creator 3.8.6 实机验收清单（v0.1.3 试跑）

> 前提：本方案经 ChatGPT 审核通过、用户明确批准实施，
> v0.1.3 ZIP 已交付且 SHA-256 核对一致。
> 验收标准：只有 Creator 3.8.6 真实环境完成 Prefab 创建、
> 场景显示、保存、关闭重开验证，才能报告试跑通过。
> Mock 通过不等于实机通过。

## 0. 前置检查（任一不符即停，不自行处理）

- [ ] Creator 版本为 3.8.6；打开的是测试工程
      （登记路径 `D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test`，
      路径若已变先停下确认，不自行改白名单）。
- [ ] 已备份整个测试工程文件夹。
- [ ] `extensions/ylgj-scene-trial/package.json` 版本为 `0.1.3`；
      v0.1.2 已改名备份保留（见 risk-and-rollback.md 安装步骤）。
- [ ] `assets/resources/level1/ground-v4.glb` 存在；
      `ground-v4.prefab` 不存在（若已存在，先确认来源，
      按回退步骤处理后再试跑，不覆盖）。
- [ ] 打开独立预览场景 `level1-assembly-preview`；
      Hierarchy 无同名 `ground-v4` 节点、无旧组装根节点残留。
- [ ] Console 已清空，便于截取本次日志。

## 1. 执行菜单①试跑

- [ ] 点击菜单「① 试跑全流程」一次，不重复点击。
- [ ] 记录 Console 全量日志（截图或复制文本）。

预期日志要点（逐项核对，缺一即记录异常）：

- [ ] `ground-v4：GLB uuid=e8630a52-fdd9-49e5-8a1a-e661776d4b9f`
- [ ] `ground-v4：Prefab 子资源 uuid=e8630a52-fdd9-49e5-8a1a-e661776d4b9f@f16a4（gltf-scene）`
      —— **本修复的核心证据行**；若出现识别失败错误，
      原样回传错误全文，停止，不重试、不改 `.meta`。
- [ ] `临时场景节点已创建`，并记录 `via` 值
      （`createNode` 或 `instantiate`，二选一如实记录）。
- [ ] Prefab 创建与六项校验通过（日志含校验结果；
      mesh 引用数、节点名、nameMatch 提示如实记录）。
- [ ] 6 实例摆放完成（G1×4、G5、G6，`L2_Terrain`），
      回退演练拆除确认，待确认记录已写。
- [ ] 全程无 `download failed: import://…` 报错；
      若出现，原样回传报错全文与发生步骤，停止。

## 2. Prefab 文件与场景核对

- [ ] `assets/resources/level1/ground-v4.prefab` 已生成，
      记录文件大小与修改时间；对应 `.meta` 已生成，
      记录其 uuid（首次成功试跑须把真实 `ground-v4.prefab.meta`
      内容留证回传）。
- [ ] Assets 面板中该 Prefab 可选中，Inspector 显示正常
      （截图）。
- [ ] Hierarchy 无临时节点残留、无组装根节点残留
      （回退演练已拆除）；场景未被扩展自动保存。

## 3. 保存、关闭、重开验证

- [ ] 确认 Hierarchy 无残留后手动 Ctrl+S 保存预览场景。
- [ ] 关闭 Creator，重新打开测试工程与预览场景：
      场景正常打开、Console 无新增报错、Prefab 资产仍在。
- [ ] （可选但建议）把 `ground-v4.prefab` 拖入预览场景一次，
      确认模型显示正常（地面段形状、材质贴图无缺失），
      截图后删除该实例、不保存或保存前撤销，保持场景干净。

## 4. 人工确认（菜单③）

- [ ] 人工检查 Prefab 无误后，点击菜单「③ 人工确认试跑通过」。
- [ ] 确认通过标记写入成功（日志记录）；菜单③校验
      Prefab uuid 未变后才写标记，若报错原样回传、停止。

## 5. 失败处理（任一步失败时）

- [ ] 不重复点击菜单①；不重新导入 GLB；不清理 Library；
      不手动改 `.meta` / Prefab / 场景文件。
- [ ] 回传：Console 全量日志、扩展目录 `last-run.json`、
      失败步骤与报错原文、Hierarchy 与 Assets 面板截图。
- [ ] 场景有残留时用菜单②拆除（仅预览场景有效）；
      Prefab 文件已生成但校验未过时，按回退步骤人工删除
      Prefab 及其 `.meta` 后再议，不带病重跑。
- [ ] 需要彻底恢复时用整工程备份或 v0.1.2 扩展备份回退
      （risk-and-rollback.md）。

## 6. 回传证据清单（验收结论以此为准）

1. Console 全量日志（含子资源 uuid 行、`via` 值、校验结果）。
2. 扩展目录 `last-run.json` 全文。
3. `ground-v4.prefab` 大小、修改时间，及其 `.meta` 全文。
4. 截图：Assets 面板 Prefab 选中态、预览场景 Hierarchy、
   （如做）Prefab 拖入场景的显示效果。
5. 保存关闭重开结果（正常 / 异常原文）。
6. 菜单③确认结果。

证据齐全后由 ChatGPT 审核判定试跑是否通过；
判定前不扩大到其他资产、不进入批量组装。
