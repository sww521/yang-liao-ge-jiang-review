# YLJ006 生命周期正向对照实验方案（PLAN-03）

任务编号：YLJ006-LIFECYCLE-POSITIVE-CONTROL-PLAN-03
前版：PLAN-02（Commit `fcf9c121`），ChatGPT 复审主体方案通过；本版只补充两处细节（runId 严格 Key 存在性检查、B 测试共享上下文解除武装），其余方案不扩大范围。
状态：**仅方案文档修订，未实施，未写代码，未新增工程文件，未执行 Creator 实测**，等待 ChatGPT 最终批准实施。未经明确授权不得实施。

基线：DIAG06 代码 `b90847a`；M0 `5245504b`、M1 `8d757a42`、M2 `b3737c0a`、M3 `355d2807`、M4 及汇总 `951f6892`。

## 一、背景与目的（含 M0–M4 历史证据的准确表述）

已证实的事实，须按证据等级分别表述，不得混同：

- **M0（普通运行态手动记录，两轮）**：手动触发的记录链正常，两轮均为 `write_ok_readback_ok`，下一轮读回一致。只证明普通运行状态下记录函数与存储读写链路，不证明停止时生命周期回调可执行。
- **M1（正常停止，两轮）与 M2（暂停后停止，两轮）**：有**同会话 Console 证据**——停止与下一轮读回在同一 Creator 会话内完成，Console 日志完整保留。可以报告：该会话 Console 中**未观察到** `CALLBACK_ENTER`/`RUN-END`；下一轮读回 `DISABLE`/`DESTROY` 均为 `no_attempt_evidence`，START 与索引正常。
- **M3（预览中关闭 Creator，一轮）与 M4（停止后关闭工程重开，一轮）**：关闭 Creator 后才重新打开读回，**旧会话 Console 不完整、未保留**。只能确认：重开后读回的**生命周期持久化记录缺失**（`no_attempt_evidence`），且已写入的 START/索引记录跨重启完整保留（M4）。**不能**据此证明旧会话中没有出现过 `CALLBACK_ENTER`，M3/M4 的 Console 证据等级低于 M1/M2，不得与 M1/M2 写成同等级。
- 四种结束方式下持久化生命周期记录均缺失；A 类不可分性仍在：回调未执行、ATTEMPT 写入失败、环境先拆除，三者无法区分。

本方案设计两个**正向对照**实验，在 Preview 正常运行期间、与 Preview 停止完全无关的条件下，主动触发独立测试组件的 `onDisable` 与 `onDestroy`，验证：

- A：主动禁用组件时，`onDisable` 是否留下 Console 入口标记与存储记录；
- B：主动销毁独立测试对象时，`onDestroy` 是否留下入口标记与存储记录、是否伴随 `onDisable`，两者能否分别记录与区分。

若正向对照观测到入口标记与完整记录，则 M1–M4 的记录缺失可进一步收窄为「停止路径下回调未被调用，或环境在回调前已拆除」一类原因（仍不能在两者间定案，见第十节）；若正向对照也未观测到入口及存储尝试证据，则问题可能在回调触发/记录链本身，与停止路径无关，须先查清再谈停止路径。两种结果都有诊断价值。

## 二、总体设计

- **独立测试组件**：新增 `LifecycleProbeTarget`（被测组件）与 `LifecycleProbeController`（独立控制器）两个脚本，**不修改 `GreyboxMain.ts`**，不复用其私有诊断函数；记录逻辑按 DIAG06 已审查的语义（ATTEMPT 先行、立即读回、RESULT、五态 + `write_ok_readback_unavailable`）在探针脚本内独立实现。
- **独立测试场景**：新增一个最小场景文件（仅 Main Camera + 挂控制器的空节点），**不修改现有 `Level1RingIsland.scene`**，不触碰灰盒场景、Prefab、模型、物理参数与玩法。控制器在运行时按第三节时序动态创建被测对象，场景内不预置被测对象。
  - 取舍说明：独立场景与灰盒场景环境不完全相同（无物理世界、无 GreyboxMain）。正向对照要验证的是「PreviewInEditor 正常运行态下生命周期回调与记录链」，与灰盒内容无关，独立场景隔离性更好、无误改现有场景风险。若审查方要求同场景环境，备选为在灰盒场景编辑器中临时添加控制器节点、测试后不保存场景，并以场景文件哈希前后一致为验收条件；本方案默认推荐独立场景。
- **两测试相互隔离**：A、B 分别在两次独立的 Preview 启动中执行。控制器启动后等待按键选择（按 `1` 跑 A、按 `2` 跑 B），选定后才创建被测对象；每次启动只跑一个测试，生成唯一 runId，互不干扰。状态机只在 `IDLE_WAIT_KEY` 状态接受按键，重复按键忽略并输出 `[LCPC] KEY_IGNORED`，防止一轮内重复触发。
- **Console 入口标记先行**：被测组件每个回调（`onLoad`/`onEnable`/`onDisable`/`onDestroy`）的第一行无条件输出 Console 入口标记，再做任何存储操作。入口标记不受武装状态门控（标记中带 `armed=true/false` 字段，取共享上下文 `ctx.probeArmed` 的当前值）；存储写入仅在 `ctx.probeArmed=true` 时执行。`probeArmed` 属于控制器与被测组件**共享的上下文对象 `ctx`**，不属于被测组件实例的私有状态。Console 标记与存储记录构成两条独立证据。
- **独立诊断 Key 与唯一 runId**：使用 `YLJ006_LCPC_` 前缀，与 DIAG06 的 `YLJ006_DIAG06_` 完全分离，不覆盖、不清理 DIAG06 已有数据。runId 格式 `YLJ006-LCPC-<yyyyMMddHHmmss>-<4位十六进制随机>`，ASCII。冲突检查见第四节（检查本轮全部事件 Key，不只 START）。
- **Preview 运行中完成读回**：触发动作后控制器等待固定时长，在 Preview 仍运行时读回全部事件键并输出判定，**不依赖 Preview 停止、不依赖下一轮启动**，避免把回调执行与 Preview 停止混为一谈。
- **实验窗口与解除武装**：读回判定完成后，控制器依次：写 `READBACK` 键 → 输出 `TEST_COMPLETE` 标记 → 由**控制器**将共享上下文 `ctx.probeArmed` 置 false（A、B 统一采用此机制）。B 中被测对象已被 `node.destroy()` 销毁，解除武装不依赖已销毁的组件实例修改任何状态，只修改控制器仍持有的共享上下文对象。判定快照以读回时刻为准。此后用户停止 Preview 时，被测对象（A 中仍存在的已禁用组件）可能被销毁，其回调入口标记仍会无条件输出并带 `armed=false`，但不写存储；该标记出现在 `TEST_COMPLETE` 之后，明确不属于实验窗口、不计入判定、也不算实验污染。此设计明示不隐藏停止阶段行为——停止阶段行为已由 M1–M4 覆盖，本实验只测运行态主动触发。
- 不使用 Probe05 向游戏发送消息，不调用任何 Creator 编辑器停止接口，不改正式工程与冻结工程（YLJ-001/002/003、C11、C12、D1）。

## 三、生命周期初始化时序（修订项 1）

PLAN-01 的「先 addComponent、再注入」存在 `onEnable` 在注入完成前执行的风险。本版改为**先建未激活节点、加组件、完成全部注入与武装、最后激活**，双重隔离（未激活 + 未入层级）：

1. 控制器创建测试节点，立即置 `node.active = false`，此时节点**不挂入场景层级**（无父节点）。未激活且不在层级中，组件生命周期回调不应被触发。
2. `addComponent(LifecycleProbeTarget)`。因节点未激活、未入层级，预期此时 `onLoad`/`onEnable` 均不执行；若 Console 出现入口标记，判定为初始化时序异常、本轮作废并记录（这本身是需要报告的引擎行为观测，不掩盖）。
3. 控制器调用被测组件的单一注入入口 `initContext(ctx)`，一次性注入全部实验上下文对象 `ctx`：`runId`、`testId`、共享 `seq` 计数对象、本轮启动时刻（供 `tMs` 计算）；`ctx.probeArmed` 在注入的最后一步置 true。控制器与被测组件持有**同一个 `ctx` 对象引用**，被测组件回调只读 `ctx.probeArmed` 判断是否写存储，武装状态的修改（置 true 与解除时的置 false）均由控制器对 `ctx` 执行。`initContext` 内部逐字段回读校验，全部一致才返回成功；控制器输出 `[LCPC] INJECT_OK runId=... armed=true`。注入失败则中止本轮（不激活节点、不执行动作），输出 `TEST_ABORT reason=inject_failed`。
4. 注入成功后，控制器将节点挂到场景根下（仍保持 `active=false`），再最后置 `node.active = true` 激活。
5. **预期回调顺序**：激活后先 `onLoad`、后 `onEnable`。两者入口标记均带 `contextReady` 自检字段（注入字段齐全为 true）；`onEnable` 随后写 `TARGET_ENABLE` 事件键。若实际顺序与预期不同、或任一标记 `contextReady=false`，原样记录并在判定中单列，不预设引擎行为为事实。
6. 激活后等待约 0.5 秒做基线确认：控制器检查内存标志（被测组件回调时置位）与 `TARGET_ENABLE` 键，确认 `onEnable` 入口标记已观测、`node.isValid=true`、组件 `isValid=true`、`target.enabled=true`、`node.active=true`。基线不成立（例如未观测到 onEnable 入口证据）则中止本轮、不执行禁用/销毁动作，输出 `TEST_ABORT reason=baseline_not_observed` 并按第六节阴性证据口径记录——不对一个未确认启用过的组件做禁用判定，避免状态机自相矛盾。

由此保证：首次回调（无论 onLoad 还是 onEnable 先到）执行时，runId、计数器、武装状态均已完整注入，实验上下文齐备。

## 四、存储结构与 runId 冲突检查（修订项 4）

每轮事件键（每键只写一次、互不覆盖，诊断期间不清理）：

| 事件键后缀 | 写入者 | 内容要点 |
|---|---|---|
| `START` | 控制器 | runId、testId（A/B）、startedAt、seq |
| `TARGET_ENABLE` | 被测组件 onEnable | enteredAt、seq |
| `DISABLE_ATTEMPT` / `DISABLE_RESULT` | 被测组件 onDisable | enteredAt、seq；RESULT 含 writeState、error |
| `DESTROY_ATTEMPT` / `DESTROY_RESULT` | 被测组件 onDestroy | enteredAt、seq；RESULT 含 writeState、error |
| `READBACK` | 控制器 | 读回判定 JSON 原样保存 |

键名全形：`YLJ006_LCPC_RUN_<runId>_<EVENT>`。另设指针键 `YLJ006_LCPC_LAST_A`、`YLJ006_LCPC_LAST_B` 保存最近一轮 runId，仅供事后人工核对，不作判定依据、不覆盖 DIAG06 数据。

**runId 冲突检查**：生成 runId 后、写 `START` 之前，逐一检查本轮**全部 7 个事件 Key**（`START`、`TARGET_ENABLE`、`DISABLE_ATTEMPT`、`DISABLE_RESULT`、`DESTROY_ATTEMPT`、`DESTROY_RESULT`、`READBACK`）是否存在：

- 存在性采用**严格检查**：`sys.localStorage.getItem(key) !== null` 即判定该 Key 已存在。**即使 Key 存在但内容为空字符串，也必须判定为冲突**，不得以「读回非空」作为冲突条件；
- 任一 Key 严格存在性检查为已存在 → 判定冲突，重新生成 runId 并重新全量检查；
- 任一 Key 读取抛异常 → 无法确认唯一性，同样重新生成（不假设不存在）；
- 最多尝试 10 次，仍冲突则中止本轮、输出 `TEST_ABORT reason=runid_conflict`，不写任何键；
- 检查通过后输出 `[LCPC] RUNID_CHECK runId=... checkedKeys=7 conflict=false`，再写 `START`。单线程同步执行下检查与写入之间无并发窗口；此残余假设明示。

每条记录为 JSON，至少含：`runId`、`testId`、`event`、`callback`（如适用）、`seq`（全轮共享递增序号，由控制器持有、被测组件引用同一计数对象）、`enteredAt`（ISO 时间）与 `tMs`（相对本轮启动的毫秒数，便于看先后间隔）。RESULT 记录另含 `writeState` 与 `error`（原始异常信息）。

写入段语义与 DIAG06 一致：先写 ATTEMPT 并立即读回校验，再写 RESULT；状态区分 `write_ok_readback_ok` / `write_ok_readback_mismatch` / `write_ok_readback_unavailable`（读回抛异常，保留原始异常）/ `write_error_persisted` / `attempted_unknown`（ATTEMPT 在、RESULT 缺失时的观测态）/ `no_attempt_evidence`（ATTEMPT 与 RESULT 均无）。每个写入段独立 try/catch，诊断异常不得影响控制器流程与被测对象生命周期本身。

## 五、状态机与两实验执行顺序（修订项 5）

统一状态机（A、B 共用，仅动作段不同）：

```
IDLE_WAIT_KEY → RUNID_CHECK → START_WRITTEN → TARGET_CREATED_INACTIVE
→ INJECTED_ARMED → ACTIVATED → BASELINE_CONFIRMED
→ ACTION_BEGIN → ACTION_EXECUTED → SETTLE_WAIT → VALIDITY_CHECK
→ READBACK → JUDGE → READBACK_WRITTEN → TEST_COMPLETE → DISARMED
```

任一步前置条件不成立 → `TEST_ABORT`（带 reason），不进入后续状态；中止轮次同样归档记录，不计入成功/阴性结论。

**读回顺序固定**：按 `START → TARGET_ENABLE → DISABLE_ATTEMPT → DISABLE_RESULT → DESTROY_ATTEMPT → DESTROY_RESULT` 逐键输出 RAW（缺失/读取异常/损坏分别标注），然后输出 `READBACK-JUDGE`，再写 `READBACK` 键（判定不包含自身），最后 `TEST_COMPLETE` 并解除武装。顺序与第二节解除武装时序一致，无互相矛盾步骤。

### 实验 A：主动禁用组件

1. 用户打开独立测试场景，点 ▶ 启动 Preview，先点一下游戏画面确保键盘焦点。
2. 按 `1`：控制器生成 runId 并做全量冲突检查，写 `START`，输出 `[LCPC] TEST_BEGIN test=A runId=...`。
3. 按第三节时序创建未激活节点、加组件、注入武装、挂入层级、最后激活；预期 `onLoad` 后 `onEnable`，入口标记带 `contextReady=true`，`onEnable` 写 `TARGET_ENABLE`。
4. 基线确认（约 0.5 秒后）：`enabled=true`、`nodeValid=true`、组件有效、`active=true`、onEnable 入口已观测。不成立则中止（见第三节第 6 步）。
5. 控制器输出 `[LCPC] CONTROL_DISABLE_BEGIN enabledBefore=true`，执行 `target.enabled = false`（**只禁用组件，不销毁节点、不移除组件、不停用节点**）。
6. 等待约 0.5 秒（覆盖回调可能的延迟），有效性检查：`enabledAfter`、`node.isValid`、组件 `isValid`、`node.active`（预期仍 true），输出 `[LCPC] CONTROL_DISABLE_DONE`。若 `enabledAfter` 仍为 true，动作未确认生效，判定为动作未确认、本轮不作阴性结论。
7. 按固定顺序读回、判定、写 `READBACK`、输出 `TEST_COMPLETE test=A`、控制器将共享上下文 `ctx.probeArmed=false` 解除武装；用户此时才点 ■ 停止 Preview，复制完整 Console 日志。停止后若出现 `armed=false` 的入口标记，属窗口外记录，不计入判定。

**如何保证 A 不意外触发 onDestroy**：全程不调用 `destroy()`、不 `removeComponent`、不将节点 `active` 置 false（节点停用会触发 onDisable 且路径不同，本实验只测组件禁用）、测试节点父级为场景根且不被任何逻辑移除；读回时断言 `node.isValid === true`、组件 `isValid === true` 且实例仍可引用；判定要求实验窗口内（`TEST_COMPLETE` 之前）无 `DESTROY_ATTEMPT/RESULT`、Console 无 onDestroy 入口标记。若窗口内出现 DESTROY 证据，判定为实验污染、结果作废并查明原因，不计入结论。

预期 Console 顺序（A 观测到完整记录时）：

```
[LCPC] TEST_BEGIN test=A runId=YLJ006-LCPC-...
[LCPC] RUNID_CHECK checkedKeys=7 conflict=false
[LCPC] INJECT_OK armed=true
[LCPC] CALLBACK_ENTER test=A callback=onLoad contextReady=true armed=true seq=..
[LCPC] CALLBACK_ENTER test=A callback=onEnable contextReady=true armed=true seq=..
[LCPC] CONTROL_DISABLE_BEGIN enabledBefore=true
[LCPC] CALLBACK_ENTER test=A callback=onDisable armed=true seq=..
[LCPC] SEGMENT name=DISABLE writeState=write_ok_readback_ok
[LCPC] CONTROL_DISABLE_DONE enabledAfter=false nodeValid=true compValid=true active=true
[LCPC] READBACK-RAW ...（逐键，固定顺序）
[LCPC] READBACK-JUDGE {"test":"A","disable":"write_ok_readback_ok","destroy":"no_attempt_evidence",...}
[LCPC] TEST_COMPLETE test=A
```

### 实验 B：主动销毁独立测试对象

1. 打开同一独立测试场景，点 ▶，点游戏画面，按 `2`（另一次独立 Preview 启动）。
2. 控制器生成新 runId、全量冲突检查、写 `START`、输出 `TEST_BEGIN test=B`；按第三节时序创建、注入、激活被测对象，基线确认同 A。
3. 控制器输出 `[LCPC] CONTROL_DESTROY_BEGIN nodeValidBefore=true enabledBefore=true`，执行 `testNode.destroy()`（销毁独立测试对象本身，不触碰其他节点）。
4. **销毁延迟处理**：Cocos 销毁为帧末延迟执行。等待至少 2 帧且约 0.5 秒后做有效性检查：`node.isValid` 预期 false；组件有效性以 `comp.isValid` 记录，**销毁后不读取 `target.enabled` 作为事实**（记录为 `enabledAfter=unavailable_destroyed`，避免对已销毁对象取值的不可靠读数）。输出 `[LCPC] CONTROL_DESTROY_DONE nodeValidAfter=false`。
5. 若等待后 `node.isValid` 仍为 true，再延长等待 1 秒复查；仍有效则判定「销毁未完成/未观测到销毁完成」，本轮不作回调阴性结论，记录后中止判定流程（仍输出 TEST_COMPLETE 并由控制器将 `ctx.probeArmed=false` 解除武装，避免悬挂状态）。
6. 按固定顺序读回、判定、写 `READBACK`、输出 `TEST_COMPLETE test=B`、控制器将共享上下文 `ctx.probeArmed=false` 解除武装（对象已销毁，**不依赖已销毁的组件实例修改武装状态**，只修改控制器持有的共享上下文；与 A 统一机制）；用户停止 Preview 并复制日志。

**B 中 onDisable 与 onDestroy 如何区分**：两者各有独立事件键（`DISABLE_*` 与 `DESTROY_*`）、独立 Console 入口标记（`callback=onDisable` / `callback=onDestroy`）、共享递增 `seq` 与各自 `enteredAt/tMs`。判定按 seq 排序核对先后：引擎预期销毁时先 onDisable 后 onDestroy，但本实验不预设结论——只记录实际观测：两者都有、只有 onDestroy、只有 onDisable、两者都未观测到入口及存储尝试证据，四种结果分别判定（见第六节）。记录中 `callback` 字段与键名双重标识，不合并、不判重、不覆盖。

预期 Console 顺序（B 两者都观测到时）：

```
[LCPC] TEST_BEGIN test=B runId=YLJ006-LCPC-...
[LCPC] RUNID_CHECK checkedKeys=7 conflict=false
[LCPC] INJECT_OK armed=true
[LCPC] CALLBACK_ENTER test=B callback=onLoad contextReady=true armed=true seq=..
[LCPC] CALLBACK_ENTER test=B callback=onEnable contextReady=true armed=true seq=..
[LCPC] CONTROL_DESTROY_BEGIN nodeValidBefore=true enabledBefore=true
[LCPC] CALLBACK_ENTER test=B callback=onDisable armed=true seq=..
[LCPC] SEGMENT name=DISABLE writeState=write_ok_readback_ok
[LCPC] CALLBACK_ENTER test=B callback=onDestroy armed=true seq=..
[LCPC] SEGMENT name=DESTROY writeState=write_ok_readback_ok
[LCPC] CONTROL_DESTROY_DONE nodeValidAfter=false enabledAfter=unavailable_destroyed
[LCPC] READBACK-RAW ...（逐键，固定顺序）
[LCPC] READBACK-JUDGE {"test":"B","disable":"write_ok_readback_ok","destroy":"write_ok_readback_ok","order":"disable<destroy",...}
[LCPC] TEST_COMPLETE test=B
```

## 六、判定标准（修订项 2：阴性证据口径）

每轮逐项判定，不合并、不平均。A、B 各建议执行 2 轮。

**阴性证据统一口径**：没有入口标记、也没有 ATTEMPT，只能表述为「**未观测到回调入口及存储尝试证据**」，**不得**直接判定为「回调未触发」。仍不能排除的解释包括但不限于：回调确实未被调用；回调已进入但 Console 入口标记丢失（IPC/日志通道问题）；入口标记输出本身或其紧随代码抛异常；存储 ATTEMPT 与 RESULT 两次写入均失败且失败证据未能持久化；回调延迟超出等待窗口。只有实际出现入口标记，才能确认回调至少进入到入口标记位置；ATTEMPT 存在则可确认回调至少执行到存储段（即使入口标记丢失）。

| 情形 | 观测组合 | 判定 |
|---|---|---|
| 成功（A） | CONTROL 标记齐全；onDisable 入口标记出现；`DISABLE_RESULT.writeState=write_ok_readback_ok`；窗口内无 DESTROY 证据；`nodeValid=true`、`compValid=true` | 主动禁用下 onDisable 入口与记录链完整观测成立 |
| 成功（B） | CONTROL 标记齐全；onDestroy 入口标记出现且 `DESTROY_RESULT=write_ok_readback_ok`；onDisable 有无与 seq 顺序如实记录 | 主动销毁下 onDestroy 入口与记录链完整观测成立；onDisable 伴随情况以实测为准 |
| 写入失败 | 入口标记出现，但 RESULT 为 `write_error_persisted`，或 ATTEMPT 在而 RESULT 缺失（`attempted_unknown`） | 回调至少进入入口位置，存储写入环节失败；与未观测到入口证据严格区分 |
| 读回不一致 | RESULT 为 `write_ok_readback_mismatch`（内容真不一致）或 `write_ok_readback_unavailable`（读回抛异常，保留原始异常） | 写入已尝试，读回校验异常；不伪装成成功或失败 |
| 未观测到回调入口及存储尝试证据 | CONTROL_BEGIN/DONE 标记齐全且状态变化已确认（A：`enabledAfter=false`；B：`nodeValidAfter=false`），但无对应入口标记、无 ATTEMPT | 动作已确认执行，但未观测到回调入口及存储尝试证据；可能解释见上文阴性口径，须原样报告、不得写成回调未触发。这是正向对照的关键阴性结果 |
| Console 缺失、存储在 | 无入口标记但 ATTEMPT/RESULT 存在且一致 | 回调至少执行到存储段且存储成功，入口标记未观测到（可能丢失）；不判回调失败 |
| 动作未确认 | A：`enabledAfter` 仍 true；B：延长等待后 `nodeValid` 仍 true；或 CONTROL 标记缺失 | 动作效果未确认，本轮不作阴性结论，查明后重跑 |
| 初始化/基线中止 | 注入失败、激活前出现入口标记、基线未观测到 onEnable、runId 冲突超限 | 本轮中止并记录原因，不计入成功/阴性结论 |
| 实验污染 | A 窗口内出现 DESTROY 证据；或 `contextReady=false` | 本轮作废，查明后重跑，不计入结论 |

注意：`no_attempt_evidence` 在本实验中的含义与 DIAG06 相同——只说明无尝试证据；但因本实验有 CONTROL 标记证明动作确实执行、基线证明组件曾正常启用、且 Preview 全程运行、环境未拆除，阴性结果的解释空间比 M1–M4 窄得多，这正是正向对照的价值。即便如此，阴性表述仍严格使用「未观测到回调入口及存储尝试证据」。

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

1. 实施新增文件，本地静态断言（语法转译、键名/状态字符串、隔离前缀、无 DIAG06 键写入、初始化时序静态检查：`active=false` 与注入在激活之前）后打包，先经 ChatGPT 静态审查，再由用户实测（沿用既有流程）。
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

- A、B 各 2 轮日志完整，TEST_BEGIN/RUNID_CHECK/INJECT_OK/CALLBACK_ENTER/CONTROL/SEGMENT/READBACK-JUDGE/TEST_COMPLETE 标记齐全或缺失情况如实记录；
- 每轮判定落入第六节表格的明确一行，不跨级、不合并；阴性结果一律使用「未观测到回调入口及存储尝试证据」表述；
- DIAG06 已有数据未被覆盖（抽查既有 runId 记录仍可读回）；
- 现有文件哈希不变，新增文件清单与第七节一致。

证据边界（不夸大）：

- 正向对照成功，只证明「Preview 正常运行态下，主动禁用/销毁可观测到回调入口且记录链完整」；**不证明 Preview 停止时会调用这些回调**，不直接解释 M1–M4 缺失。
- 若正向对照成功而 M1–M4 仍无记录，剩余解释收窄为：停止路径未调用回调，或环境在回调执行/写入前已拆除——两者仍不可区分，须由审查方决定是否接受该边界或另行设计实验（如补链 E 时间关联）。
- 若正向对照未观测到入口及存储尝试证据，则先查回调触发/记录链本身，再谈停止路径；M1–M4 结论须相应重估。
- M3/M4 的历史表述以第一节为准：只确认持久化记录缺失，不声称旧会话 Console 无入口标记。
- 本实验不涉及 Probe05 链 E；链 E 在 M0–M4 期间缺失的问题不在本方案范围内，不冒充已补齐。
- RUN-END 继续 UNVERIFIED，本方案不改变其状态。

## 十一、风险分析

| 风险 | 影响 | 缓解 |
|---|---|---|
| addComponent 后注入，onEnable 抢先执行 | 首次回调上下文不全、记录丢失或误判 | 第三节时序：未激活+未入层级加组件、注入武装完成、最后激活；激活前出现标记即中止记录 |
| 销毁帧末延迟，读回过早 | 误判未观测到入口证据 | 动作后等待至少 2 帧且约 0.5 秒；`nodeValid` 仍 true 时延长 1 秒复查，仍有效判动作未确认 |
| 对已销毁对象读取 enabled | 不可靠读数污染判定 | 销毁后 enabled 记录为 `unavailable_destroyed`，只以 isValid 为准 |
| 组件禁用与节点停用路径混淆 | A 测的不是目标路径 | 只设 `target.enabled=false`，记录 active 前后值（预期不变） |
| 键盘焦点不在游戏画面/重复按键 | 误判或重复触发 | 指南要求先点画面；状态机只在 IDLE 接受按键，重复按键忽略并记录；无 TEST_BEGIN 即动作未开始 |
| 新场景/脚本导入问题（UUID、meta） | 场景打不开或脚本未注册 | meta `imported:false`、UUID 一致性静态检查、实施后先静态审查再实测 |
| runId 冲突覆盖旧记录 | 证据污染 | 全量 7 键严格存在性检查（第四节，`getItem(key) !== null`，空字符串内容亦为冲突），任一存在或读取异常即重生成，超限中止 |
| 停止 Preview 时销毁写入本轮键 | 与实验窗口结果混淆 | TEST_COMPLETE 后控制器将共享 `ctx.probeArmed=false` 再停止（A、B 统一，B 不依赖已销毁组件）；入口标记带 armed 字段，窗口外标记明确排除 |
| 诊断异常影响被测生命周期 | 实验失真 | 每写入段独立 try/catch；入口标记在存储操作之前；异常原样记录 |
| 阴性结果被过度解读 | 误判回调未触发 | 第六节统一阴性口径，列明不可排除解释 |
| 独立场景与灰盒环境差异被质疑 | 结论适用范围争议 | 方案明示取舍并给出同场景备选，由审查方裁决 |
| 存储配额/键数量增长 | 写入失败 | 每轮 ≤7 键+指针键、共 4 轮，量级可忽略；不清理旧键 |

## 十二、相对 PLAN-02 的修改清单

本版只做以下两项修订，其余方案（独立测试场景、A/B 各两轮、不修改 GreyboxMain.ts、不修改现有灰盒场景/Prefab/模型/物理和玩法、不修改正式及冻结工程、不连接 Probe05、不执行 Creator 实测）保持不变：

1. **runId 冲突检查改为严格 Key 存在性检查**（第四节）：由「读取非空即冲突」改为 `sys.localStorage.getItem(key) !== null` 即判定 Key 已存在；即使 Key 存在但内容为空字符串，也必须判定为冲突并重新生成 runId。读取异常仍按无法确认唯一性处理（重新生成，10 次超限中止）。风险表同步更新。
2. **B 测试解除武装改为共享上下文机制，A、B 统一**（第二、三、五节）：明确 `probeArmed` 属于控制器与被测组件共享的上下文对象 `ctx`（同一对象引用），被测组件只读 `ctx.probeArmed`；注入时由控制器在最后一步置 `ctx.probeArmed=true`；READBACK 完成、输出 TEST_COMPLETE 后，由控制器将 `ctx.probeArmed=false`。B 执行 `node.destroy()` 后不再依赖已销毁的组件实例修改武装状态。入口标记的 `armed` 字段取 `ctx.probeArmed` 当前值。

## 十三、自检结果

- 两项复审意见逐项落实位置：严格存在性检查→第四节（及风险表）；共享上下文解除武装→第二节（总体设计与实验窗口）、第三节（注入）、第五节（A 第 7 步、B 第 5/6 步）。
- 全文检索无「读回非空」作为冲突条件的表述；空字符串内容明确判定冲突。
- 全文 `probeArmed` 均归属共享上下文 `ctx`，无依赖被测组件实例（尤其 B 已销毁实例）修改武装状态的步骤；A、B 解除武装机制一致，均为控制器在 READBACK 后修改 `ctx.probeArmed=false`。
- 状态机、读回顺序、解除武装时序三处互相一致：判定快照在读回时刻，READBACK 在判定后写入，TEST_COMPLETE 在 READBACK 后输出，控制器解除武装最后执行。
- 阴性证据口径、M1/M2 与 M3/M4 证据分级等 PLAN-02 已通过内容未改动。
- 未写代码、未新增工程文件、未执行 Creator 实测；游戏 ZIP 哈希未变（`636d86f9…`）。

## 十四、待审查裁决点

1. 独立场景 vs 同场景临时挂载（二选一，默认推荐独立场景）。
2. A、B 各 2 轮是否足够，或需增减。
3. B 使用 `node.destroy()`（销毁对象）是否符合预期，或需另测仅销毁组件（`target.destroy()`）作为 B2——本方案默认只做对象销毁，组件销毁可作后续可选轮次，不预先扩大。
4. 解除武装设计（TEST_COMPLETE 后不再记录停止阶段回调存储、入口标记仍输出带 armed=false）是否接受。

方案到此暂停，等待 ChatGPT 最终批准实施。未经明确授权不实施、不改任何工程文件。
