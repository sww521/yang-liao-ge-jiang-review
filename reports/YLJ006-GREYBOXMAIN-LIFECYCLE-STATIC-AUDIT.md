# YLJ-006 GreyboxMain.ts 生命周期依赖静态审查

- 审查基线：Commit `efe2ef34`（仓库 `sww521/yang-liao-ge-jiang-review`）
- 审查文件：`reports/level1-greybox/assets/scripts/GreyboxMain.ts`（工程副本 `assets/scripts/GreyboxMain.ts`，两处逐字节一致）
- 文件 SHA256：`a8e245929d492b01a4a21b7615210962a496b6fb2f6352cfab582cde39361c6b`，574 行
- 关联场景：`assets/scenes/Level1RingIsland.scene` SHA256 `1ee4f331df6ed62a28ffb92c69272975692d0d8c5353e6004885a7727046a32d`（仅核对哈希，未修改）
- 性质：静态审查（E1）。未修改任何代码、场景、配置、资源与原始诊断数据；未启动 Creator；未清理 localStorage。
- 既有结论保留：LCPC 正向对照通过；DIAG07 S1、S2、R1 证据审查通过；Preview 正常停止时未观测到回调入口及存储尝试证据；不能据此断言回调必定未执行；RUN-END 仍为 UNVERIFIED。本报告不改判 RUN-END。

## 核心问题结论

**未发现游戏运行正确性、关键状态保存或资源清理必须依赖 onDisable、onDestroy 或 RUN-END 的情况。**

GreyboxMain 中 onDisable/onDestroy 承担的全部职责是 DIAG06 诊断记录（CALLBACK_ENTER 标记、DISABLE/DESTROY 存储段、RUN-END 日志行），外加 onDestroy 中解绑 6 个输入监听。没有任何玩法状态、关卡进度或机关状态在销毁时才保存；没有任何其他模块等待 RUN-END；下一轮初始化不依赖上一轮 RUN-END。唯一与清理相关的实际依赖是输入监听解绑只写在 onDestroy 中（见风险项 R-1，中低风险，属诊断期灰盒可接受范围，是否修复留审查裁决）。

## 一、生命周期方法职责表

| 方法 | 位置 | 实际职责 | 副作用 |
|---|---|---|---|
| onLoad | L56–70 | ① try 内执行 diagStart()（读回历轮、RUN-BEGIN、写 START、索引追加、写 READBACK），异常只打日志不阻断（L59–60）；② 设置 PhysicsSystem autoSimulation/fixedTimeStep/maxSubSteps（L61）；③ buildWorld() 构建世界（L62）；④ 注册 6 个输入监听 KEY_DOWN/KEY_UP/TOUCH_START/TOUCH_MOVE/TOUCH_END/TOUCH_CANCEL（L63–68） | 写 DIAG06 存储键；创建节点/组件/材质/网格；注册全局输入监听 |
| onEnable | — | **未实现**（全文无 onEnable） | 无 |
| start | — | **未实现** | 无 |
| update(dt) | L524–573 | 移动/跳跃速度写入、朝向、状态机（idle/move/jump-up/fall）、落地 squash、bob、相机跟随、状态标签刷新 | 写刚体线速度、visual 变换、相机变换、Label 文本；无存储写入 |
| lateUpdate | — | **未实现** | 无 |
| onDisable | L328–338 | 仅诊断：输出 CALLBACK_ENTER、diagSegment('DISABLE') 写 ATTEMPT/RESULT、输出 RUN-END 日志行；全部 try/catch 隔离 | 写 DIAG06 DISABLE_ATTEMPT/RESULT 键（若回调执行） |
| onDestroy | L339–359 | 诊断同上（DESTROY 段 + RUN-END）；finally 中解绑 6 个输入监听（L352–357），保证诊断抛错也解绑 | 写 DIAG06 DESTROY_ATTEMPT/RESULT 键；input.off ×6 |

调用关系：onLoad → diagStart（L295–327）→ diagReadIndex/diagReadback/diagWriteEvent；onDisable/onDestroy → diagSegment（L174–215）；onKeyDown 按 M → diagSegment('MANUAL')（L367）。玩法路径（buildWorld L427–472、update、输入处理 L360–392）与诊断路径无数据依赖：诊断只读 runId，玩法不读任何诊断结果。

## 二、状态保存与恢复

### 运行过程中已保存（仅诊断数据）
- onLoad 阶段 diagStart 写入：START 事件键（L308）、双槽索引追加（L318–325，仅 index state 为 ok/empty 时）、READBACK 事件键（L326–327）。写入失败只记录日志（diagWriteRaw 返回错误串，L154–157），不重试、不阻断初始化。
- 运行中按 M 写 MANUAL_ATTEMPT/RESULT（L367），属 M0 阳性对照，非玩法保存。

### 只有结束时才保存
- DISABLE_ATTEMPT/RESULT、DESTROY_ATTEMPT/RESULT（L331、L343 经 diagSegment）。内容仅为诊断段记录（runId、enteredAt、writeState），**不含任何玩法状态**。回调未观测到时缺失的只是诊断证据，不影响游戏数据完整性。

### 仅内存、结束即丢失（设计如此）
- 全部玩法状态为实例字段（L42–54）：keys、touchDir、jumpQueued、state/stateTime、landSquash、wasGrounded、facing、rayOk 等；羊位置/速度在刚体中。无任何关卡进度、玩家进度、机关状态的持久化设计——当前灰盒阶段不存在需要跨轮保存的玩法数据，丢失不构成错误。
- 恢复路径：每轮 onLoad 从场景文件重新 adopt 节点并 buildWorld（L427–472），初始状态由场景 spawn 决定，不读取上一轮任何玩法数据。diagReadback（L237–294）只读诊断键做判定输出，结果不回流玩法。

### 保存可靠性（诊断链自身）
- 写入时机：START 先于索引追加（孤儿记录可由操作者 runId 找回，L307–317 注释与实现一致）；索引 corrupt/conflict/read_error 时不追加、不覆盖（L309–317）。
- 错误处理：getItem 异常与键缺失严格区分（L100–105、L249–255），read_error 不判缺失；段写入含立即读回与五态判定（L174–215）。诊断存储链的可靠性已有 DIAG06 M0 与 LCPC/DIAG07 实测支撑，本报告不重复判定。

## 三、RUN-END 依赖排查

- 全工程 `assets/`、`settings/` 内搜索 `RUN-END`：除 GreyboxMain.ts L336、L348 两处日志输出外，**无任何其他引用**。RUN-BEGIN 仅 L306 一处日志。
- RUN-END 只是 `this.log()` 的 Console 文本（L52–54），不写存储、不发事件、不改状态；没有任何代码读取、等待或以其为前提。
- 下一轮初始化（onLoad）不检查上一轮是否有 RUN-END/DISABLE/DESTROY 记录：diagReadback 对缺失只输出 `no_attempt_evidence` 判定（L225–227），随后照常 buildWorld。等不到 RUN-END 不会卡住任何流程。
- 结论：**未发现 RUN-END 实际依赖。**

## 四、资源与事件清理

| 资源 | 创建位置 | 清理方式 | 回调未执行的影响 |
|---|---|---|---|
| 输入监听 ×6 | onLoad L63–68 `input.on` | 仅 onDestroy finally 中 `input.off`（L352–357）；onDisable 不解绑 | 见 R-1 |
| 定时器 | 无（全文无 schedule/setTimeout/setInterval） | 不需要 | 无 |
| 物理/碰撞事件监听 | 无（全文无 onCollision/onTrigger 注册；grounded 用 raycastClosest 轮询 L476–488） | 不需要 | 无 |
| 节点事件监听 | 无（无 node.on） | 不需要 | 无 |
| 运行时节点/组件（visual/body/head/ear/Canvas/Label、fallback 节点） | buildWorld L427–472 | 无手动 destroy；随场景/环境拆除由引擎回收 | 静态代码无法判定引擎回收细节，见「静态审查无法判定」 |
| 运行时 Material/Mesh（mat L394–397、boxMesh L398–414） | 每节点一份 | 无手动释放 | 同上；单轮灰盒规模小，无跨轮累积证据 |
| PhysicsSystem 参数 | onLoad L61 全局设置 | 不恢复 | 每轮 onLoad 重设为相同值（autoSimulation=true、1/60、maxSubSteps=4），无跨轮污染 |

## 五、风险分级

### 高（核心玩法/关键状态错误）
- **未发现。** 无玩法状态依赖生命周期回调保存，无模块等待 RUN-END，初始化不依赖上一轮结束记录。

### 中（资源/监听/运行状态问题）
- **R-1 输入监听仅在 onDestroy 解绑，onDisable 不解绑**（注册 L63–68，解绑 L352–357）。若组件被禁用但未销毁，onKeyDown/onTouch 仍会 mutating keys/jumpQueued/touchDir 并可触发 MANUAL 诊断段（L360–392），而 update 已停；重新启用后可能带入陈旧按键状态。当前灰盒无任何代码禁用 GreyboxMain（全工程无对该组件的 enabled 操作），Preview 停止场景下环境整体拆除、监听随环境消失（DIAG07 三轮后新会话输入行为正常为旁证）。实际触发条件在当前工程中不存在，定级中低；是否补 onDisable 解绑/onEnable 重绑，属修复方案范畴，留审查裁决，本报告不实施。

### 低（非关键维护问题）
- **R-2 诊断代码与玩法同文件**：DIAG06 段占 L71–359 约半文件，诊断期可接受；正式整合前应整体移除，避免诊断键继续写入玩家设备。仅记录，不在本任务处理。
- **R-3 索引截断**：diagStart 索引 `slice(-20)`（L319）会丢弃最旧 runId 登记（事件键本身不删）；DIAG06 索引已用 19/20，后续再跑 GreyboxMain 会开始截断。属已知诊断容量问题，已在 DIAG07 阶段 flag，不影响玩法。

### 未发现（有代码依据）
- 关键状态销毁时保存：未发现（第二节）。
- RUN-END 前提依赖：未发现（第三节）。
- 定时器/碰撞监听/节点监听泄漏：未发现（第四节，全文搜索无注册点）。
- 下一轮被上一轮污染：未发现。玩法状态全为实例字段随组件重建；PhysicsSystem 参数每轮重设同值；诊断键按 runId 隔离、索引只追加。

## 六、静态审查无法判定

1. Creator 3.8.6 Preview 停止时 onDisable/onDestroy 是否实际被引擎调用——DIAG06/DIAG07 已证明「未观测到入口及存储尝试证据」，静态代码不能进一步判定回调是否执行（A 类不可分性不变）。
2. 运行时创建的 Material/Mesh/节点在 Preview 停止后是否被引擎完整回收、是否存在跨 Preview 会话的资源累积——需引擎行为证据，静态代码无手动释放点可查。
3. input 全局监听在 Preview 环境拆除时是否由引擎统一清除——代码只保证 onDestroy 执行时解绑；环境拆除路径的清理语义静态不可判定（实测未见下一轮输入异常，但不构成证明）。
4. 微信小游戏真机环境（E4）的生命周期与存储行为——本工程未构建验证，与 Preview 结论不可互推。

## 七、最终结论

1. **未发现必须依赖 onDisable、onDestroy 或 RUN-END 的关键逻辑。** 两回调的全部职责是 DIAG06 诊断记录与输入解绑；RUN-END 只是日志文本，无任何消费者。
2. Preview 停止时回调未观测到，实际损失仅为 DIAG06 的 DISABLE/DESTROY 诊断证据本身，不影响游戏运行正确性、状态保存或下一轮初始化。
3. 唯一清理依赖是输入监听解绑位于 onDestroy（R-1），当前工程无禁用 GreyboxMain 的路径，实际风险低；是否修复（onDisable 解绑 + onEnable 重绑）请 ChatGPT 裁决，未经授权不实施。
4. RUN-END 继续 UNVERIFIED；本审查不改变 DIAG06/DIAG07 任何结论。

## 附：实际检查文件

| 文件 | SHA256 | 说明 |
|---|---|---|
| assets/scripts/GreyboxMain.ts | a8e245929d492b01a4a21b7615210962a496b6fb2f6352cfab582cde39361c6b | 全文逐行审查，574 行 |
| assets/scenes/Level1RingIsland.scene | 1ee4f331df6ed62a28ffb92c69272975692d0d8c5353e6004885a7727046a32d | 仅核对哈希 |
| assets/scripts/LifecycleProbe*.ts、StopPathProbe*.ts | — | 仅关键词搜索确认不引用 GreyboxMain/RUN-END，未逐行审查（独立诊断工具，非 GreyboxMain 依赖） |

未修改代码、场景、配置、资源和原始诊断数据；未执行 Creator 测试；未清理 localStorage。
