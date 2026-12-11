# v0.1.2 代码核查说明（6 个问题，逐项给证据）

> 证据写法：函数名、行号、日志原文均指 v0.1.2 `main.js`（1075 行）与
> `scene.js`（255 行）；行号可与同目录 `main.js` / `scene.js` 逐行对照。
> 关键函数全文见 `key-functions-v012.md`。

## 1. 清理临时节点失败时，是否保留真实 UUID 及残留状态？

**是。** 三处清理失败路径都保留：

- `createOnePrefabInner` 第 7 步（main.js 第 780–790 行附近）：
  `cleanupSceneNode` 返回 `ok:false` 时，`result.ok` 保持 `false`，
  `ctx.nodeUuid` **不清空**（注释写明“节点仍可能残留，留给外层兜底
  与报告”），`result.steps.cleanup` 记入清理结果，`result.error`
  追加“场景可能残留名为 ground-v4 的临时节点；请在 Hierarchy 面板
  人工删除后再重跑。”
- 第 5、6 步失败分支（超时未生成 Prefab、文件校验失败）：同样先调
  `cleanupSceneNode`，记入 `result.steps.cleanup`，清理失败时在
  `result.error` 后追加同样的残留提示。
- 外层 `createOnePrefab` 异常兜底（main.js 第 642–662 行）：
  `ctx.nodeUuid` 有值时把它写进 `result.steps.nodeUuid`，再调
  `cleanupSceneNode` 记入 `result.steps.cleanup`；清理失败时追加残留
  提示。注释写明“须留在报告里供人工查找，不得假装已清理”。
- `cleanupSceneNode` 本身（main.js 第 369 行起）：删除失败、场景脚本
  无响应、返回 `null` 或返回对象没有布尔型 `ok` 时都返回
  `{ ok:false, removed:false, reason }`，`reason` 非空，并输出
  `[PrefabAuto]` 错误日志（v0.1.1 是 `warn` 且不返回结果）。
- 场景脚本 `scene.js` 的 `removeNode`（第 124 行起）：删除后从场景根
  重新用 `findNodeByUuid` 查找该 uuid，仍能查到返回 `ok:false`
  （错误含“仍在场景树里”），查不到才返回 `ok:true, removed:true`；
  节点本来就不存在返回 `ok:true, removed:false`。
- 残留状态进报告：`runList` 把 `results[0]`（含 `steps.cleanup`、
  `steps.nodeUuid`、`error`）写进 `last-run.json`；Mock 测试 T3、T4
  覆盖了删除成功 / 本来不存在 / 删除失败 / 无响应 / 返回 null /
  nodeUuid 为空六种返回，T4 覆盖了 `steps.nodeUuid` 保留未清空。

**未承诺的事：** 报告里保留的是清理失败时仍有效的 uuid 与“可能残留”
的判定，不是“节点一定还在”的实测结论——删除后复查查不到才算成功，
查不到的原因在 Mock 里无法区分“真删掉了”与“场景脚本没找到”。

## 2. 删除预览节点失败时，是否阻止写入待确认记录？

**是。** 两处删除预览组装根节点（`Level1_Assembly_Preview`）的失败
都直接 `return`，`writeTrialPending` 不可达：

- 回退演练失败：`trialRunImpl` 第 1030 行附近，`rollbackAssembly('回退演练')`
  返回 `ok:false` 时输出“试跑失败：回退演练未确认拆除”，并提示在
  Hierarchy 人工检查该节点、手动删除、不要保存带残留的场景，然后
  `return`。
- 组装失败回退：`assemblePreview` 抛错、返回错误、实例数不等于 6，
  三路都先调 `rollbackAssembly` 再 `return`（实例数不符一路还在回退
  失败时追加“场景可能残留组装根节点”提示）。
- 全扩展只有 `trialRunImpl` 第 1033 行一处调用 `writeTrialPending`
  （`grep writeTrialPending(` 全文件：定义 1 处 + 调用 1 处），且该调用
  在回退演练通过之后。Mock 测试 T5 覆盖了三路回退与成功对照组：
  失败时不写 `trial-pending.json`、不输出通过；成功时写待确认记录且
  `removeAssembly` 恰好调用 1 次。

## 3. 报告文件写入失败时，是否绝对不会写入待确认文件？

**是，结构上保证。** `runList`（main.js 第 794 行起）写 `last-run.json`
时记录 `reportWritten`：成功为 `true`，抛错时输出 `[PrefabAuto]`
错误日志并设为 `false`。`trialRunImpl` 在 `runList` 返回后**立即**
检查（第 987 行），在组装之前、写待确认记录之前：

```
const report = await runList([TRIAL_NAME], 'trial');
if (!report.reportWritten) {
  error('==== 试跑失败：运行报告（last-run.json）未成功写入，试跑按失败处理；待确认记录不会写入，试跑全流程通过不会输出。====');
  return;
}
```

检查通过后才继续组装；`writeTrialPending` 的唯一调用点在第 1033 行，
在检查之后、回退演练通过之后。Mock 测试 T6 把 `__dirname` 指向不存在
目录使写入必然失败，验证了 `reportWritten=false`、日志含“写运行报告
失败”、不输出成功行、不写 `trial-pending.json`。

**限定：** “绝对”指代码路径上没有第二条写待确认记录的路（全文件
`writeTrialPending` 调用只有 1 处；`trial-pending.json` 的写入只在
该函数内）。它不保证磁盘本身不出别的问题——例如扩展目录不可写时，
`last-run.json` 与 `trial-pending.json` 都写不进去，试跑按失败处理，
这是设计意图。

## 4. 扩展是否可能在异常情况下自动保存场景？

**否。** 全文件 grep 证据：

- `main.js` 与 `scene.js` 中 `save` 出现 0 次（`grep -c save` 两文件
  均为 0）。
- 没有 `scene:save`、`saveScene`、`save-scene` 之类的编辑器消息调用。
- 扩展的写操作只有 3 处 `writeFileSync`，全部写扩展目录内的
  `last-run.json`、`trial-pending.json`、`trial-passed.json`；
  删除操作只有 `unlinkSync` 删 `trial-pending.json`（人工确认时）与
  `resetAll` 的固定标记文件名清单；不直接写 `.prefab` / `.scene` /
  `.meta`，不写 UUID，不删除用户资源文件。
- 保存完全由用户在第 9 步手动 Ctrl+S，且操作说明要求先确认
  Hierarchy 无残留再保存；有残留时明确写“不要保存带残留的场景”。

## 5. 回退失败时，用户如何确认场景中是否残留节点？

**方法（日志 + Hierarchy + 证据清单，三层）：**

1. **日志点名：** 回退失败时 Console 明确输出节点名
   `Level1_Assembly_Preview` 与“场景可能残留组装根节点”；回退演练
   失败时输出“请在 Hierarchy 面板人工检查名为 Level1_Assembly_Preview
   的节点是否残留，手动删除后再重跑试跑；不要保存带残留的场景。”
2. **Hierarchy 检查：** 在 Creator 的 Hierarchy 面板里找
   `Level1_Assembly_Preview`：在就是残留，手动删除；不在就是已清。
   操作说明第 6 步失败表与第 10 步回退步骤都写了这一条。
3. **证据：** `02-证据清单` 要求失败时附 Hierarchy 截图并标出残留
   节点名；`last-run.json` 的 `errors` 里有同一条失败信息。
4. **恢复：** 人工删除残留节点后重跑试跑；不要保存带残留的场景。
   若不确定，先按第 1 步的整工程备份恢复（自动拆除不是备份的替代品）。

## 6. 试跑完成后，如何确认没有覆盖或修改正式游戏场景？

**三层确认（扩展侧保证 + 人工核对）：**

1. **扩展拒绝在游戏场景里运行：** `trialRunImpl` 开头核对当前场景名
   必须是 `level1-assembly-preview`，不是就拒绝（日志原文：
   “当前场景是‘……’，不是专用预览场景 level1-assembly-preview。
   试跑全流程只在预览场景里摆实例，游戏场景一律拒绝”）。所有场景
   操作（创建临时节点、摆 6 实例、回退拆除）都走预览场景的场景脚本桥。
2. **扩展不写游戏场景文件：** 扩展从不自动保存场景（见问题 4 的
   grep 证据）；不直接写 `.scene` / `.meta`；Prefab 只为 `ground-v4`
   一个资产创建，且只在预览场景里验证。
3. **人工核对（第 9 步，具体方法已补进操作说明）：**
   - 文件检查（主要方法）：在文件资源管理器找到游戏场景文件
     `level1-first-stubborn.scene`，右键属性看修改日期与大小，与第 1 步
     备份文件夹里的同名文件逐项比对，必须完全一致。
   - Hierarchy 检查（辅助方法）：双击打开游戏场景只看不动，确认是
     平时节点、Console 无新增红色报错；看完关标签页。若关标签页时被
     问“是否保存”，说明场景被改动过，选“不保存”。
   - 异常恢复：两者不一致、被问是否保存、或 Hierarchy 多出不认识的
     节点时，停下且不要保存；先记录两个文件的修改日期与大小、异常节点
     名并反馈；再从第 1 步备份把 `level1-first-stubborn.scene` 与同名
     `.scene.meta` 拷回工程对应位置覆盖（只覆盖这两个文件），重开
     Creator 再核对。

**诚实限定：** 扩展自身不能“证明”游戏场景没被改——它只能保证自己
不打开、不写、不保存游戏场景。最终确认靠第 9 步的文件比对（备份是
唯一真正的恢复手段）；第 1 步的整测试工程文件夹备份是试跑前必须做的。
