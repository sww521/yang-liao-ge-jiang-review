# 方案 C′ 技术可行性复核（下一阶段）

基准：D1 隔离物理原型第三轮 Creator 3.8.6 + Bullet A—E 全 PASS
（Review `e023e030` 实跑日志、收尾 `dc5a506e`/`47635e97`/`0a2bb0ed`）。
本文件只做技术复核与独立测试方案准备：不改正式工程、v1.1.4、
旧沙盒、已通过 A—E 测试包；未经 ChatGPT 审查不实施 C01—C10 代码。
证据分级：VERIFIED=第三轮实跑；OFFICIAL=官方文档；CODE-REVIEWED；
NODE-TESTED；UNVERIFIED=未实测。C′ 本身整体 **UNVERIFIED**。

## 结论先行
C′（碰撞分离 + 脚本唯一主动推动）在 API 层面**可构造**，但有
三个必须先探针验证的硬前提，任一不成立方案即不成立：
1. 分组/掩码能真正分离「羊实体—木箱实体」且不误伤其他配对；
2. Trigger 感应层与实体层分属不同节点时事件可靠、回合不漏不重；
3. Motor 钳制在正面/斜角/高速下不穿透、不抖动。
在探针通过前，C′ 只能称「推荐候选」，不得称已解决。

## 一、官方 API 依据与关键陷阱

### 1. 碰撞分组/掩码（OFFICIAL，3.8.6 行为 UNVERIFIED）
- 检测条件：`(GroupA & MaskB) && (GroupB & MaskA)`，任一为假
  即不检测——这是分离羊-箱配对的原理依据。
- **陷阱一（粒度）**：官方称物理元素与节点一一对应，分组/掩码
  属于物理元素，同一节点上的物理组件修改的是该节点对应元素的
  group/mask。推论：同一节点挂实体 Collider + Trigger Collider
  时，两者可能共享同一 group/mask，无法做到「实体分离、
  Trigger 检测」。**C′ 结构必须改为：木箱实体节点与 Trigger
  感应子节点分离**（感应节点独立 group），羊同理如需双层。
  此推论须探针实测（同节点双 Collider 各设 group 后回读
  getGroup/getMask 并观测事件），不得直接当事实。
- **陷阱二（碰撞矩阵）**：`useCollisionMatrix` 默认 true；开启时
  mask 由碰撞矩阵自动设置，`setMask` 等 API 不能用，运行时改
  矩阵走 `PhysicsSystem.setCollisionGroup(g1,g2,collision)`。
  验证工程若用代码 setGroup/setMask，必须先确认该开关状态，
  或改走 setCollisionGroup；两种路径都要在日志回读实际
  group/mask 并做配对探针（羊-箱应无碰撞事件、箱-地面应有、
  羊-地面应有、Trigger-羊应有 trigger 事件）。
- 组值范围 [0,31)，JS 位运算 32 位限制；规划组表须预留：
  羊实体、羊感应（如需）、可顶目标实体、可顶目标感应、环境、
  敌人、机关、平台，避免后期组不够用。组表本身待裁决。

### 2. Trigger（OFFICIAL）
- `isTrigger=true` 只做检测与事件、被物理引擎忽略（不产生
  冲量）——满足「感应层不施力」。
- 事件 onTriggerEnter/Stay/Exit；非 builtin 引擎要求至少一方
  有非 Static 刚体。羊 Dynamic + 感应层挂在 Dynamic 木箱的
  子节点时，感应节点自身刚体类型与父子同步方式须探针确认
  （子节点无 RigidBody 时按 Static 处理可能影响事件生成）。
- Trigger 事件同样是事后通知；回合识别只能在 post-step 判定，
  冲量延到下一固定步 pre-step 并复查冷却/账本（既有设计）。

### 3. applyImpulse（OFFICIAL + VERIFIED 部分）
- 签名 `applyImpulse(impulse, relativePoint?)`，立即改变线速度，
  作用点偏离质心线产生角速度——顶撞冲量应作用于质心或
  受控相对点，避免箱子无故翻滚（翻滚量须在测试中观测）。
- 施力/改速/改分组掩码会唤醒刚体：冷却期若误调用会唤醒
  睡眠木箱，测试须观测 isAwake 变化作为误施力旁证。
- 第三轮 B/C 已实测脚本冲量 Δv 与预期相符（VERIFIED，限
  隔离夹具），证明 applyImpulse 通道本身可用；但 C′ 的
  「分离后唯一推动」组合未测。

### 4. 固定步与事件时序（VERIFIED 夹具内）
- 第三轮手动步进 pre-step→syncSceneToPhysics→step→emitEvents
  →post-step，1890 步计数一致、A—E 全 PASS。C′ 沿用同一
  时序骨架；新增风险仅在事件种类（trigger）与钳制位置
  （pre-step 改羊速度后 sync 是否覆盖）须探针确认。

### 5. sweepCapsule / CCD（OFFICIAL + VERIFIED 部分）
- sweep 自 v3.8 支持，第三轮 E 组真实 sweepCapsule 五薄目标
  + deferred 已 PASS。Motor 钳制可复用 sweepCapsule 做前向
  扫掠预测（mask 只查可顶目标感应/实体组、queryTrigger
  取舍须定版），这是防隧穿的主要手段。
- RigidBody `useCCD` 官方用于高速穿透；但羊-箱已分离求解，
  CCD 对该配对无作用，不能替代 Motor 扫掠钳制；CCD 对
  羊-环境、箱-环境仍可评估，性能成本 UNVERIFIED。

## 二、Motor 阻挡钳制专项分析（全部 UNVERIFIED）
- 正面阻挡：pre-step 以 sweep 预测本步位移，命中则沿法线
  去除入侵速度分量并把羊停在接触面外留小间隙。风险：
  间隙过大顶撞手感发空、过小下一歩重叠抖动；间隙值待标定。
- 斜角接触：只去法线分量、保留切向滑动是正确行为，但
  箱角接触法线突变会造成方向抖动/卡角；须测 15°/30°/45°/
  60° 入射的滑动连续性与角速度异常。木箱被脚本冲量推走后
  羊跟进再接触的回合边界（exit 是否触发）是斜角场景高风险点。
- 高速隧穿：羊爆发速度下单步位移可能超过 Trigger 层厚度，
  enter 事件可能整步跳过（漏检=漏结算）或穿过实体面。
  对策候选：Trigger 层加厚 + sweep 预测双通道（sweep 命中
  也算接触回合开始，须与 trigger 事件去重）；爆发步是否允许
  普通顶撞结算已有规则（不叠加），但钳制仍须防穿箱。
  须测最高速（爆发）正对/斜对薄目标与厚目标。
- 接触抖动：持续推挤时羊在接触面附近微振，trigger enter/exit
  高频翻转可能伪造「脱离再接触」绕过回合规则。对策候选：
  exit 迟滞（脱离距离/步数双阈值）、回合重武装要求真实
  分离距离；迟滞参数待标定，且不得让正常脱离无法重武装。
- 堆叠/多箱：羊同时贴两箱、箱压箱时钳制法线取舍（取最近
  命中/取多法线合成）未定；C05 只覆盖结算唯一性，不覆盖
  钳制合成，须新增测试（见下）。

## 三、C01—C10 复核：遗漏与可观测性
现有 C01—C10 覆盖结算门控主干，指标基本可观测。遗漏/须补：
- C11 分组探针：四配对事件有无 + group/mask 回读 +
  useCollisionMatrix 状态记录（C′ 前提，不通过则后续全停）。
- C12 同节点双 Collider 粒度探针（决定感应层是否必须子节点）。
- C13 斜角滑动与卡角（多角度、箱角接触）。
- C14 高速隧穿（爆发速度正/斜对、Trigger 漏检、穿箱）。
- C15 持续推挤抖动与伪脱离（enter/exit 翻转计数、迟滞效果）。
- C16 多箱堆叠钳制与箱被推走后回合边界。
- C17 睡眠木箱：冷却期接触不唤醒、合法结算唤醒且 Δv 正确。
- C18 冲量作用点：箱翻滚角速度上限观测。
- 指标补强：每项日志须含 simStep、事件序号、目标 ID、
  冷却剩余、结算前后箱速/位移/角速度、羊速、犟气前后、
  group/mask 回读、isAwake；PASS/FAIL 容差（C07 Δv 偏差、
  主动位移阈值、抖动阈值）仍待标定裁决，矩阵不得预设。
- C02「主动位移扣除基线」需给出基线测法（同场景无羊对照跑
  或坡面静置漂移量），否则不可复核。

## 四、犟住抵抗 Bullet 真实碰撞冲量（独立验证需求）
- 第三轮 B 组只证明**脚本主动外力**通道的抵抗（施力前判定、
  缩放后 applyImpulse），**不证明**对 Bullet 求解冲量
  （敌人/Dynamic 木箱/Kinematic 真实接触）的抵抗；不得扩大解释。
- 真实碰撞通道 onCollisionEnter 为事后通知，求解前不可拦截，
  这是已确认的技术边界。独立验证需求分三候选（沿用
  BRACE-PHYSICS-DESIGN 敌人三方案）：A 触发器+脚本冲量
  （可判定、质感设计值）、B 事后补偿（晚一帧、误差须测）、
  C 质量/响应调制（副作用须测）。每候选须独立测试包与
  Δv/位移/穿透指标，产品裁决前不宣布最终方案。
- 与 C′ 的关系：若普通顶撞采用 C′，羊-箱已无 Bullet 冲量，
  犟住对木箱的抵抗问题转化为脚本通道问题；但敌人、平台、
  环境动态物仍是真实碰撞通道，问题不消失。

## 五、技术风险清单（按严重度）
1. 分组粒度/碰撞矩阵使分离不成立（前提风险，C11/C12 先行）。
2. Motor 钳制穿透/抖动/卡角，手感与规则双失败。
3. Trigger 漏检（高速）或伪脱离（抖动）绕过回合/冷却。
4. 感应子节点刚体类型导致 trigger 事件不生成或同步滞后。
5. 冲量作用点致箱翻滚、堆叠失稳。
6. 睡眠唤醒副作用掩盖冷却期误施力。
7. 组位预算（31 组）与正式场景分组规划冲突。
8. sweep 双通道去重错误致重复结算。
9. 性能：每步 sweep + 多目标 trigger 的真机成本 UNVERIFIED。

## 六、建议测试包结构（待审查批准后实施）
- 独立新包 `creator-collision-test/`（与 A—E 包并列、互不覆盖），
  复用手动固定步骨架与 DiagLog/StatsCheck 模式，不改 A—E 包。
- 阶段门：先 C11/C12 探针包（最小场景、只验分组与事件），
  通过后才扩 C01—C10 + C13—C18；探针失败即回方案比较。
- 每阶段交付：ZIP+SHA256+BUILD 回读（group/mask/尺寸）+
  完整日志要求 + Windows 零基础步骤；判定只认实跑日志。
- Node 侧先行：账本/冷却/回合/迟滞逻辑纯函数测试（NODE-TESTED
  口径），不冒充物理验证。

## 未验证项汇总
C′ 全组合、分组分离实效、Trigger 子节点事件、Motor 钳制四
场景、C01—C18 全部、犟住真实碰撞抵抗、真机性能——均
UNVERIFIED。已验证仅限第三轮 A—E 隔离夹具范围。

参考（官方文档，版本口径以 3.8.6 实测为准）：
- https://docs.cocos.com/creator/3.2/manual/en/physics/physics-group-mask.html
- https://docs.cocos.com/creator/3.4/en/physics/physics-event.html
- https://docs.cocos.com/creator/3.8/manual/en/physics/index.html
