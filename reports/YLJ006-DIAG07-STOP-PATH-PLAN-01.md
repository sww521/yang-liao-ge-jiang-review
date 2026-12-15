# YLJ006-DIAG07-STOP-PATH-PLAN-01 Preview 停止路径专项调查方案

状态：阶段二修订版（任务 YLJ006-DIAG07-STOP-PATH-PLAN-REVISION-03），
待 ChatGPT 独立审查。仅修订方案文档，未实施、未修改任何
TS/JS/场景/Prefab/模型/材质/物理/玩法文件，未执行 Creator 实测，
未清理 localStorage。推送 Commit 以仓库 HEAD 为准，本文不自记，
避免状态行随提交过期。RUN-END 继续 UNVERIFIED。

基线：Commit `0ef0bee8`（REVISION-02 方案）；阶段一结果
Commit `a0022d7e`。
工程：YLJ-006 独立灰盒（ZIP 50697 字节，
SHA256 `7a7d639af0e67cb4e5e10fc4ee3b06f8ceb53ecff7922a23ab891d04c1440f4d`）。
环境：用户 Windows + Cocos Creator 3.8.6 PreviewInEditor。

## 一、问题与已知事实

问题：Preview 停止时，游戏侧 `onDisable`/`onDestroy` 是否进入；
若进入，记录链在哪个环节中断；编辑器侧停止事件与游戏侧生命周期
证据之间是什么时间关系。

已知（不重复无价值测试）：

- DIAG06 M0：普通运行手动记录 2/2 `write_ok_readback_ok`，
  记录函数与存储读写链在运行态正常。
- DIAG06 M1/M2：正常停止、暂停后停止各 2 轮，DISABLE/DESTROY
  均为 `no_attempt_evidence`；同会话 Console 未观察到
  CALLBACK_ENTER / RUN-END。M3/M4 只能确认持久化生命周期记录
  缺失，旧会话 Console 不完整，不与 M1/M2 同等级表述。
- LCPC A/B 各两轮通过：运行态主动禁用时 onDisable 入口可观测、
  记录链完整；主动销毁时 onDisable、onDestroy 入口均可观测
  （顺序 disable<destroy）、记录链完整。回调本身与
  ATTEMPT→立即读回→RESULT 存储链在运行态均可工作。
- 探针05 T1–T7：本机 Creator 3.8.6 中 `scene:preview-stop`
  可被独立扩展监听（正常停止、暂停后停止、预览中关 Creator
  均有记录；事件序 preview-stop→close→ready 约 15–25ms）。
  它是可观测内部信号，非官方稳定 API，不证明回调执行。
- DIAG07 阶段一已完成（Commit `a0022d7e`）：P1/P2 两轮正式
  正常停止，探针05链 E 与 DIAG06 链 G/C 同轮关联成立；
  两轮 START 均 present 并在下一会话读回，DISABLE/DESTROY
  均为 `no_attempt_evidence`，Console 无 CALLBACK_ENTER/RUN-END；
  每轮 preview-stop→close→ready 约 10–15ms，停止同秒各有一条
  IPC lost warning（只记录现象）。R1 为 READBACK-ONLY，
  其 cleanup 停止事件未纳入判定。统一口径仍为
  「未观测到回调入口及存储尝试证据」，A 类不可分性不变。
- DIAG06 双槽索引已累积 19 条、接近 20 轮上限；后续不得再用
  DIAG06 索引追加，不得擅自清理 localStorage。阶段二使用
  独立前缀与独立索引（见第五节）。

判定口径（全程不变）：

- 缺少 RUN-END 不得认定回调未执行。
- 缺少 ATTEMPT 不得认定回调未进入；统一表述为
  「未观测到回调入口及存储尝试证据」。
- 只有实际出现入口标记，才能确认回调至少进入入口位置；
  ATTEMPT 存在可确认执行到存储段。
- Console 丢失、入口标记后异常、ATTEMPT/RESULT 写入失败、
  读回失败、环境已拆除等解释，在证据不足时必须并列保留。
- IPC lost warning 只作时间关联现象，不得直接归因。

## 二、阶段划分与当前状态

- 阶段一（无代码，探针05 + DIAG06 同轮关联）：已完成，
  结果见第一节。结论上限：编辑器停止事件发生时，GreyboxMain
  所在场景游戏侧无可观测回调证据；回调未进入、进入后双通道
  失败、环境先拆除仍不可区分。
- 阶段二（独立见证场景）：本修订版设计对象。须经 ChatGPT
  审查通过并另行明确授权后才可实施；代码审查通过前不实测。
- 编辑器内部机制深挖不作主线：助理无用户 Windows Creator
  源码访问；调查 03/04 已确认无官方公开停止广播。仅在
  阶段二证据指向具体机制问题时再议。

## 三、证据链与独立采集原则

三条链独立采集、事后按时间与轮次关联，互不通信：

- 链 E（编辑器侧）：探针05扩展主进程同步写
  `logs/probe-log.jsonl`（seq、session、time ISO、epochMs、
  event、args）。只监听 `scene:preview-stop`/`scene:ready`/
  `scene:close`，不向游戏发送任何消息，不调用编辑器停止
  接口，不伪造 RUN-END。
- 链 G（游戏侧存储）：阶段二独立前缀 `YLJ006_DIAG07_` 的
  事件键、心跳键与独立双槽索引（第五节）。不使用、不覆盖
  DIAG06、LCPC 的任何存储键；不清理 localStorage。
- 链 C（Console）：Creator Console 累积导出（不清除），
  行首为本地时间（CST，秒级）；游戏入口标记为回调第一行、
  先于存储操作。

关联方式（每轮必填操作记录表）：

| 字段 | 来源 |
|---|---|
| 轮次编号（S1/S2 正式轮、R1 READBACK-ONLY）与停止方式 | 操作者记录 |
| 会话类型（正式测试 / READBACK-ONLY / cleanup） | 操作者记录，R1 与清理事件不计入正式轮次 |
| 游戏 runId | 武装后从 Console ARM 行抄录/截图 |
| Preview 启动、武装、停止点击的墙钟时间（CST，秒级） | 操作者记录 |
| 探针 session、轮前 seq、轮后 seq | probe-log.jsonl |
| `scene:preview-stop` 的 time/epochMs | probe-log.jsonl |
| 游戏事件 enteredAt / 心跳 epochMs（ISO UTC） | 链 G 记录内容 |
| READBACK 所在会话（S2 会话内读 S1、R1 会话内读 S2）及其判定 | 链 C/链 G |

时间基准：三链均在同一台 Windows 机器产生。链 E 与链 G 用
ISO UTC / epochMs 直接比较；链 C 行首 CST 秒级时间换算为
UTC 后只作秒级辅助，不做毫秒级结论。操作者墙钟只用于圈定
轮次窗口，不作精确时序证据。

## 四、阶段一记录（已完成，仅留档）

阶段一流程为 P1（正式）、P2（正式，会话内先读回 P1）、
R1（READBACK-ONLY）三会话，探针05全局安装启用后在
`Level1RingIsland` 场景以 DIAG06 正常停止重跑两轮，
不按 M、不清 localStorage、不改代码。执行中曾误跑
`LifecycleProbe` 场景三轮，已如实记录并排除判定；
正式三会话证据与判定见 Commit `a0022d7e` 的阶段一报告。
阶段一不再重复执行。

## 五、阶段二（修订设计，须单独授权实施）：独立停止见证

### 5.1 目的与结论边界（收紧）

目的：在独立场景中检验三个见证对象在 Preview 正常停止时
是否出现生命周期入口与存储证据，并以各自心跳界定各对象
最后可观测的诊断执行时点。

结论边界（必须明示，不得扩大）：

- 独立场景 `StopPathProbe.scene` 不包含 GreyboxMain，
  因此不能直接证明 GreyboxMain 是个案还是 Creator
  普遍行为。
- 独立场景的阴性结果不得推广为所有场景、所有组件的
  普遍结论。
- 若三个见证对象均无回调证据，只能表述为：该独立见证
  场景中未观测到生命周期回调证据。
- 若某见证对象出现回调证据，只能证明该对象在该次停止中
  进入了回调，不能直接证明 GreyboxMain 一定会进入。
- 心跳只能证明对应对象在该时间点仍能执行诊断代码及
  存储操作，不能证明生命周期回调会执行。
- 本阶段不回答引擎内部是否调用回调、PreviewInEditor
  官方语义、微信真机行为；RUN-END 验收口径属裁决事项。

### 5.2 文件变更白名单（仅新增，不改既有文件）

实施时（须另行授权）只允许新增：

- `assets/scripts/StopPathProbeTarget.ts`（+meta，imported=false）
- `assets/scripts/StopPathProbeController.ts`（+meta）
- `assets/scenes/StopPathProbe.scene`（+meta，最小场景：
  Main Camera + 控制器节点）
- `evidence/DIAG07-IMPLEMENT.md`、`DIAG07-TEST-GUIDE.md`
- 交付目录树与 SHA256SUMS 重生成

不修改 GreyboxMain.ts、LifecycleProbe 场景与脚本、
Level1RingIsland 场景、Prefab、模型、材质、物理、玩法；
不触碰正式及冻结工程；不连接探针05与游戏运行时；
不调用 Creator 编辑器停止接口。本修订任务本身不创建、
不修改任何 TS/JS/scene 文件。

### 5.3 三个见证对象

| witnessId | 对象 | 创建方式 |
|---|---|---|
| `controller` | 控制器组件（场景节点） | 场景预置 |
| `witness-a` | 见证组件 A（独立节点） | 控制器运行时创建 |
| `witness-b` | 见证组件 B（独立节点） | 控制器运行时创建 |

- Witness-A/B 按 LCPC 已验证时序创建：未激活未入层级建
  节点→addComponent→全量注入共享上下文 ctx→挂层级→
  最后激活；首次 onLoad/onEnable 入口标记须带
  contextReady 自检。
- 三个对象共享同一 ctx 对象引用（runId、armed 等），
  但各自的心跳、生命周期记录完全独立（独立键、独立
  try/catch、独立判定）。ctx 不设共享 seq 分配器，
  序号体系见 5.3.1。
- 武装前 ctx.armed=false、ctx.runId 为空；心跳与
  生命周期存储记录只在 armed=true 后进行，入口标记
  无条件输出并带 armed 字段，窗口外标记明确排除。

### 5.3.1 序号体系（无全局序号，三类独立序号）

不设全局事件序号、不设共享 `ctx.seq`：跨对象先后不靠
序号比较，避免把各自计数误读为全局时间顺序。跨对象
先后只以 epochMs/ISO 时间为辅助，且不预设顺序。

| 序号 | 作用域 | 初始值与递增 | 用途 |
|---|---|---|---|
| `hbSeq` | 每对象独立 | 武装后首跳 HB_FIRST 为 0；其后每次心跳尝试（无论成败）先递增再记录，即 1、2、3… | 核对该对象心跳连续性与缺口；不得跨对象比较 |
| `lcSeq` | 每对象独立 | 初始 0；该对象每次进入 onDisable/onDestroy 入口先递增再记录，即首个回调为 1、第二个为 2 | 核对同一对象自身 disable/destroy 先后；不得跨对象比较 |
| 探针 `seq` | 链 E 扩展 session 内 | 探针05既有规则 | 只用于链 E 内部事件顺序与轮次圈定，不与游戏侧序号比较 |

字段命名强制带前缀（`hbSeq`/`lcSeq`），记录与 Console
标记中禁止出现无前缀的裸 `seq`（链 E 原始日志除外）。
同一对象内部顺序以 `lcSeq` 为主、enteredAt 为辅；
若两者矛盾，如实报告矛盾，不选一掩盖。

### 5.4 武装、唯一性与存储保护

操作键（Preview 运行中，先点击画面聚焦）：

- 按 `4`：读回上一正式轮（规则见 5.4.3）。不武装、
  不产生本轮正式证据。
- 按 `3`：武装本轮正式测试（唯一性检查见 5.4.1，
  严格顺序见 5.4.2）。
- 重复按键防护：已武装后按 `3` 忽略并输出标记；
  已读回后重复按 `4` 忽略。R1 只按 `4`，绝不按 `3`。

#### 5.4.1 runId 唯一性检查（事件键 + 索引历史）

生成 runId 后、任何写入之前，必须同时通过两组检查，
任一不通过即重新生成 runId 并从头重查全部两组检查；
重试上限 10 次，超限立即中止本轮（不武装、不写
START/ARM、不追加索引），输出中止标记：

1. 事件键检查：本轮全部预定事件键（见 5.6 清单，
   共 20 键）逐键严格存在性检查，
   `sys.localStorage.getItem(key) !== null` 即判定
   已占用，空字符串亦视为冲突；读取异常按无法确认
   唯一性处理（重新生成），不得解释为键不存在。
2. 索引历史检查：先按 5.4.4 读取并判定 DIAG07 双槽
   索引状态：
   - `ok`：新 runId 不得与索引全部历史 runIds 中
     任一相同，冲突即重新生成；
   - `empty`（双槽真空）：无历史 runId，允许继续
     事件键检查；
   - `corrupt` / `conflict` / `read_error`（含单槽
     损坏的 degraded 情形，见 5.4.4）：不得当成空
     索引，不得武装；本轮在写入前中止，原样输出
     两槽原始内容与状态，保护旧证据，不覆盖、不修复。
   - 容量检查：索引 entries 已达上限 20 条时不得
     武装（见 5.4.4），写入前中止并报告，不清理、
     不截断、不覆盖。S1 开始前须确认剩余容量 ≥2
     （S1、S2 各一条），不足则整阶段不启动。

#### 5.4.2 START、索引追加、ARM、armed 严格顺序

为消除「ARM 须含索引追加结果、但 ARM 先于追加」的
矛盾，固定顺序如下，每步写入的字段在该步执行时必须
真实可知；一次写入键写后不补写、不改写：

1. 唯一性检查（5.4.1）全部通过。此步不写任何键。
2. 写 START（写一次）：只含此时已知字段——runId、
   检查结果（20 键全空、索引状态 ok/empty、索引
   gen 与历史条数、剩余容量）、计划追加槽位、
   witnessIds、时间戳。写后立即读回逐字比对。
   START 写入或读回失败：跳到第 4 步写 ARM 记录
   中止结果（indexAppend=not_attempted），不追加
   索引，`ctx.armed` 保持 false，本轮中止。
3. 索引追加：按 5.4.4 把 gen+1 的新索引整段写入
   目标槽（单次 setItem），写后立即读回该槽，
   重算 checksum 并核对新 runId 已在 entries 中。
   追加写入、读回或校验任一失败：不重试覆盖、
   不改写另一槽，跳到第 4 步写 ARM 记录失败结果，
   `ctx.armed` 保持 false，本轮中止。注意此时索引
   可能已含本 runId（写入成功但读回失败等情形），
   该条目只代表「曾尝试登记」，正式轮次资格以
   ARM 记录为准（见下）。
4. 写 ARM（写一次）：含此时全部已知结果——START
   结果、索引追加实际结果（成功时含槽位、genAfter、
   读回校验结果；失败/未尝试时含原因）、
   outcome 字段（`armed` 或 `aborted` 及 abortReason）、
   时间戳。写后立即读回比对。
5. 仅当 START 成功、索引追加成功且读回校验通过、
   ARM（outcome=armed）写入且读回比对通过，四者
   全部满足时，最后一步才置 `ctx.armed=true`，
   输出 ARMED 标记（含 runId 供操作者抄录）。
   武装后不解除直至停止；任何对象的生命周期回调
   都不得把 armed 设为 false。

中止轮次处理：

- outcome=aborted 的轮次、ARM 缺失或读回不匹配的
  轮次，一律不是正常正式轮次：会话标记 aborted，
  排除 S1/S2 判定，不得报告成正式轮；操作者正常
  停止该 Preview 后重跑（新 runId），中止记录保留
  不清理。
- ARM 本身写入/读回失败（第 4 步失败）：`ctx.armed`
  保持 false，本轮中止；Console 输出 ARM_WRITE_FAILED
  标记含 runId 与失败环节。后续读回见到索引含该
  runId 但 ARM 缺失/异常时，按中止轮次处理（5.4.3），
  不得假定已登记为正式轮。
- 未成功登记索引的轮次（追加失败）不得报告成正常
  正式轮次，即使 START/ARM 记录存在。

#### 5.4.3 按 `4` 读回与索引异常规则

- 索引 `ok`：从最新条目向前找最近一个 ARM
  outcome=armed 的 runId 作为上一正式轮（逐个读
  ARM 核对；途中 ARM 读取异常即停止查找并报告，
  不跳过猜测）。原样输出该轮全部事件键与心跳键
  RAW，再逐对象逐事件判定，写 READBACK 记录。
  被跳过的 aborted 条目逐条列明。
- 索引 `empty`：明确输出「无可读取的上一轮」，
  不写 READBACK，不猜测。
- 索引 `corrupt` / `conflict` / `read_error`：
  输出两个槽的原始内容、各自状态与错误，不猜测
  最新 runId，不擅自选取某槽为正确索引，不写
  READBACK。操作者记录的 runId 可辅助直查事件键
  RAW，但必须标记 `operator-supplied`，不得声称
  索引验证成功，其判定降级并在报告中明示。
- READBACK 键（`..._READBACK_<targetRunId>`）写入前
  严格存在性检查：已存在（空字符串亦然）则输出
  已有内容并停止重复写，不覆盖已有证据；读取异常
  按无法确认处理，不写入、不判定为记录缺失。
- 读回中任一事件键读取异常记 read_error，内容未知，
  不等于记录缺失，该项判定为无法判定。

#### 5.4.4 DIAG07 双槽索引规范（独立键）

键：`YLJ006_DIAG07_INDEX_0` / `YLJ006_DIAG07_INDEX_1`，
不使用、不覆盖 DIAG06 索引。结构（单槽单个 JSON）：

```json
{"schema":"diag07-index-v1","gen":1,
 "entries":[{"runId":"YLJ006-DIAG07-...","appendedAtEpochMs":0}],
 "checksum":"0123abcd"}
```

- checksum：规范串为
  `DIAG07IDX1|gen=<gen 十进制>|n=<entries 个数>`，
  后依次拼接每个
  `|<runId 字符数>:<runId>@<appendedAtEpochMs 十进制>`，
  entries 按存储顺序、不排序不去重；对规范串 UTF-8
  字节做 FNV-1a 32 位（offset basis 2166136261、
  prime 16777619，逐字节 xor 后乘 prime 取模 2^32），
  存 8 位小写十六进制。读回按同一规范重算逐字比对。
  简单校验和只检测部分意外损坏，有碰撞，不提供
  密码学完整性保证。
- gen：非负整数；双槽真空时逻辑 gen=0、entries=[]；
  每次成功追加 gen 恰好 +1。gen 不得回退或跳号；
  读回发现 gen 与 entries 长度不一致（gen 应等于
  历史追加总次数）按 corrupt 处理。
- 单槽状态：`empty`（getItem 返回 null）、`valid`
  （解析成功、字段合法、checksum 一致）、`corrupt`
  （存在但解析失败/字段非法/checksum 不一致，含空
  字符串）、`read_error`（getItem 抛异常）。
- 双槽判定与选择：
  - 两槽 empty → `empty`；
  - 一槽 valid、另一槽 empty → `ok`，valid 槽为
    当前索引；
  - 两槽 valid 且 gen 相同、entries 逐项一致 →
    `ok`（同一索引），并按确定性规则固定选择
    槽 0 为当前索引，下一次追加固定写槽 1，
    禁止原地改写槽 0；新槽写入后立即读回，
    重新计算 checksum 并核验，验证通过后才
    允许继续后续 ARM 流程（见 5.4.2 第 3、4 步）；
    槽 0 必须保持原样，直到后续正常轮次按双槽
    规则更新；目标槽（槽 1）写入或读回失败时
    严格执行现有失败保护规则（本轮中止、armed
    保持 false），不得尝试覆盖槽 0。gen 相同但
    entries 不一致 → `conflict`，两槽都不作权威、
    不任意选择；
  - 两槽 valid 且 gen 不同：必须同时满足两项条件
    才判定 `ok` 并选取高 gen 槽为当前索引：
    ①高 gen 恰好等于低 gen+1（generation 连续，
    不得跳号）；②低 gen 的 entries 是高 gen
    entries 的逐项前缀。任一条件不满足，整体
    判定 `conflict`：禁止武装、禁止追加、禁止
    覆盖或修复任一槽，两槽原始内容原样保留；
  - 任一槽 corrupt 或 read_error（另一槽即使 valid）
    → 整体 `corrupt`/`read_error`（degraded）：可
    原样输出 valid 槽内容供人工参考，但不得据此
    武装、不得追加（追加目标正是损坏槽，写入会
    销毁原始证据），保护两槽原样。
- 安全追加条件（全部满足）：整体状态 `ok` 或
  `empty`；entries 未达上限；新 runId 通过 5.4.1
  全部检查。追加目标槽：`empty` 时写槽 0；`ok`
  时写非当前索引槽（两槽 valid、同 gen、entries
  一致时当前槽固定为槽 0、目标槽固定为槽 1），
  整段单次 setItem，不原地改写当前有效槽；
  目标槽写入后立即读回、重算 checksum 并核验，
  通过后才继续 ARM，失败不得改写当前槽。设计预期是更新中断最多损坏新槽、
  旧槽仍有效，但依赖 setItem 单键写入行为，本机
  Creator 3.8.6 故障原子性未验证，不得写成已证实。
- 容量：entries 上限 20 条，不截断旧条目（保护
  历史证据与 runId 冲突检查完整性）。达上限后
  不得再武装新轮次；处理方式（换新前缀/另行授权
  清理）留待裁决，本方案不清理 localStorage。
- 任一槽损坏时：原样输出并报告，不参与判定、
  不在读回时修复覆盖、不删除；孤立记录靠操作者
  runId 记录直查事件键找回。

存储状态细分：写入失败、读回异常、内容不匹配分别记录
（沿用五态 `no_attempt_evidence / attempted_unknown /
write_error_persisted / write_ok_readback_ok /
write_ok_readback_mismatch` 及独立状态
`write_ok_readback_unavailable`），不得统一归类为 missing。
读回 RAW 先原样输出再判定；读取异常记 read_error，
不等于记录缺失。

### 5.5 心跳（三个对象独立）

- 每个对象用自己的 `update(dt)` 累计时间，armed 后每约
  500ms 写一次自己的心跳；不每帧写 localStorage，
  不使用 setInterval/setTimeout（避免 Preview 停止时
  定时器残留与清理语义不明；update 随组件/场景生命周期
  自然停止，心跳中断本身即观测信号）。
- 心跳键每对象独立、只覆写自己的键：
  `YLJ006_DIAG07_<runId>_HB_<witnessId>`；另有每对象
  写一次的 `..._HB_FIRST_<witnessId>`（武装后首跳，
  在 20 键预定清单内一并检查存在性，见 5.6）。
- 每条心跳记录至少包含：runId、witnessId、hbSeq
  （本对象独立递增，见 5.3.1）、epochMs、ISO 时间、
  写入结果、立即读回
  结果。自引用处理：先写基础记录→立即读回比对→把
  writeResult/readbackResult 写入同键最终记录→再读回
  校验最终记录；最终记录的校验结果输出 Console 心跳
  标记并记入下一条心跳的 prevFinal 字段。任一步异常
  只影响本对象本条心跳，独立 try/catch，不阻断其他
  对象；异常状态如实写入下一条心跳与 Console。
- 心跳 Console 标记可节流（如每条一行 `[DIAG07-HB]`），
  含 witnessId、hbSeq、epochMs、write/readback 状态。
- 心跳负载（设计预期，E2 须断言，见 5.10）：每对象
  约 500ms 一条，即约 2 条/秒；每条心跳固定 4 次
  存储调用（基础记录 setItem+getItem、最终记录
  setItem+getItem，即 2 次 setItem + 2 次 getItem）。
  每对象约 4 次 setItem/秒 + 4 次 getItem/秒；
  三对象合计约 12 次 setItem/秒 + 12 次 getItem/秒，
  共约 24 次存储调用/秒。连续运行 10 秒预期每对象
  约 20 条、三对象约 60 条心跳，合计约 120 次
  setItem + 120 次 getItem = 约 240 次常规心跳
  存储调用。HB_FIRST 为每对象额外一次性 4 次调用
  （2 次 setItem + 2 次 getItem），三对象共额外
  12 次。因此 10 秒总预期约 252 次调用，其中
  约 240 次为常规心跳调用、12 次为 HB_FIRST
  首跳额外调用，两者分开计算、不得混淆。实际
  条数以 mock 时钟推进和约 500ms 节流规则为准，
  受帧率与 update 累计粒度影响，只作量级预期，
  不把估算值写成 Creator 实测结果；E2 分别断言
  常规心跳调用量与 HB_FIRST 额外调用量。Node
  mock 只证明诊断逻辑与调用量公式，不证明
  Creator 运行态性能。
- 心跳失败隔离：基础写入失败、读回异常、最终记录
  校验失败分别记录状态（不合并、不归 missing），
  本条失败不重试覆盖、不阻断本对象下一条（hbSeq
  照常递增，prevFinal 携带上条结果），更不阻断
  其他两个对象（各自 update、独立 try/catch）。
  心跳写入成功只证明该对象当时能执行诊断代码与
  存储操作，不等同于生命周期回调成功。
- 心跳判定只呈现：各对象最后成功心跳时间、与链 E
  preview-stop 的时间差、心跳写入/读回状态。心跳接近 E
  只说明该对象在停止事件附近仍有诊断执行证据；心跳在
  E 后仍写入只说明该对象在 E 后仍短暂执行诊断代码；
  心跳不得直接解释为生命周期回调证据。

### 5.6 独立键名及数据结构表

前缀统一 `YLJ006_DIAG07_`。`<runId>` 形如
`YLJ006-DIAG07-<UTC时间戳>-<4位随机>`（ASCII）。

| 键 | 写入者 | 次数 | 内容要点 |
|---|---|---|---|
| `YLJ006_DIAG07_INDEX_0/1` | 控制器 | 武装时追加 | 双槽索引（5.4.4）：schema、gen、entries、checksum |
| `..._<runId>_START` | 控制器 | 写一次 | runId、唯一性检查结果、索引状态/gen/剩余容量、计划追加槽位、witnessIds、时间戳 |
| `..._<runId>_ARM` | 控制器 | 写一次 | START 结果、索引追加实际结果、outcome（armed/aborted+原因）、时间戳（顺序见 5.4.2） |
| `..._<runId>_HB_FIRST_<witnessId>` ×3 | 各对象 | 写一次 | 首跳 hbSeq=0、epochMs、ISO、写/读回结果 |
| `..._<runId>_HB_<witnessId>` ×3 | 各对象 | 约500ms覆写自身键 | hbSeq、epochMs、ISO、writeResult、readbackResult、prevFinal |
| `..._<runId>_LC_<witnessId>_<DISABLE\|DESTROY>_ATTEMPT` ×6 | 各对象 | 写一次 | enteredAt ISO/epochMs、lcSeq、armed、contextReady |
| `..._<runId>_LC_<witnessId>_<DISABLE\|DESTROY>_RESULT` ×6 | 各对象 | 写一次 | writeState、读回比对结果 |
| `..._READBACK_<targetRunId>` | 读回会话控制器 | 写一次 | readerSessionTag、逐对象逐事件判定、读回时间 |

武装前预定键检查清单（20 键）：START、ARM、
HB_FIRST×3、HB×3、LC ATTEMPT/RESULT（3 对象×2 事件
×2 段=12）——合计 2+3+3+12=20 键，全部检查，
不得只查部分键；实施时以代码内清单常量为准，
并在静态检查中核对计数。
READBACK 键在读回前单独做严格存在性检查，已存在则
输出已有内容并停止重复写，不覆盖。

数据结构通则：JSON 字符串；含 schema 字段（如
`diag07-v1`）、runId、witnessId（适用时）、带前缀
序号（hbSeq/lcSeq，见 5.3.1，禁止裸 seq）、epochMs、
ISO 时间；判定字段与原始内容分离，RAW 原样输出
不改写。

### 5.7 生命周期记录独立化

- 三个对象分别记录 onDisable、onDestroy，每对象每事件
  独立 ATTEMPT/RESULT 键（5.6）。
- 每次回调第一行输出唯一 Console 入口标记，先于任何
  存储操作，至少包含：runId、witnessId、reason
  （disable/destroy）、lcSeq、armed、contextReady、
  时间戳。形如 `[DIAG07] CALLBACK_ENTER runId=...
  witnessId=... reason=... lcSeq=... armed=...
  contextReady=... tMs=...`。
- 随后该对象独立执行 ATTEMPT→立即读回→RESULT，
  全程独立 try/catch；任何一个对象或事件的记录异常
  不得阻断其他对象继续记录。
- 禁止在某对象的 onDisable/onDestroy 中提前将共享
  armed 设为 false 或清除其他对象依赖的诊断机制
  （含心跳、ctx、索引）；armed 只由控制器武装时置
  true，本阶段不设解除武装动作。
- 三个对象之间的回调先后顺序不作预设；只核对每个对象
  自身的事件顺序（如自身 disable 与 destroy 的 lcSeq/
  enteredAt 先后），不合并成整体结果；跨对象不以
  lcSeq 比较先后。

### 5.8 事件与心跳流程（每对象相同，互不依赖）

```
场景启动 → 控制器创建 Witness-A/B（注入 ctx, armed=false）
        → 三对象 onLoad/onEnable 入口标记（armed=false, 排除判定）
S2/R1: 按 4 → 读回上一轮 RAW+逐项判定 → 写 READBACK 记录
S1/S2: 按 3 → 生成 runId → 20 键 + 索引历史唯一性检查
        → 写 START → 索引追加 → 写 ARM(outcome)
        → 四者全成功才 ctx.armed=true（最后一步，5.4.2）
        → 各对象 update 累计 ~500ms → 写自身 HB 键
          （基础写→读回→最终写→读回校验，异常独立隔离）
        → 运行 ≥10 秒（心跳 ≥约 15 条/对象）→ 记录墙钟
        → 操作者正常停止 Preview
        → [观测] 各对象 onDisable/onDestroy 入口标记?
          → 各自 ATTEMPT→读回→RESULT（互不阻断）
        → 链 E 记录 preview-stop（独立采集）
下一会话按 4 读回本轮，逐对象逐事件判定
```

### 5.9 测试轮次（缩小为 S1/S2/R1）

只设计三会话：S1、S2 正常停止正式轮；R1 READBACK-ONLY。
暂停后停止、关闭 Creator 等不纳入本轮，是否增加留待
S1/S2/R1 结果出来后重新裁决。

前置（任一失败立即停止，不猜测、不继续）：

1. 打开 YLJ-006 独立灰盒工程（确认有 LifecycleProbe 与
   StopPathProbe 场景，非正式项目）。
2. 确认探针05全局安装、启用，Console 有 probe:load，
   probe-log.jsonl 末尾有本次记录；记录 session 与末尾 seq。
3. 选择 `StopPathProbe` 场景；Console 不清除（累积导出）；
   不清 localStorage；不按 M/1/2 等无关键。
   索引剩余容量由武装检查把关（5.4.1）：S1 武装时
   若报容量不足或索引异常，立即停止整阶段并回传，
   不继续、不清理。

S1（正式轮 1）：

4. 启动 Preview，等三对象基线入口标记；点击画面聚焦，
   按 `3` 武装，抄录 runId 与武装墙钟。
5. 运行至少 10 秒，确认三对象心跳标记持续输出；
   记录停止点击墙钟，正常停止；等待 3 秒，
   记录探针本轮新增段 seq 范围。

S2（正式轮 2，会话内读回 S1）：

6. 重新启动 Preview；按 `4` 读回 S1（判定归属 S1），
   确认 READBACK 输出完整后再按 `3` 武装 S2，
   抄录 S2 runId 与墙钟。
7. 同 S1 运行与停止；记录探针新增段。

R1（READBACK-ONLY，非正式轮次）：

8. 再次启动 Preview，只按 `4` 读回 S2（判定归属 S2），
   明确标记 READBACK-ONLY，绝不按 `3`。
9. 导出完整 Console 与 probe-log.jsonl 全文件，
   整理操作记录表（S1/S2/R1 的 runId、session、seq
   范围、墙钟、会话类型分别标明）；随后停止 R1，
   其停止与探针段标记 cleanup/readback-only，
   不纳入 S1/S2 判定。

### 5.10 实施前置验证（E2，全部通过才可实测）

- 独立场景及脚本静态检查（文件白名单、键清单计数、
  入口标记先于存储、armed 不被回调清除的静态断言）。
- runId 唯一性测试（20 键任一存在/空字符串/读取异常
  均重新生成；与索引全部历史 runIds 冲突重新生成；
  索引 empty 放行、corrupt/conflict/read_error 写入前
  中止；每次重新生成后两组检查全量重查；超限中止
  且无任何键被写入）。
- 武装顺序与中止路径测试（START→索引追加→ARM→
  armed 顺序断言；ARM 字段只含写入时已知结果；
  START 失败不追加索引、追加失败 armed 保持 false、
  ARM 失败本轮中止且后续读回按 aborted 处理；
  outcome=aborted 不计正式轮）。
- 双槽索引规范测试（checksum 已知向量、gen 递增、
  单槽/双槽全部状态组合判定、gen 不同时
  generation 连续性（高 gen 恰等于低 gen+1）与
  entries 前缀双条件规则、同 gen 内容不一致
  conflict、故障注入构造 gen=1 与 gen=3 且
  entries 具有前缀关系的两个 valid 槽必须判定
  conflict 且不得追加、两槽原始内容保持不变；
  两槽 valid、gen 相同、entries 相同的同代同
  内容断言：必须确定选择槽 0 为当前槽、槽 1
  为追加目标，追加后立即读回重算 checksum
  核验，且目标槽写入/读回验证失败时不得改写
  槽 0、槽 0 原始内容保持不变；单槽 corrupt 时禁止
  追加且不覆盖损坏槽、容量 20 达上限中止不截断）。
- 序号隔离测试（无共享 ctx.seq、无裸 seq 字段；
  三对象 hbSeq/lcSeq 各自独立递增；同对象 lcSeq
  顺序可核对；跨对象不以序号排序）。
- 读回异常规则测试（索引 empty 明示无上一轮；
  corrupt/conflict/read_error 输出两槽 RAW 不猜测
  最新 runId；operator-supplied 标记；READBACK 键
  已存在不覆盖；aborted 条目跳过并列明）。
- localStorage 读写与立即读回故障注入（写失败、读回
  异常、内容不匹配分别记录，不归类为 missing）。
- 心跳独立性与负载测试（三对象独立键、独立 hbSeq、
  单对象异常不影响其他对象、约 500ms 节流不每帧写；
  mock 时钟推进 10 秒分别断言调用量：常规心跳
  每条 2 次 setItem+2 次 getItem、三对象合计约
  24 次/秒、10 秒约 240 次常规调用；HB_FIRST
  每对象额外一次性 4 次、三对象共额外 12 次；
  10 秒总预期约 252 次，两项分别断言不混淆，
  实际条数以 mock 时钟推进与约 500ms 节流规则
  为准，估算值不写成 Creator 实测结果；基础写
  失败/读回异常/最终校验
  失败分别记录且不阻断其他对象下一条）。
- 多见证对象事件键隔离测试（6 组 LC 键互不覆盖）。
- 回调异常隔离测试（某对象回调内抛错，其他对象仍记录）。
- 索引损坏与读取异常保护测试（corrupt/conflict/
  read_error 停止追加、不覆盖旧索引）。
- R1 只读回归属测试（R1 不武装、不产生正式证据、
  cleanup 事件排除判定）。
- Node mock 通过只证明诊断逻辑，不代表 Creator 引擎
  生命周期行为已验证。任一前置失败，停止，
  不得进入 Creator 实测。

## 六、状态判定表（E/G/C 三链，逐对象判定）

E=链 E preview-stop 记录；C=该对象入口标记；
G=该对象该事件 ATTEMPT/RESULT；HB=该对象最后成功心跳。
三个见证对象分别判定，不得合并成模糊整体结果。

| E | C | G | 可支持的结论（仅限该对象该事件） |
|---|---|---|---|
| 有 | 有 | ATTEMPT+RESULT 完整 | 该对象在该次停止中进入回调且记录链完成；与 enteredAt、E 比较先后 |
| 有 | 有 | 只有 ATTEMPT | 该对象进入回调并执行到存储段；RESULT 环节中断 |
| 有 | 无 | ATTEMPT 存在 | 该对象至少执行到存储段；Console 入口标记丢失或未达 |
| 有 | 无 | 无 | 该对象未观测到回调入口及存储尝试证据；未进入、进入后双通道失败、环境已拆除均不可排除 |
| 无 | 任意 | 任意 | 链 E 本轮失效，本轮不作时序结论，先查探针 |
| 有 | 有 | RESULT writeState 非 ok | 按五态细分指向写入/内容/读回环节 |

心跳独立呈现（每对象一行）：最后成功心跳 epochMs/ISO、
与 E 的时间差、心跳写入与读回状态、HB_FIRST 是否存在。
心跳接近 E（差 ≤ 约 600ms，含 500ms 节流粒度）只说明
该对象在停止事件附近仍有诊断执行证据；心跳在 E 后仍
写入只说明 E 后仍短暂执行；心跳提前中断（>1.5s 且
Console 无异常）只记录现象并列保留解释。心跳不单独
证明或否定回调。

补充判定：

- 本表只对正式轮次 S1/S2 逐轮逐对象适用。R1 及其
  cleanup 停止事件不进入本表，不得补强或否定 S1/S2；
  R1 仅提供 S2 的 G 链读回内容。
- 每条 E/C/G/HB 记录先按 runId、session、探针 seq 范围
  归入 S1、S2 或 R1；归属不明单独列出，不默认计入。
- READBACK 读取异常（read_error/corrupt/undetermined）：
  内容未知，不等于记录缺失，该项判定降级为无法判定。
- IPC lost warning 与 E、停止点击对照记录，只作现象。

## 七、可能结果与结论边界

- 三对象均有 C/G 证据：该独立场景中停止路径回调可进入
  且记录链可完成；不证明 GreyboxMain 一定进入，
  差异方向（场景/组件/时序）另行裁决调查。
- 三对象均无 C/G、HB 存活至 E 附近：只能表述为该独立
  见证场景中未观测到生命周期回调证据，且各对象在停止
  事件附近仍可执行诊断代码/写存储；不推广为普遍结论，
  不证明引擎未调用回调。
- 对象之间不一致（如 controller 有、witness 无）：
  逐对象报告，指向节点/组件层级或销毁顺序差异的
  可能方向，不合并判定、不预设顺序解释。
- S1/S2 两轮不一致：如实报告轮次差异，不取平均、
  不选优；是否追加轮次由 ChatGPT 裁决。
- R1/cleanup 无论出现何种记录，只作清理现象记录，
  不支持 S1/S2 停止路径结论。
- 始终无法得出：回调在引擎内部是否被调用但在入口
  标记前被吞；PreviewInEditor 内部销毁顺序官方语义；
  微信真机/构建行为（E4 未测）；RUN-END 验收口径。

## 八、失败处理、停止条件、风险与回滚

失败处理与停止条件：

- 前置检查（工程确认、探针启用、场景选择、索引状态）
  任一失败：立即停止，回传截图/日志，不继续测试。
- 武装失败（runId 冲突超限、索引 corrupt/conflict/
  read_error、容量达上限、START/索引追加/ARM 任一
  失败）：按 5.4.2 本轮中止、armed 保持 false，
  不停止 Preview 冒充正式轮；记录中止原因后由
  操作者正常停止，该会话标记 aborted 排除判定，
  中止记录保留不清理。
- 心跳某对象持续异常：记录现象；若武装后 3 秒内任一
  对象无成功心跳，本轮作废重跑（先查因，不事后补记）。
- 误按无关键、误选场景、Console 被清、探针未运行：
  操作表注明，该轮作废重跑。
- E2 前置验证任一失败：不实施交付、不进入实测。

风险与回滚：

- 探针为内部信号监听，结论只对本机 Creator 3.8.6
  有效；探针不广播、不拦截，卸载即回滚（先复制日志）。
- 阶段二仅新增文件，删除新增文件并恢复 SHA256SUMS
  即回滚；DIAG07 存储键残留不影响游戏，清理须另行授权。
- 心跳负载约 24 次常规存储调用/秒（12 setItem +
  12 getItem，见 5.5 计算），10 秒约 240 次常规
  调用加 HB_FIRST 额外 12 次，总预期约 252 次；
  不每帧写，不用定时器，无残留调度风险。Creator
  运行态性能影响未验证，实测时如观察到明显卡顿
  如实记录，不事后改口径。
- Console 累积导出含历史轮次，报告须按 runId 分段，
  不把历史记录冒充本轮。

## 九、验收标准

- 方案验收：本修订版经 ChatGPT 审查通过后，阶段二
  实施仍须另行明确授权；实施完成先交代码审查，
  审查通过前不要求 Creator 实测。
- 实施验收：文件变更不超出 5.2 白名单；5.10 全部
  E2 验证通过并附可执行断言与退出码；ZIP 字节/
  SHA256/条目数实算，解压 SHA256SUMS 全过。
- 实测完成标准：S1/S2 两轮三链证据齐全（或明确记录
  哪条链失效及原因），S1/S2/R1 分别登记互不混入，
  R1/cleanup 已排除判定，三对象逐项判定按第六节，
  心跳逐对象呈现，结论不超出 5.1 边界，
  RUN-END 如实保留 UNVERIFIED。

## 十、本次修订说明

相对上一版（Commit `4d9d357b`，REVISION-04）的修改
（DIAG07 最终方案补充修订，只改本文件）：

双槽同代同内容确定性选择：5.4.4 两槽 valid、gen
相同且 entries 逐项一致时，固定选择槽 0 为当前
索引，下一次追加固定写槽 1，禁止原地改写槽 0；
新槽写入后立即读回、重算 checksum 并核验，
验证通过后才继续 ARM；槽 0 保持原样直到后续
正常轮次按双槽规则更新；目标槽写入或读回失败
执行现有失败保护（本轮中止、armed 保持 false），
不得覆盖槽 0。安全追加条件同步。5.10 新增 E2
断言：同代同内容两槽必须确定选槽 0 为当前槽、
槽 1 为追加目标，验证失败时不得改写槽 0。
至此双槽索引所有有效状态下当前槽选择与追加
目标均唯一、可复现。

以下为 REVISION-04 修订记录（相对 Commit
`8faafff6`，REVISION-03，只改本文件）：

1. 双槽 generation 连续性校验：5.4.4 两槽 valid
   且 gen 不同时，高 gen 必须恰等于低 gen+1 且
   低 gen entries 为高 gen 逐项前缀，双条件同时
   满足才 `ok` 取高 gen；任一不满足整体
   `conflict`，禁止武装、追加、覆盖或修复任一槽。
   5.10 新增 E2 故障注入：gen=1 与 gen=3 且
   entries 具前缀关系必须判定 conflict、不得追加、
   两槽原始内容不变。
2. 心跳调用量断言补充：5.5 与 5.10 明确常规心跳
   每条 2 次 setItem+2 次 getItem，三对象 10 秒
   约 240 次常规调用；HB_FIRST 每对象额外一次性
   4 次、三对象共 12 次；总预期约 252 次，E2
   分别断言不混淆；实际条数以 mock 时钟推进与
   约 500ms 节流规则为准，估算不写成 Creator
   实测结果。第八节风险同步。

以下为 REVISION-03 修订记录（相对 Commit
`0ef0bee8`，REVISION-02，只改本文件）：

四项必修问题逐项对应位置：

1. runId 唯一性检查补索引历史冲突：5.4.1（20 键 +
   索引全部历史 runIds 双组检查、empty 放行、
   corrupt/conflict/read_error 写入前中止、重生成后
   全量重查、10 次超限中止且无写入、容量预检）。
2. START/索引追加/ARM/armed 严格顺序：5.4.2
   （START→索引追加→ARM(outcome)→四者全成功才
   armed=true；ARM 只写当时已知字段、一次写入不
   补写；各步失败的中止与 aborted 排除规则；
   未成功登记索引不算正式轮）。
3. 序号体系：新增 5.3.1（取消共享 ctx.seq 与全局
   序号；hbSeq/lcSeq 每对象独立、初始值与递增规则、
   禁止裸 seq、跨对象不以序号比较）；5.5/5.6/5.7
   字段同步改名。
4. 索引异常时只读回归属：5.4.3（ok 时向前找最近
   outcome=armed 轮次、empty 明示无上一轮、
   corrupt/conflict/read_error 输出两槽 RAW 不猜测、
   operator-supplied 标记、READBACK 键冲突不覆盖、
   读取异常不判缺失）。

补充规范：

- 双槽索引完整规范见 5.4.4（JSON 结构、FNV-1a
  checksum 规范串、gen 递增、单槽/双槽状态判定、
  前缀选择规则、安全追加条件、容量 20 达上限处理、
  损坏槽证据保护）；5.6 索引行同步。
- 心跳负载计算见 5.5（每对象约 2 条/秒、每条
  2 setItem+2 getItem、三对象约 24 次调用/秒、
  10 秒约 240 次常规加 HB_FIRST 额外 12 次共约
  252 次、失败隔离、心跳成功不等同回调
  成功）；第八节风险同步。
- E2 新增验证见 5.10（唯一性双组检查、武装顺序与
  中止路径、双槽索引规范、序号隔离、读回异常规则、
  心跳负载与异常隔离断言）；Node mock 只证明诊断
  逻辑，不证明 Creator 引擎生命周期与运行态性能。
- 5.8 流程图、5.9 前置、第六节归属表述同步上述
  修订；其余结论边界、轮次与判定口径不变。

未修改任何 TS/JS/场景/Prefab/模型/材质/物理/玩法文件，
未实施阶段二代码，未执行 Creator 实测，未清理
localStorage。提交后暂停，等待 ChatGPT 独立审查。
未经审查通过与另行明确授权，不实施阶段二代码。
RUN-END 继续 UNVERIFIED。
