# YLJ006 生命周期正向对照实验方案（PLAN-01）

任务编号：YLJ006-LIFECYCLE-POSITIVE-CONTROL-PLAN-01
状态：**仅方案设计，未实施，未修改任何文件**，等待 ChatGPT 独立审查。未经明确授权不得实施。

基线：DIAG06 代码 `b90847a`；M0 `5245504b`、M1 `8d757a42`、M2 `b3737c0a`、M3 `355d2807`、M4 及汇总 `951f6892`。

## 一、背景与目的

M0–M4 已证实：普通运行态手动记录链正常（M0 两轮 `write_ok_readback_ok`），已写入记录跨 Creator 重启完整保留（M4）；但四种结束方式（正常停止、暂停后停止、预览中关 Creator、停止后关工程）下，`onDisable`/`onDestroy` 均无任何可观测记录（`no_attempt_evidence`，Console 无 CALLBACK_ENTER/RUN-END）。A 类不可分性仍在：回调未执行、ATTEMPT 写入失败、环境先拆除，三者无法区分。

本方案设计两个**正向对照**实验，在 Preview 正常运行期间、与 Preview 停止完全无关的条件下，主动触发独立测试组件的 `onDisable` 与 `onDestroy`，验证：

- A：主动禁用组件时，`onDisable` 是否执行、能否留下 Console 入口标记与存储记录；
- B：主动销毁独立测试对象时，`onDestroy` 是否执行、是否伴随 `onDisable`，两者能否分别记录与区分。

若正向对照通过，则 M1–M4 的记录缺失可进一步收窄为「停止路径下回调未被调用，或环境在回调前已拆除」一类原因（仍不能在两者间定案，见第十节）；若正向对照不通过，则问题在回调记录链本身，与停止路径无关。两种结果都有诊断价值。

## 二、总体设计

- **独立测试组件**：新增 `LifecycleProbeTarget`（被测组件）与 `LifecycleProbeController`（独立控制器）两个脚本，**不修改 `GreyboxMain.ts`**，不复用其私有诊断函数；记录逻辑按 DIAG06 已审查的语义（ATTEMPT 先行、立即读回、RESULT、五态 + `write_ok_readback_unavailable`）在探针脚本内独立实现。
- **独立测试场景**：新增一个最小场景文件（仅 Main Camera + 挂控制器的空节点），**不修改现有 `Level1RingIsland.scene`**，不触碰灰盒场景、Prefab、模型、物理参数与玩法。控制器在运行时动态创建测试节点并挂载被测组件，场景内不预置被测对象。
  - 取舍说明：独立场景与灰盒场景环境不完全相同（无物理世界、无 GreyboxMain）。正向对照要验证的是「PreviewInEditor 正常运行态下生命周期回调与记录链」，与灰盒内容无关，独立场景隔离性更好、无误改现有场景风险。若审查方要求同场景环境，备选为在灰盒场景编辑器中临时添加控制器节点、测试后不保存场景，并以场景文件哈希前后一致为验收条件；本方案默认推荐独立场景。
- **两测试相互隔离**：A、B 分别在两次独立的 Preview 启动中执行。控制器启动后等待按键选择（按 `1` 跑 A、按 `2` 跑 B），选定后才创建被测对象；每次启动只跑一个测试，生成唯一 runId，互不干扰。
- **Console 入口标记先行**：被测组件每个回调的第一行先输出 Console 入口标记，再做任何存储操作。Console 标记与存储记录构成两条独立证据，任一缺失都能定位到具体环节。
- **独立诊断 Key 与唯一 runId**：使用 `YLJ006_LCPC_` 前缀，与 DIAG06 的 `YLJ006_DIAG06_` 完全分离，不覆盖、不清理 DIAG06 已有数据。runId 格式 `YLJ006-LCPC-<yyyyMMddHHmmss>-<4位十六进制随机>`，ASCII；写入前检查该 runId 的 START 键不存在，冲突则重新生成。
- **Preview 运行中完成读回**：触发动作后控制器等待固定帧数/时长，在 Preview 仍运行时读回全部事件键并输出判定，**不依赖 Preview 停止、不依赖下一轮启动**，避免把回调执行与 Preview 停止混为一谈。
- **实验窗口与解除武装**：被测组件只在 `probeArmed=true` 期间记录回调。读回判定完成后控制器先输出 `TEST_COMPLETE` 标记、再将 `probeArmed` 置 false，之后用户才停止 Preview。这样停止 Preview 时可能发生的销毁不会写入本轮记录、不会与实验窗口内的结果混淆；判定快照以 `TEST_COMPLETE` 时刻为准。此设计在报告中明示，不隐藏停止阶段行为——停止阶段行为已由 M1–M4 覆盖，本实验只测运行态主动触发。
- 不使用 Probe05 向游戏发送消息，不调用任何 Creator 编辑器停止接口，不改正式工程与冻结工程（YLJ-001/002/003、C11、C12、D1）。

## 三、存储结构

每轮事件键（每键只写一次、互不覆盖，诊断期间不清理）：

| 事件键后缀 | 写入者 | 内容要点 |
|---|---|---|
| `START` | 控制器 | runId、testId（A/B）、startedAt、seq |
| `TARGET_ENABLE` | 被测组件 onEnable | enteredAt、seq |
| `DISABLE_ATTEMPT` / `DISABLE_RESULT` | 被测组件 onDisable | enteredAt、seq；RESULT 含 writeState、error |
| `DESTROY_ATTEMPT` / `DESTROY_RESULT` | 被测组件 onDestroy | enteredAt、seq；RESULT 含 writeState、error |
| `READBACK` | 控制器 | 读回判定 JSON 原样保存 |

键名全形：`YLJ006_LCPC_RUN_<runId>_<EVENT>`。另设指针键 `YLJ006_LCPC_LAST_A`、`YLJ006_LCPC_LAST_B` 保存最近一轮 runId，仅供事后人工核对，不作判定依据、不覆盖 DIAG06 数据。

每条记录为 JSON，至少含：`runId`、`testId`、`event`、`callback`（如适用）、`seq`（全轮共享递增序号，由控制器持有、被测组件引用同一计数对象）、`enteredAt`（ISO 时间）与 `tMs`（相对本轮启动的毫秒数，便于看先后间隔）。RESULT 记录另含 `writeState` 与 `error`（原始异常信息）。

写入段语义与 DIAG06 一致：先写 ATTEMPT 并立即读回校验，再写 RESULT；状态区分 `write_ok_readback_ok` / `write_ok_readback_mismatch` / `write_ok_readback_unavailable`（读回抛异常，保留原始异常）/ `write_error_persisted` / `attempted_unknown`（ATTEMPT 在、RESULT 缺失时下一读回的观测态）/ `no_attempt_evidence`（ATTEMPT 与 RESULT 均无）。每个写入段独立 try/catch，诊断异常不得影响控制器流程与被测对象生命周期本身。

## 四、实验 A：主动禁用组件

执行顺序（单次 Preview 启动内完成）：

1. 用户打开独立测试场景，点 ▶ 启动 Preview，先点一下游戏画面确保键盘焦点。
2. 按 `1`：控制器生成 runId，写 `START`，输出 `[LCPC] TEST_BEGIN test=A runId=...`。
3. 控制器动态创建测试节点（挂在场景根下）、`addComponent(LifecycleProbeTarget)`、注入 runId/计数器/`probeArmed=true`；被测组件 `onEnable` 输出入口标记并写 `TARGET_ENABLE`。
4. 等待约 0.5 秒（scheduleOnce），控制器输出 `[LCPC] CONTROL_DISABLE_BEGIN` 并记录禁用前 `target.enabled` 值。
5. 控制器执行 `target.enabled = false`（**只禁用组件，不销毁节点、不移除组件、不停用节点**）。
6. 等待约 0.5 秒，控制器记录禁用后 `target.enabled`、`node.isValid`、组件是否仍存在，输出 `[LCPC] CONTROL_DISABLE_DONE`。
7. 控制器读回本轮全部事件键，逐键输出 RAW，再输出 `[LCPC] READBACK-JUDGE {...}` 并写 `READBACK` 键。
8. 控制器输出 `[LCPC] TEST_COMPLETE test=A`，解除武装；用户此时才点 ■ 停止 Preview，复制完整 Console 日志。

**如何保证 A 不意外触发 onDestroy**：全程不调用 `destroy()`、不 `removeComponent`、不将节点 `active` 置 false（节点停用会触发 onDisable 且路径不同，本实验只测组件禁用）、测试节点父级为场景根且不被任何逻辑移除；读回时断言 `node.isValid === true` 且组件实例仍可引用；判定要求实验窗口内无 `DESTROY_ATTEMPT/RESULT`、Console 无 onDestroy 入口标记。若出现 DESTROY 记录，判定为实验污染、结果作废并查明原因，不计入结论。

预期 Console 顺序（A 成功时）：

```
[LCPC] TEST_BEGIN test=A runId=YLJ006-LCPC-...
[LCPC] CALLBACK_ENTER test=A callback=onEnable runId=... seq=..
[LCPC] CONTROL_DISABLE_BEGIN enabledBefore=true
[LCPC] CALLBACK_ENTER test=A callback=onDisable runId=... seq=..
[LCPC] SEGMENT name=DISABLE writeState=write_ok_readback_ok
[LCPC] CONTROL_DISABLE_DONE enabledAfter=false nodeValid=true
[LCPC] READBACK-RAW ...（逐键）
[LCPC] READBACK-JUDGE {"test":"A","disable":"write_ok_readback_ok","destroy":"no_attempt_evidence",...}
[LCPC] TEST_COMPLETE test=A
```

## 五、实验 B：主动销毁独立测试对象

执行顺序（另一次独立 Preview 启动）：

1. 打开同一独立测试场景，点 ▶，点游戏画面，按 `2`。
2. 控制器生成新 runId，写 `START`，输出 `TEST_BEGIN test=B`；创建测试节点并挂载被测组件（同 A 步骤 3），`onEnable` 记录。
3. 等待约 0.5 秒，控制器输出 `[LCPC] CONTROL_DESTROY_BEGIN`，记录销毁前 `node.isValid`、`target.enabled`。
4. 控制器执行 `testNode.destroy()`（销毁独立测试对象本身，不触碰其他节点）。
5. 等待约 0.5 秒（Cocos 销毁为帧末延迟执行，等待覆盖该延迟），控制器记录销毁后 `node.isValid`，输出 `[LCPC] CONTROL_DESTROY_DONE`。
6. 读回全部事件键并输出 `READBACK-JUDGE`，写 `READBACK` 键；输出 `TEST_COMPLETE test=B`，解除武装（对象已销毁，此步仅为标记）；用户停止 Preview 并复制日志。

**B 中 onDisable 与 onDestroy 如何区分**：两者各有独立事件键（`DISABLE_*` 与 `DESTROY_*`）、独立 Console 入口标记（`callback=onDisable` / `callback=onDestroy`）、共享递增 `seq` 与各自 `enteredAt/tMs`。判定按 seq 排序核对先后：引擎预期销毁时先 onDisable 后 onDestroy，但本实验不预设结论——只记录实际观测：两者都有、只有 onDestroy、只有 onDisable、两者都无，四种结果分别判定（见第六节）。记录中 `callback` 字段与键名双重标识，不合并、不判重、不覆盖。

预期 Console 顺序（B 两者都触发时）：

```
[LCPC] TEST_BEGIN test=B runId=YLJ006-LCPC-...
[LCPC] CALLBACK_ENTER test=B callback=onEnable runId=... seq=..
[LCPC] CONTROL_DESTROY_BEGIN nodeValidBefore=true
[LCPC] CALLBACK_ENTER test=B callback=onDisable runId=... seq=..
[LCPC] SEGMENT name=DISABLE writeState=write_ok_readback_ok
[LCPC] CALLBACK_ENTER test=B callback=onDestroy runId=... seq=..
[LCPC] SEGMENT name=DESTROY writeState=write_ok_readback_ok
[LCPC] CONTROL_DESTROY_DONE nodeValidAfter=false
[LCPC] READBACK-RAW ...（逐键）
[LCPC] READBACK-JUDGE {"test":"B","disable":"write_ok_readback_ok","destroy":"write_ok_readback_ok","order":"disable<destroy",...}
[LCPC] TEST_COMPLETE test=B
```

## 六、判定标准

每轮逐项判定，不合并、不平均。A、B 各建议执行 2 轮。

| 情形 | 观测组合 | 判定 |
|---|---|---|
| 成功（A） | CONTROL 标记齐全；onDisable 入口标记出现；`DISABLE_RESULT.writeState=write_ok_readback_ok`；窗口内无 DESTROY 证据；`nodeValid=true` | 主动禁用可触发 onDisable 且记录链完整 |
| 成功（B） | CONTROL 标记齐全；onDestroy 入口标记出现且 `DESTROY_RESULT=write_ok_readback_ok`；onDisable 有无与 seq 顺序如实记录 | 主动销毁可触发 onDestroy 且记录链完整；onDisable 伴随情况以实测为准 |
| 写入失败 | 入口标记出现，但 RESULT 为 `write_error_persisted`，或 ATTEMPT 在而 RESULT 缺失（`attempted_unknown`） | 回调已执行，存储写入环节失败；与回调未触发严格区分 |
| 读回不一致 | RESULT 为 `write_ok_readback_mismatch`（内容真不一致）或 `write_ok_readback_unavailable`（读回抛异常，保留原始异常） | 写入已尝试，读回校验异常；不伪装成成功或失败 |
| 回调未触发 | CONTROL_BEGIN/DONE 标记齐全且状态变化已确认（A：`enabledAfter=false`；B：`nodeValidAfter=false`），但无对应入口标记、无 ATTEMPT | 动作已执行但回调未被观测到触发；这是正向对照的关键阴性结果，须原样报告 |
| Console 缺失、存储在 | 无入口标记但 ATTEMPT/RESULT 存在且一致 | 回调执行且存储成功，Console 标记丢失；不判回调失败 |
| 实验污染 | A 窗口内出现 DESTROY 证据；或 runId 冲突；或 CONTROL 标记缺失（动作未确认执行） | 本轮作废，查明后重跑，不计入结论 |

注意：`no_attempt_evidence` 在本实验中的含义与 DIAG06 相同——只说明无尝试证据；但因本实验有 CONTROL 标记证明动作确实执行、且 Preview 全程运行、环境未拆除，阴性结果的解释空间比 M1–M4 窄得多，这正是正向对照的价值。

## 七、文件变更清单（实施时）

仅新增，不修改任何现有文件：

1. `assets/scripts/LifecycleProbeTarget.ts` + `.meta`（`imported: false`，强制编辑器导入编译——沿用既有教训）
2. `assets/scripts/LifecycleProbeController.ts` + `.meta`（同上）
3. `assets/scenes/LifecycleProbe.scene` + `.meta`（最小场景：Main Camera + 控制器节点；以现有空场景结构为模板生成，脚本 UUID 与 `.meta` 一致）
4. `evidence/LCPC-IMPLEMENT.md`（实施说明）
5. 操作指南新增独立文件或独立章节（M0–M4 指南不动，避免与 DIAG06 流程混淆）
6. `SHA256SUMS.txt` 重生成、目录树更新、ZIP 重打包（交付流程同 DIAG06）

明确不改：`GreyboxMain.ts`、现有场景、Prefab、模型、材质、物理参数、玩法代码、正式工程、冻结工程、Probe05。实施时以 `GreyboxMain.ts` 与现有场景文件哈希前后一致为验收项之一。

## 八、执行顺序（实施获批后）

1. 实施新增文件，本地静态断言（语法转译、键名/状态字符串、隔离前缀、无 DIAG06 键写入）后打包，先经 ChatGPT 静态审查，再由用户实测（沿用既有流程）。
2. 用户解压新包打开工程，打开 `LifecycleProbe` 场景（不要打开灰盒场景做本实验），确认层级只有 Main Camera 与控制器节点。
3. A 第 1 轮：▶ → 点画面 → 按 `1` → 等待出现 `TEST_COMPLETE` → ■ → 复制完整 Console 日志发回。
4. A 第 2 轮：重复步骤 3。
5. B 第 1 轮：▶ → 点画面 → 按 `2` → 等待 `TEST_COMPLETE` → ■ → 复制日志。
6. B 第 2 轮：重复步骤 5。
7. 每轮记录 runId 与操作时间；日志逐轮归档判定，报告推送审查。期间不清理 localStorage、不按 M、不改代码。

## 九、回滚方式

删除第七节新增的全部文件并重新打包即可完全回滚；因未修改任何现有文件，灰盒工程与 DIAG06 诊断能力不受影响。localStorage 中 `YLJ006_LCPC_` 键保留不清理（与 DIAG06 记录同等对待，留作证据）；如需清理须另行授权。回滚验收：工程文件清单与实施前一致、`GreyboxMain.ts` 哈希不变、灰盒场景可正常预览。

## 十、验收标准与证据边界

验收（实施与实测阶段）：

- A、B 各 2 轮日志完整，CONTROL/CALLBACK_ENTER/SEGMENT/READBACK-JUDGE/TEST_COMPLETE 标记齐全或缺失情况如实记录；
- 每轮判定落入第六节表格的明确一行，不跨级、不合并；
- DIAG06 已有数据未被覆盖（抽查既有 runId 记录仍可读回）；
- 现有文件哈希不变，新增文件清单与第七节一致。

证据边界（不夸大）：

- 正向对照通过，只证明「Preview 正常运行态下，主动禁用/销毁可触发回调且记录链完整」；**不证明 Preview 停止时会调用这些回调**，不直接解释 M1–M4 缺失。
- 若正向对照通过而 M1–M4 仍无记录，剩余解释收窄为：停止路径未调用回调，或环境在回调执行/写入前已拆除——两者仍不可区分，须由审查方决定是否接受该边界或另行设计实验（如补链 E 时间关联）。
- 若正向对照不通过（如回调未触发或写入失败），则先修记录链/回调理解，再谈停止路径；M1–M4 结论须相应重估。
- 本实验不涉及 Probe05 链 E；链 E 在 M0–M4 期间缺失的问题不在本方案范围内，不冒充已补齐。
- RUN-END 继续 UNVERIFIED，本方案不改变其状态。

## 十一、风险分析

| 风险 | 影响 | 缓解 |
|---|---|---|
| 销毁帧末延迟，读回过早 | 误判 onDestroy 未触发 | 动作后等待约 0.5 秒再读回；判定要求 CONTROL_DESTROY_DONE 已确认 `nodeValidAfter=false` |
| 组件禁用与节点停用路径混淆 | A 测的不是目标路径 | 只设 `target.enabled=false`，不断言节点 active 变化，日志记录 enabled 前后值 |
| 键盘焦点不在游戏画面 | 按键无反应、误判未触发 | 指南要求先点画面；无 TEST_BEGIN 标记即判定动作未开始，不计入结果 |
| 新场景/脚本导入问题（UUID、meta） | 场景打不开或脚本未注册 | meta `imported:false`、UUID 一致性静态检查、实施后先静态审查再实测 |
| runId 冲突覆盖旧记录 | 证据污染 | 秒级时间戳+随机后缀，写前查 START 键存在性，冲突重生成 |
| 停止 Preview 时销毁写入本轮键 | 与实验窗口结果混淆 | TEST_COMPLETE 后解除武装再停止；判定快照以窗口内为准并明示 |
| 诊断异常影响被测生命周期 | 实验失真 | 每写入段独立 try/catch；入口标记在存储操作之前；异常原样记录 |
| 独立场景与灰盒环境差异被质疑 | 结论适用范围争议 | 方案明示取舍并给出同场景备选，由审查方裁决 |
| 存储配额/键数量增长 | 写入失败 | 每轮 ≤8 键、共 4 轮，量级可忽略；不清理旧键 |

## 十二、待审查裁决点

1. 独立场景 vs 同场景临时挂载（二选一，默认推荐独立场景）。
2. A、B 各 2 轮是否足够，或需增减。
3. B 使用 `node.destroy()`（销毁对象）是否符合预期，或需另测仅销毁组件（`target.destroy()`）作为 B2——本方案默认只做对象销毁，组件销毁可作后续可选轮次，不预先扩大。
4. 解除武装设计（TEST_COMPLETE 后不再记录停止阶段回调）是否接受。

方案到此暂停，等待 ChatGPT 独立审查。未经明确授权不实施、不改任何文件。
