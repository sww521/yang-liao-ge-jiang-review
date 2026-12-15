# YLJ006-RUN-END-INVESTIGATION-01 专项调查报告

- 基线 Commit：`7be9a7538fcbcda0319dcef8ab8155ae19e600be`
- 工程：YLJ-006 独立灰盒 `yang-liao-ge-jiang-level1-greybox`
- 性质：只读调查。**本轮未修改任何游戏代码、场景、配置或 ZIP，未触碰 YLJ-001/002/003、C11、C12。**
- 证据：`GreyboxMain.ts` 源码（SHA256 `1ab35bd4d41f9c14114dd154d1c9b5de5400c6ad2d5ce9a67e52a9015673393d`）、B-A 三轮原始日志 `reports/YLJ006-B-A-REGRESSION-LOG-2026-12-15.log`（1101 行）。
- 证据等级：源码结论=E1 静态确认；日志结论=E3 Creator 3.8.6 实测确认；机制推断逐项标注，未验证不冒充实测。

## 1. RUN-BEGIN 代码位置与触发条件（E1+E3）

- `assets/scripts/GreyboxMain.ts` L56 `onLoad()`，L58 首行输出：
  `this.log('RUN-BEGIN', 'stage=1 formalScene=Level1RingIsland backendMustBe=Bullet builtinRun=INVALID')`
- `log()` 在 L52-54，经 `console.log` 输出，带实例字段 `runId`（L46-47 构造时生成）。
- 触发条件：组件所在节点进入运行场景、引擎调用 `onLoad`。三轮日志各 1 条（日志 L28/L489/L770），runId 分别 `...014735-1e63`、`...015119-2735`、`...015651-7c75`，证明 onLoad 链路与日志通道在运行期正常。

## 2. RUN-END 代码位置与触发条件（E1）

- 唯一输出点：L69 `onDestroy()` 首行 L70：
  `this.log('RUN-END', 'stage=1 formalScene=Level1RingIsland previewStopped')`
- 全工程 `assets/` 内 grep 确认：无 `onDisable`、无第二个 RUN-END 输出点、无定时器/回调延迟输出。RUN-END 后 L71-76 只做 `input.off` 解绑，不影响日志本身。
- 触发条件：引擎对该组件调用 `onDestroy`（节点销毁/场景卸载的组件销毁阶段），且当时 `console.log` 通道仍能把消息送回编辑器 Console。

## 3. 三轮缺失的日志事实（E3）

- 三轮 RUN-BEGIN=3、RUN-END=0（grep 计数）。
- 每轮日志都在运行期记录中途戛然而止，紧接着是编辑器侧 `[PreviewInEditor] 预览环境初始化完毕`（日志 L480/L761/L1101，即下一轮预览环境重置/停止后的初始化），中间没有任何组件销毁期日志。
- 第 2 轮结束瞬间出现关键证据：L756 `warn: [PreviewInEditor] IPC message has been lost.`——停止预览时，预览进程与编辑器之间的 IPC 通道已在拆除，有消息在传输中丢失。
- 三轮 euler 共 826 条全 `(0.0,0.0,0.0)`，运行期日志完整，缺失只发生在停止瞬间。

## 4. 根因判断：已证实与推测

### 已排除（证据充分）
1. **代码没写/写错**：L70 存在且为 onDestroy 首行，前面无可抛错代码挡住它（E1）。
2. **跑的是旧包**：三轮 BUILD 均含 B-A 的 `angularFactor=(0,0,0)` 与 `rotation=visualOnly`，与含 RUN-END 的同一版源码一致（E3）。
3. **Console 筛选/复制遗漏**：同一通道的 RUN-BEGIN、TICK、STATE 全部被采集，RUN-END 与它们同为 `console.log`、同前缀，不存在单独被过滤的路径（E3 推导，置信高）。

### 最可能根因（推测，未验证）
停止 PreviewInEditor 预览时，编辑器直接拆除预览 webview/IPC 通道并重置预览环境。此时二选一、现有证据无法区分：
- **A. onDestroy 未被调用**：预览进程被整体终止/重置，引擎没走完场景卸载的组件销毁流程；
- **B. onDestroy 被调用但日志丢失**：RUN-END 已 `console.log`，但 IPC 通道正在拆除，消息未送达编辑器（第 2 轮 `IPC message has been lost` 与此吻合，但不能证明丢的正是 RUN-END）。

两种情形的共同点：**RUN-END 挂在生命周期最末端（onDestroy），而预览停止恰好先拆日志通道**，这是设计上的脆弱点，与游戏逻辑无关。区分 A/B 需要一次带额外探针的实测（见 §6），本轮不改代码、不要求用户现在重测。

## 5. 最小修复方案（提案，未实施，待授权）

把 RUN-END 从“仅 onDestroy”提前到“onDisable 与 onDestroy 共用、只打一次”：

- 新增 `private runEndLogged = false;` 与 `private emitRunEnd(reason: string)`，内部先判标志、置位后再 `log('RUN-END', ...)`，防重复。
- `onDisable()` 调用 `emitRunEnd('onDisable')`；`onDestroy()` 调用 `emitRunEnd('onDestroy')` 后再做原 `input.off` 解绑。
- 理由：场景卸载时组件先 disable 后 destroy，onDisable 时机更早、日志通道存活概率更高；若 onDisable 仍被跳过，onDestroy 兜底；标志保证每轮至多一条。
- 不改 RUN-BEGIN、runId、日志格式（仅 reason 字段可区分来源）；不动 angularFactor、朝向、模型、碰撞体、平台、移动/跳跃/squash 任何逻辑。

### 可能影响
- 组件被单独禁用（非停止预览）也会打 RUN-END——本灰盒无此操作路径；reason 字段可区分，不会误判为预览停止。
- onDisable 在场景切换时触发：本工程单场景，无影响；未来多场景时 RUN-END 语义变为“本场景运行结束”，与 runId 配对仍成立。
- 若停止预览连 onDisable 都不调用（情形 A 的极端版），此修复仍可能缺失——那时只能接受“预览停止无结束标记”，改用下一轮 RUN-BEGIN 出现即推定上一轮结束的日志判读规则，不再改代码。

## 6. 修复后验证建议

1. 授权实施后，用户 Windows Creator 3.8.6 跑 1 轮：点 ▶ 运行约 30 秒 → 点 ■ 停止 → 先截图 Console 尾部、再复制完整日志。
2. 判定：出现同 runId 的 RUN-END（reason=onDisable 或 onDestroy）即闭合；仍缺失则判定为通道拆除先于一切组件回调，接受 §5 末尾的判读规则，不再追改。
3. 同时回归确认：RUN-BEGIN 仍 1 条/轮、无重复 RUN-END、移动/跳跃/朝向不受影响（本修复只加日志，不应有行为变化）。

## 7. 边界声明

本轮只新增本调查报告；未修改 GreyboxMain.ts、场景、物理参数、碰撞体、移动、跳跃、squash 及任何游戏逻辑；未重新打包 ZIP；未触碰 YLJ-001/002/003、C11、C12 与其他冻结工程；未将 YLJ-006 内容迁移到正式工程。修复实施须另行授权。
