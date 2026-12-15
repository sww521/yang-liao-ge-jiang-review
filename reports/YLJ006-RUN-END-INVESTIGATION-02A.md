# YLJ006-RUN-END-INVESTIGATION-02A 根因判断补充说明

- 基线：调查报告 Commit `6e30a7a8`
- 性质：只读补充。**本轮未修改 GreyboxMain.ts、任何代码、场景、Prefab、配置或 ZIP，未制作测试包，未要求用户打开 Creator，未触碰 YLJ-001/002/003、C11、C12、D1，未将 YLJ-006 内容迁移到正式工程。**

## 1. 已证实事实（E3 Creator 3.8.6 实测）

- `onDisable()` 与 `onDestroy()` 均已接入共用 `emitRunEnd(reason)`（E1 静态确认，GreyboxMain.ts L70-83）。
- 停止预览后，Console 中**没有收到 RUN-END 日志**：修复后一轮 RUN-BEGIN 1 条、RUN-END 0 条，日志尾为最后一条 TICK 后直接 `[PreviewInEditor] 预览环境初始化完毕`。
- 修复前一轮停止瞬间曾出现 `[PreviewInEditor] IPC message has been lost` 警告；该警告只证明当时有 IPC 消息丢失，不证明丢失的正是 RUN-END。

## 2. 当前根因判断（未完全证明）

- **当前判断**：预览日志通道可能先于运行时结束日志关闭（即用户反馈的“停止预览时日志通道先关闭”），导致 RUN-END 即使已输出也未送达 Console。
- 该判断**尚未由源码或独立实验完全证明**，不得写成已证实事实。现有证据同样不能排除另一种情形：停止预览时编辑器直接重置预览环境，`onDisable()`、`onDestroy()` 根本未被调用。
- 因此根因表述统一为：**当前根因判断为日志通道可能先关闭；回调是否执行尚未证实。**

## 3. 尚未证实事项

- `onDisable()` 是否实际执行：未证实。
- `onDestroy()` 是否实际执行：未证实。
- 日志通道关闭与运行时回调的先后时序：未证实。
- `localStorage` 在 Creator 3.8.6 PreviewInEditor 环境中的可用性与跨轮持久性：未验证。

## 4. 方案 A 修正后的验收定义

- `[PreviewInEditor] 预览环境初始化完毕` 只能记为 **`PREVIEW-RESET-OBSERVED`**（观察到预览环境重置）。
- 它**不能证明上一轮运行时正常结束**，不能证明 `onDisable()`/`onDestroy()` 已执行。
- **不得用它替代 RUN-END，不得据此宣布 RUN-END 通过。** RUN-END 项继续标记 UNVERIFIED，直到获得运行时结束的直接证据。
- `PREVIEW-RESET-OBSERVED` 的用途仅限于日志分段与时序参照（区分相邻轮次记录），不构成结束验收证据。原调查报告 §5 方案 A、§6 推荐口径中“以编辑器标记为结束标记、RUN-END 缺失不判失败”的表述，以本补充为准予以修正。

## 5. 方案 B 证据边界与最小验证思路

方案 B：`emitRunEnd(reason)` 内同步持久化上一轮 runId 与 reason，下一轮 `onLoad` 读出并报告、随后清除。

证据边界：

- **下一轮成功读到上一轮持久化的 runId 与 reason**：可以证明上一轮结束回调曾执行并成功写入记录（回调执行已证实，日志丢失在通道侧）。
- **没有读到记录**：**不能直接证明回调未执行**。还须排除存储不可用、写入失败、记录被清除或环境隔离等原因后，才能倾向于“回调未执行”的判断，且仍属推断。
- `localStorage` 在 Creator 3.8.6 PreviewInEditor 环境中的可用性**仍需验证**，不得预设可用。

最小验证思路（须另行授权后实施，本轮不实施）：

1. 先做存储可用性探针：运行时写入一个已知键值，下一轮读回，确认 PreviewInEditor 环境下 localStorage 可写、可读、跨轮保留。
2. 可用性确认后，再在 `emitRunEnd` 内同步写入 runId+reason，下一轮 `onLoad` 读出报告并清除防重复。
3. 跑 2 轮：第 2 轮读到第 1 轮记录 ⇒ 回调执行已证实；未读到 ⇒ 结合第 1 步结果判断，仍不得直接断言回调未执行。
4. 修改范围仅限 GreyboxMain.ts 日志段；不改 RUN-BEGIN/runId 生成、B-A 物理与任何玩法。

风险：

- PreviewInEditor 环境可能隔离或清空 localStorage，探针结果可能只反映该环境行为，不能外推到微信真机。
- 同步写入若抛错可能影响回调后续逻辑，实施时须隔离异常、不得阻断原有解绑与销毁路径。
- 记录清除时机不当可能造成重复报告或误删，须防重并在验收中核对每轮至多一条结束记录。

## 6. 结论

- 已证实：停止后没有收到 RUN-END。
- 当前判断：预览日志通道可能先于运行时结束日志关闭（未完全证明）。
- 尚未证实：`onDisable()`、`onDestroy()` 是否实际执行；localStorage 在 PreviewInEditor 中的可用性。
- 方案 A 标记降级为 `PREVIEW-RESET-OBSERVED`，不替代 RUN-END、不宣布通过。
- 方案 B 可在存储可用性先行验证后，用“读到记录”单向证明回调曾执行；“未读到”不能反向证明回调未执行。

完成后等待 ChatGPT 审查，不自行进入实施阶段。
