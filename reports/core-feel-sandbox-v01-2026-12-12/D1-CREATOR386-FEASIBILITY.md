# 《羊了个犟》D1 Creator 3.8.6 技术可行性报告

> 日期：2026-12-13。性质：官方文档/API 依据核查 + 理论可行性分析。
> **本报告未在 Creator 3.8.6 中实测任何一项**（本机无 Creator、无微信开发者工具、无真机证据）。
> 文中“已确认”只表示“官方文档/API 页面明确写了”，不表示“在本项目 3.8.6 工程中跑通了”。
> 只写文档，不实施、不改工程、不推送。产品规则以 `D1-TECH-DESIGN.md` 为准，本报告不改规则。

## 0. 结论先行

| 项 | 对象 | 可行性结论（理论层） | 最大风险 |
|---|---|---|---|
| A | CharacterController vs 自写 Motor | 两条路文档层都成立；但 CharacterController 把物理后端锁死为 Bullet/PhysX，微信小游戏下实际只剩 Bullet | 后端锁定 + 推 Dynamic 箱不自动 + 爆发截断控制权弱 |
| B | 运动学主角推 Dynamic 木箱 | 可行，但必须自写冲量层；运动学体/角色控制器不会自动把箱子“推”出可控受力 | 挤压穿透、箱子休眠、冲量点扭矩、持续推挤与顶撞冲量叠加 |
| C | 固定步手动步进 + 碰撞回调 | API 齐全：`autoSimulation`、`step()`、`resetAccumulator()`、`emitEvents()`、碰撞事件三件套 | `step()` 累加器语义与回调触发时机文档未写清，必须原型探针实测 |
| D | 高速扫掠排序/去重/截断 | `sweepCapsule` 自 v3.8 起官方支持，结果含 `distance` 可自排序；去重与截断全靠自写账本 | 起点已重叠、结果对象复用、同一目标多碰撞体、排序不保证 |
| E | 微信小游戏多点触摸/暂停/性能/包体 | 平台 API 齐全；包体主包 4M、总量 30M 为硬约束，Bullet 物理模块本身就吃掉主包可观份额 | 主包体积、wasm/js 模式选择、真机性能完全未测 |

一句话：**D1 方案在 API 层面没有发现“做不到”的硬伤，但 A 的后端锁定与 C 的步进语义是两个必须在原型第一天就探明的未知数**；其余风险都属于“自写逻辑 + 实测标定”范畴，不是平台不支持。

## 1. 证据分级与读法

全文每条关键判断以粗体标注四类之一：

| 标注 | 含义 |
|---|---|
| **已确认-文档** | 官方文档/API 页面原文明确写明（附链接） |
| **理论未实测** | 由文档 API 推导出的实现路径，本项目未跑过 |
| **风险** | 已知可能出问题、需原型验证的点 |
| **无法确认** | 官方文档未写、搜索未找到可靠依据，不猜测 |

版本口径说明（重要）：

- 优先引用 Creator **3.8** 手册与 3.8 API 页面。
- 个别页面官方只检索到 4.0 / 3.7 / 3.4 版手册（如扫掠、CCD、物理事件、微信发布、物理引擎选型），引用时逐处标注版本；这些页面描述的功能（如 `sweepCapsule`）另有 3.8 API 页面佐证 API 存在，但细节行为以 3.8.6 原型实测为准，不得把 4.0 手册细节当 3.8.6 已确认事实。
- 3.8 与 3.8.6 之间的小版本差异，官方文档未逐项区分，属**无法确认**，原型须记录实际版本号。

## 2. 全局前提：物理后端选择（A–D 共同地基）

**已确认-文档**：Creator 3D 物理后端有四个：`builtin`、`cannon.js`、`bullet (ammo.js)`、`PhysX`，默认 Bullet；在“项目设置 -> 功能裁剪 -> 3D -> 物理系统”切换。依据：物理引擎选型页（检索到 3.4 版手册，内容与 3.8 角色控制器页互相印证）<https://docs.cocos.com/creator/3.4/manual/en/physics/physics-engine.html>。

各后端对 D1 的硬约束：

| 后端 | 官方写明的限制 | 对 D1 的影响 |
|---|---|---|
| builtin | 只有碰撞检测、无物理模拟；只有 trigger 类事件；不支持 RigidBody | Dynamic 木箱受力（B）与碰撞事件（C）直接不成立，排除 |
| cannon.js | 模块约 141KB；不支持胶囊碰撞体（须球+圆柱拼）；CCD 只支持 SphereCollider；CharacterController 不在支持列表 | 主角胶囊与 A 项不成立，基本排除 |
| bullet (ammo.js) | asm.js/wasm 版 Bullet；模块约 1.5MB（选型页口径）；CharacterController 支持；小游戏平台官方称性能最佳 | D1 实际唯一候选 |
| PhysX | 约 5MB；官方明说不适合有包体限制的小游戏平台 | 微信主包 4M 下排除 |

**已确认-文档**：CharacterController 官方手册原话要点：自 v3.8 支持；只在 Bullet 和 PhysX 后端有效，须在功能裁剪里选 Bullet 或 PhysX。依据：<https://docs.cocos.com/creator/3.8/manual/en/physics/character-controller/index.html>。

**理论未实测**：由此推导，只要 D1 还想保留 CharacterController 作为 A 项候选，物理后端就必须先定为 Bullet；自写 Motor 路线理论上可配 cannon.js，但胶囊碰撞体缺失使主角形状要拼凑，收益不抵代价。**建议原型前先把后端定为 Bullet 并记录，此决定同时影响 B/C/D/E 全部实测口径。**

**无法确认**：ammo.js 在 3.8.6 微信构建中的实际打包体积。选型页说模块约 1.5MB，微信发布页（3.7 版）说 fallback 模式 wasm 代码包约 1.2MB、js 代码包约 0.7MB、合计近 2MB，两个口径不一致且都不是 3.8.6 实测值。只能以原型空工程构建产物为准（见第 8 章清单第 2 项）。

---

## 3. A：CharacterController vs 自写 Motor

### 3.1 CharacterController 官方能力面

**已确认-文档**：组件为 `BoxCharacterController`、`CapsuleCharacterController`，共同基类 `CharacterController`。依据：3.8 手册角色控制器页（链接见第 2 章）与 API 页 <https://docs.cocos.com/creator/3.8/api/zh/class/physics.CapsuleCharacterController>。

关键 API 与属性（实际名称）：

| API / 属性 | 官方说明 |
|---|---|
| `move(movement: Vec3)` | 驱动移动；内部用 sweep 算法，考虑路径上全部碰撞体 |
| `isGrounded` | 是否在地面；只在 `move()` 调用后更新 |
| `velocity` | 速度；只在 `move()` 调用后更新 |
| `stepOffset` | 自动爬台阶的最大高度 |
| `slopeLimit` | 坡度上限（度）；小于此角沿表面走，否则停住 |
| `skinWidth` | 皮肤宽，允许轻微穿透以防抖动/卡住；卡住频繁可调大 |
| `minMoveDistance` | 最小移动距离，小于此值 `move()` 不移动（API 默认 0.001） |
| `radius` / `height` | 胶囊半径 / 两半球球心距（注意：不是总高） |
| `center` / `group` | 本地中心 / 物理分组 |
| `on('onControllerColliderHit', cb)` | 碰撞回调，参数 `CharacterControllerContact` |
| `onControllerTriggerEnter/Stay/Exit` | 触发器进/停/出事件 |

**已确认-文档**，官方明说的边界：

1. **不施加重力等力**：开发者须自己加力或改速度模拟运动。也就是说跳跃、重力、空中控制仍要自写速度积分，再把位移喂给 `move()`。
2. **不是完整物理模拟对象**：碰撞时受力情况与 Dynamic 刚体不同；官方建议在碰撞回调里改位置或模拟速度来实现“力”的效果；要完整物理效果请用 Dynamic 刚体。
3. **不要在同一节点再挂 RigidBody**：可能产生意外错误，官方不推荐。
4. **角色控制器之间无物理作用**（未来版本才加）——D1 单主角不受影响，但猎人/大鹅若将来也用角色控制器，互相推挤不成立。
5. 复位用节点 `setPosition` / `setWorldPosition`。
6. 抖音小游戏 wasm 不支持（与微信无关，仅记录）。

### 3.2 自写 Motor 官方能力面

**已确认-文档**：自写 Motor 所需的官方积木在 3.8 API 中齐全：`PhysicsSystem.instance.sweepCapsule / sweepCapsuleClosest`（胶囊扫掠，见第 6 章）、`raycast / raycastClosest`（贴地检测可用）、碰撞/触发事件（见第 5 章）。依据：<https://docs.cocos.com/creator/3.8/api/zh/class/physics.PhysicsSystem>。

**理论未实测**：自写 Motor = 速度积分（`D1-TECH-DESIGN.md` 第七章公式）+ 每固定步 `sweepCapsule` 求最近命中 + 沿法线滑动 + 贴地/坡面/台阶自写规则。全部逻辑在自己手里，爆发截断、犟住、Recover 等状态机与位移的耦合不受黑盒限制。

### 3.3 对照与判断

| 维度 | CharacterController | 自写 Motor |
|---|---|---|
| 后端 | 锁 Bullet/PhysX，微信实际只剩 Bullet（**已确认-文档**） | 理论可配任意后端，但胶囊需求使实际仍以 Bullet 为主（**理论未实测**） |
| 坡面/台阶/贴地 | `slopeLimit`/`stepOffset`/`isGrounded` 内置（**已确认-文档**） | 全自写，抖动与边界靠实测调（**风险**） |
| 重力/跳跃/空中 | 仍自写积分，`move()` 只吃位移（**已确认-文档**） | 自写积分，与位移同一套代码 |
| 推 Dynamic 箱 | 不自动施力，须在 `onControllerColliderHit` 里自写冲量（**已确认-文档** + **理论未实测**） | 自写冲量层，触发时机与接触数据自控（**理论未实测**） |
| 爆发高速截断（单步至多结算 3 个、第 4 个截断） | `move()` 一次吃整段位移，中途截断点控制权弱；须拆子步多次 `move()` 并自查命中，黑盒滑动结果可能与账本不一致（**风险**） | 扫掠结果自排序、自截断，账本与位移天然一致（**理论未实测**） |
| 浮台承载 | 官方未写承载语义（**无法确认**） | 承载位移自写叠加（**理论未实测**） |
| 开发成本 | 起步快；但黑盒行为（滑动、卡角、skinWidth 调参）排查靠试 | 前期代码量大；行为可断言、可单测（纯逻辑部分可 Node 测） |
| 性能 | 内部 sweep，官方无量化数据（**无法确认**） | 每步 1–2 次胶囊扫掠 + 射线，量级小，同样无官方量化（**无法确认**） |

**理论未实测**（倾向性判断，非选型结论，选型须原型实测后送审）：D1 的核心难点不在“走坡爬阶”，而在爆发截断、顶撞边沿、推箱冲量三者的账本一致性，这些都要求位移层可控、可断言；CharacterController 省下的是坡面/台阶，付出的是黑盒与后端锁定。两条路都保留到原型对比，但**接口隔离**（`step(dt, intent, state) -> {position, velocity, grounded}`）必须先行，避免选型推翻时连带重写结算层。

**风险**：CharacterController 的 `height` 是两半球球心距，与 `D1-TECH-DESIGN.md` 胶囊“总高 1.10m、半径 0.35m”换算为 `height = 1.10 - 2×0.35 = 0.40m`；`sweepCapsule` 的 `height` 参数同义。换算写错会直接造成贴地与命中系统性偏差，原型须用已知尺寸障碍物校准。

**无法确认**：CharacterController 在 Bullet 后端下 `move()` 对 Dynamic 刚体的实际推挤表现（是否产生可测位移、是否唤醒休眠刚体）、`onControllerColliderHit` 的触发频率与接触数据完整度、与手动步进（第 5 章）的先后关系。官方文档均未写，属原型必测项。

---

## 4. B：运动学主角推 Dynamic 木箱

### 4.1 两种“运动学”必须分清

**已确认-文档**：刚体类型 `ERigidBodyType` 三种：`DYNAMIC` / `STATIC` / `KINEMATIC`。运动学刚体通过改变换（位置/旋转）移动，不响应力与碰撞；与静态刚体的区别是移动的运动学刚体会对其他对象施加摩擦力、接触时唤醒其他刚体。依据：刚体组件手册（检索到的为较新版本手册，类型语义与 3.8 API `RigidBody.type / isKinematic / isDynamic` 一致）与 3.8 API 页 <https://docs.cocos.com/creator/3.8/api/en/class/physics.RigidBody?id=linearDamping>。

两种主角形态的推箱语义完全不同：

| 主角形态 | 是否自动推 Dynamic 箱 |
|---|---|
| `KINEMATIC` 刚体 + 改变换移动 | **已确认-文档**：有摩擦与唤醒作用。**无法确认**：推挤力度/速度传递是否可控、是否满足“速度匹配推挤”公式，官方无量化说明 |
| CharacterController 或自写运动学胶囊（无刚体） | **已确认-文档**：不施加力；推箱必须自写冲量层 |

### 4.2 冲量层可用 API

**已确认-文档**，`RigidBody` 官方接口（实际名称）：

- `applyImpulse(impulse: Vec3, relativePoint?: Vec3)`：对某点施加冲量，立即改变线速度；作用点偏离质心会产生扭矩改变角速度。
- `applyForce(force: Vec3, relativePoint?: Vec3)`：施加力，按牛顿第二定律渐变速度。
- `applyTorque(torque: Vec3)`：施加扭矩。
- `setLinearVelocity(value: Vec3)` / `setAngularVelocity(value: Vec3)`：直接改速度。
- 属性：`mass`、`type`、`useGravity`、`useCCD`、`sleepThreshold`、`linearDamping`、`angularDamping`、`linearFactor`、`angularFactor`、`isKinematic`、`isDynamic`、`isStatic`。
- 施力/冲量/改速度会尝试唤醒刚体。

**理论未实测**：与 `D1-TECH-DESIGN.md` 第八章的对接——持续推挤用速度匹配 `Δv = clamp(vPush - vBoxNormal, 0, 0.25)` 后 `applyImpulse(mass × Δv)`；普通顶撞一次性冲量（轻物 3.5 N·s / 中型 6.0 N·s）且该步抑制持续推挤；爆发撞箱 12 N·s 作用于扫掠命中点。读箱子当前速度需速度读取接口（`getLinearVelocity` 类），其 3.8.6 实际名称与签名属**无法确认**，原型第一天核对 API 声明文件后回填。

### 4.3 风险清单

1. **风险（挤压穿透）**：箱子抵墙后主角继续推进，运动学胶囊不进求解，穿透深度全靠自写滑动/停步控制；`skinWidth` 0.02m 是唯一缓冲，须实测最大穿透。
2. **风险（休眠）**：`PhysicsSystem.allowSleep` 默认 true、`sleepThreshold` 默认 0.1（3.8 API 页）；箱子静止休眠后首次接触是否及时唤醒、冲量是否被吞，须实测。必要时对可推箱关闭休眠或调阈值，代价是常驻求解开销。
3. **风险（冲量点扭矩）**：爆发冲量作用于命中点而非质心，箱子会翻滚；是否符合预期手感、是否需 `angularFactor` 限制，属标定项。
4. **风险（摩擦与地面材质）**：箱-地摩擦系数、物理材质组合规则（两材质如何合成）官方细节未在本轮核到，属**无法确认**，推挤速度曲线须实测记录。
5. **风险（碰撞链）**：箱撞箱、箱撞机关由引擎传播，链上物体不得反向结算收益（设计已定）；引擎接触事件的成对触发可能造成重复入队，账本去重必须覆盖。
6. **已确认-文档（CCD 限制）**：`RigidBody.useCCD = true` 开启连续碰撞检测；官方 CCD 页（4.0 手册）写明：只支持 Dynamic 刚体、只支持凸形状、不解决旋转穿透、CCD 事件只支持 `onCollision` 类；Bullet 后端只支持单碰撞体且其 `center` 须为 0；cannon 只支持 SphereCollider。依据：<https://docs.cocos.com/creator/4.0/manual/en/physics/physics-ccd.html>。D1 木箱若开 CCD，碰撞体配置须满足单体+center 为 0，建模时先定死。

**理论未实测**：B 项总体可行性高，前提是承认“推箱是自写冲量层 + 引擎求解”的混合体，证据记录必须区分引擎受力与代码冲量，不得把代码冲量说成引擎天然推挤。

---

## 5. C：固定步手动步进与碰撞回调 API

### 5.1 手动步进 API 面

**已确认-文档**：`PhysicsSystem`（`import { physics } from 'cc'`，`physics.PhysicsSystem`，单例 `PhysicsSystem.instance`）相关成员，依据 3.8 API 页（链接见 3.2）：

| API | 官方说明 |
|---|---|
| `autoSimulation: boolean` | 是否自动模拟（默认 true） |
| `fixedTimeStep: number` | 每步模拟消耗的固定时间（秒） |
| `maxSubSteps: number` | 每帧模拟的最大子步数（API 默认 1） |
| `step(fixedTimeStep, deltaTime?, maxSubSteps?)` | 执行物理世界模拟步进 |
| `resetAccumulator(time?)` | 重置时间累积总量为给定值 |
| `syncSceneToPhysics()` | 同步场景世界变化到物理世界 |
| `emitEvents()` | 触发 trigger 与 collision 事件 |
| `enable: boolean` | 启用/暂停物理系统 |
| `gravity` / `allowSleep` / `sleepThreshold` | 重力（默认 (0,-10,0)）/ 允许休眠（默认 true）/ 休眠速度阈值（默认 0.1） |
| `physicsWorld` | 物理世界封装对象，可访问底层对象 |
| `update(dt)` | 系统帧更新，在组件 `update` 与 `lateUpdate` 之间被调用 |

物理配置亦可在“项目设置 -> 物理配置”面板设置：`AutoSimulation` 默认 true、`FixedTimeStep` 默认 1/60、`MaxSubSteps` 默认 1（配置页检索到 4.0 版手册，默认值与 3.8 API 页一致）。

**理论未实测**：与 `D1-TECH-DESIGN.md` 第六章对接的理论路径——`autoSimulation = false`，自写累加器（步长 1/60、每渲染帧至多补 4 步、超出丢弃），每固定步手动调用一次 `step(...)`，暂停/恢复时 `resetAccumulator(0)` 并清输入。这条路径 API 齐全。

### 5.2 三个必须探明的未知数

1. **无法确认（`step()` 的累加器语义）**：只传 `step(1/60)` 与传 `step(1/60, deltaTime, maxSubSteps)` 时，内部是恰好步进一次、还是按累加器步进多次，官方 API 页未写。选错会造成双重步进或漏步进，且症状隐蔽（箱子速度翻倍/减半）。原型须用探针实测：给 Dynamic 箱已知初速度，数固定步内位移反推实际步进次数。
2. **无法确认（碰撞回调触发时机）**：手动 `step()` 后回调是同步触发、还是须再调 `emitEvents()`、还是在下一帧系统 `update` 中触发，官方未写。设计稿“引擎接触回调只入队、下一固定步读取”的口径能否成立，取决于此。无论结果如何，回调内只入队不结算的纪律不变。
3. **无法确认（`syncSceneToPhysics()` 的必要性）**：运动学主角改节点位置后，扫掠/步进前是否须手动同步场景到物理世界，官方未写调用时机。漏同步的症状是扫掠命中旧位置。

### 5.3 碰撞/触发回调 API 面

**已确认-文档**：事件注册在碰撞体上：`collider.on('onCollisionEnter' | 'onCollisionStay' | 'onCollisionExit', cb, target)`，触发器为 `onTriggerEnter/Stay/Exit`；回调参数 `ICollisionEvent` 含 `type`、`selfCollider`、`otherCollider`、`contacts`（全部碰撞点信息）、`impl`。依据：3.8 API 页 <https://docs.cocos.com/creator/3.8/api/zh/class/physics.Collider>、<https://docs.cocos.com/creator/3.8/api/zh/interface/physics.ICollisionEvent>；事件语义页检索到 4.0 版手册 <https://docs.cocos.com/creator/4.0/manual/en/physics/physics-event.html>。

**已确认-文档**（生成条件，4.0 事件页）：碰撞事件基于碰撞数据生成，静态-静态不产生；须双方都有 Collider、至少一方非静态刚体、且使用非 builtin 后端；同一物理元素上的全部碰撞体都会收到事件（多碰撞体目标会重复收到，账本去重必须按目标而非按碰撞体）。

**无法确认**：事件页另一处写“至少一方是 Dynamic 刚体”，与上表“运动学-静态可产生”口径不完全一致；运动学主角（无刚体或 KINEMATIC）与静态墙、与 Dynamic 箱之间到底哪些组合产生 `onCollisionEnter`，必须原型逐组合实测。在实测前，普通顶撞的接触边沿不得只依赖引擎回调，应有自写接触收集兜底设计。

**风险（无插值抖动）**：手动固定步 + 渲染帧率不一致（30/120Hz 设备）时，官方未提供物理插值说明（**无法确认**）；主角为运动学自写位移可自做渲染插值，Dynamic 箱位置由引擎同步，抖动程度须真机看。

---

## 6. D：高速扫掠排序 / 去重 / 截断

### 6.1 扫掠 API 面

**已确认-文档**：扫掠（geometry cast）自 v3.8 起支持，支持 box / sphere / capsule 三种形状。`PhysicsSystem` 方法（实际名称与签名，依据 3.8 API 页）：

- `sweepCapsule(worldRay, radius, height, orientation, mask?, maxDistance?, queryTrigger?)`：返回全部命中，结果在 `PhysicsSystem.instance.sweepCastResults`（`PhysicsRayResult[]`）。
- `sweepCapsuleClosest(...)`：只返回最近命中，结果在 `sweepCastClosestResult`。
- 同族：`sweepSphere / sweepSphereClosest`、`sweepBox / sweepBoxClosest`、`raycast / raycastClosest`。
- `height` 为胶囊两半球球心距；`orientation` 为朝向四元数，默认胶囊朝向为世界 Y 轴；`mask` 默认 `0xffffffff`；`maxDistance` 默认 10000000，官方提醒勿传 `Infinity` 或 `Number.MAX_VALUE`；`queryTrigger` 控制是否检测触发器。
- `PhysicsRayResult` 字段：`collider`、`distance`（命中点到射线起点距离）、`hitPoint`（世界坐标）、`hitNormal`（世界坐标法线）。
- 结果对象由系统复用，下一次扫掠会覆盖；手册提醒需要保留时先克隆/拷贝出来。

扫掠手册页检索到 4.0 版（明写“since v3.8”）：<https://docs.cocos.com/creator/4.0/manual/en/physics/physics-sweep.html>。

### 6.2 排序 / 去重 / 截断的理论实现

**理论未实测**：设计稿第九章口径（按命中距离升序、同距按 `targetId` 字典序、`(burstId, targetId)` 去重、单步至多结算 3 个、第 4 个在剩余行程内则位移截断在第 3 个命中点且剩余位移丢弃）在 API 层面全部可实现，理由：

1. **排序**：`sweepCastResults` 每项有 `distance`，自排序即可；官方未承诺结果顺序（**无法确认**），不得依赖引擎顺序。
2. **去重**：结果给的是 `collider`，须经碰撞体到目标的映射归一到 `targetId` 再查 `(burstId, targetId)` 集合；同一目标多碰撞体会产生多条结果，映射缺失即重复结算。
3. **截断**：截断是自写位移决策，不依赖引擎；下一步从截断位置重新扫掠。爆发速度 16 m/s、步长 1/60 时单步位移约 0.267m，设计稿子步上限 0.15m 意味着爆发步拆 2 子步，每子步独立扫掠+排序+结算计数。
4. **拷贝纪律**：排序/结算前先把 `distance/hitPoint/hitNormal/collider` 拷入自有数组，防止下一次扫掠覆盖。

### 6.3 风险与未知

1. **无法确认（起点已重叠）**：胶囊起点与目标已穿插时，`sweepCapsule` 是否报告命中、`distance` 是否为 0、法线是否可用，官方未写。设计稿“起点已重叠按命中距离 0 处理”是自写口径，须实测引擎实际返回后决定是否需自写重叠检测兜底。
2. **风险（自身碰撞体命中）**：主角自身碰撞体/角色控制器形状是否会被自己的扫掠命中，须靠 `mask` 分组隔离并实测；分组矩阵只用于初始化（3.8 API 页 `collisionMatrix` 说明），运行时改组的代价与时机未核。
3. **风险（地面误命中）**：爆发扫掠须排除地面层（设计已定），但坡面/台阶边缘与目标层同层时靠 mask 区分不了，场景分层规范须在原型前定死。
4. **风险（薄目标穿透）**：扫掠是连续检测，理论上不漏薄箱；但 Dynamic 箱自身高速运动（被撞飞后）靠 CCD（限制见 4.3 第 6 条），两者不要混为一谈。
5. **无法确认**：扫掠在各后端（Bullet/cannon/builtin）的支持完整度差异，官方扫掠页未按后端列表；Bullet 下可用性靠原型实测确认，不得预设。

---

## 7. E：微信小游戏多点触摸 / 暂停 / 性能 / 包体

### 7.1 多点触摸

**已确认-文档**（微信侧）：`wx.onTouchStart / onTouchMove / onTouchEnd / onTouchCancel` 监听触摸；回调含 `touches`（当前全部触点）、`changedTouches`（触发本次事件的触点）、`timeStamp`；触点对象含唯一标识 `identifier`，一次触摸全程不变。依据：微信官方文档 <https://developers.weixin.qq.com/minigame/dev/api/device/touch-event/wx.onTouchStart.html> 与交互指南 <https://developers.weixin.qq.com/minigame/dev/guide/base-ability/interaction.html>。

**已确认-文档**（Cocos 侧）：节点触摸事件 `Node.EventType.TOUCH_START/MOVE/END/CANCEL`，全局输入 `input.on(Input.EventType.TOUCH_START, ...)`；`EventTouch.getID()` 返回触点 ID 用于多点跟踪，`getUILocation()` / `getUIDelta()` 给 UI 坐标。`EventTouch.MAX_TOUCHES = 5`（检索到的为 3.3 API 页，3.8.6 数值**无法确认**，但 D1 需同时跟踪摇杆+3 按钮至多 4 触点，量级在限内）。

**理论未实测**：左摇杆 + 右三按钮的触点归属（按 ID 绑定唯一控件、后按下不抢占、取消/失焦全清）是自写状态机，平台与引擎都提供 ID 跟踪，无平台障碍。真正风险在 UI 命中区域重叠与事件冒泡顺序，属原型实测项。

### 7.2 暂停 / 前后台

**已确认-文档**（微信侧）：`wx.onHide`（隐藏到后台）、`wx.onShow`（回到前台）及对应 `wx.offHide / wx.offShow`。依据：微信官方 API 索引 <https://developers.weixin.qq.com/minigame/dev/api/>。

**已确认-文档**（Cocos 侧）：`game.on(Game.EVENT_HIDE / Game.EVENT_SHOW / Game.EVENT_PAUSE / Game.EVENT_RESUME, ...)`；`game.pause()` 暂停主循环（逻辑、渲染、事件分发、音频），但官方注明事件分发暂停**不含 Web 与小游戏平台**；`game.resume()` 恢复。依据：3.8 API 页 <https://docs.cocos.com/creator/3.8/api/en/class/Game>。

**理论未实测**：设计稿暂停口径（停累加、清累加器与全部输入、恢复首帧 dt 按 0、暂停期不结算不积气冷却不流逝）可由 `EVENT_HIDE` + `PhysicsSystem.resetAccumulator(0)` + 输入清理自写实现；不要只依赖 `game.pause()`，因小游戏平台输入分发不随之停，残留触点风险仍在。

**风险**：切后台时 `TOUCH_CANCEL` 是否必达、回前台后摇杆触点是否残留、微信开发者工具与真机行为是否一致，均须真机实测；设计稿 A-19 断言覆盖此项。

### 7.3 性能

**已确认-文档**：官方定性结论只有两条——小游戏平台用 Bullet 性能最佳（选型页）；微信构建可选 Bullet 的 `js` / `wasm` 模式，wasm 要求微信 v7.0.17+、开发者工具调试基础库 v2.12.0+；微信分离引擎插件只支持 js 模式（微信发布页，检索到 3.7 版）<https://docs.cocos.com/creator/3.7/manual/zh/editor/publish/publish-wechatgame.html>。

**无法确认**：以下全部无官方量化、必须实测——Bullet 在中低端安卓真机的单步求解耗时、Dynamic 物体数量上限、毛绒材质+透明渲染+阴影的帧率、Draw Call 预算（项目目标 60 为自定目标非官方限制）、发热与降频。D1 灰盒只测基线，不得外推正式关卡结论。

**风险**：wasm 与 js 模式是性能与包体的直接交换——wasm 理论更快但代码包更大（见 7.4），且分离引擎插件与 wasm 互斥。选型须在真机帧率与主包体积两组实测数据齐了之后定，不得先定。

### 7.4 包体

**已确认-文档**：微信小游戏包体限制（Cocos 3.8 小游戏分包页转述微信官方口径）——主包不超过 4M、整个小游戏所有分包不超过 30M。依据：<https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/subpackage.html>。单个独立分包不超过 4M 为项目既有基准口径（`D1-TECH-DESIGN.md` 第十五章）；Cocos 分包页对“单个分包”措辞为不限制大小，两处口径差异源于普通分包与独立分包之分，正式分包方案须以微信官方分包文档原文再核一遍，属**无法确认**的细节项。

**已确认-文档**：主包 4M 包含全部代码与资源，超限资源走分包或远程服务器；初始场景可构建为本地 bundle（`start-scene`）加速首场景加载；Bullet 物理代码可通过分包配置移出主包以缓解压力（微信发布页给了 ammo 文件分包示例）。

**理论未实测**：对 D1 的直接含义——Bullet 模块（约 0.7–1.5MB 量级，口径见第 2 章）+ 引擎框架 + 首场景资源要在 4M 主包内共存，地面家族与石柱等大资源走分包已是既定方向；原型阶段就应做一次空场景+物理的微信构建量主包体积，拿到真实基线再谈资源预算。项目目标主包 3.5MB 为自定目标，非官方限制。

---

## 8. 原型前清单（按风险顺序）

顺序原则：先探“推翻全局”的未知数，再探“局部可调”的参数。每项给出通过判据与停损条件；任一项停损触发即停下报告送审，不得静默换方案。

| 序 | 事项 | 为什么排这里 | 通过判据 | 停损条件 |
|---|---|---|---|---|
| 1 | 定物理后端为 Bullet 并记录工程配置（功能裁剪截图/配置导出） | A/B/C/D/E 全部实测口径的地基 | 配置可复现、版本 3.8.6 记录在案 | 后端无法选 Bullet 或与既有工程冲突 |
| 2 | 空场景+Bullet 微信构建，量主包体积（js 与 wasm 两模式各一次） | 包体是硬上限，超了后面全白做 | 主包体积有原始数据且留有首场景预算 | 空场景主包已逼近 4M 且分包手段无效 |
| 3 | 手动步进探针：`autoSimulation=false` 后 `step()` 两种传参的实际步进次数、回调时机、`syncSceneToPhysics` 必要性 | C 项三个未知数，错了账本全错且症状隐蔽 | 步进次数可数、回调时机有日志证据 | 无法做到恰好每固定步步进一次 |
| 4 | 碰撞事件组合矩阵：运动学主角×静态/Dynamic、CharacterController×各类型，逐组合记录 `onCollisionEnter` 有无 | 顶撞边沿依赖它，官方口径自相矛盾 | 组合表完整、与设计假设逐项对照 | 关键组合无事件且自写接触收集也无法补齐 |
| 5 | A 项同场对比：CharacterController 与自写 Motor 同一灰盒（平地/30°/50°坡/0.35m 与 0.60m 台阶/贴地抖动） | 选型证据，决定后续全部代码形态 | 两方案数据齐全、优缺点有实测依据 | 两方案都达不到贴地/台阶判据 |
| 6 | B 项推箱：持续推挤速度曲线、顶撞冲量、抵墙挤压穿透、休眠唤醒、CCD 配置 | 核心玩法手感与假碰撞红线 | 木箱位移/速度原始数据连续、无坐标瞬移 | 穿透超皮肤宽且滑动规则压不住 |
| 7 | D 项扫掠：多目标排序、去重、第 4 目标截断、起点重叠、自身命中、薄箱高速 | 爆发完整性是 D1 核心风险 | A-11/A-12 类断言在 Creator 中成立 | 起点重叠无命中且无兜底检测 |
| 8 | 输入与暂停：四触点同时操作、取消/切后台/恢复无残留（A-02/A-19） | 真机行为与编辑器不同，晚测晚爆 | 微信开发者工具+真机各一轮记录 | 恢复后残留输入无法清除 |
| 9 | 性能基线：灰盒帧率、固定步耗时、Draw Call（编辑器/开发者工具/真机分开记） | 只测基线不外推，但基线缺失则预算无据 | 三环境数据分开记录、注明机型 | 灰盒已达不到目标帧率且原因不明 |

## 9. 替代方案与代价

| 若原方案受阻 | 替代 | 代价 |
|---|---|---|
| CharacterController 黑盒不可控（截断/推箱对不齐账本） | 全自写 Motor + `sweepCapsule` | 坡面/台阶/贴地全自写自测，开发量上升；换来全可断言 |
| 自写 Motor 贴地抖动压不住 | 退回 CharacterController 做位移层，账本层不变（靠接口隔离） | 接受后端锁定与黑盒滑动，爆发改子步多次 `move()` |
| Bullet 主包体积超限 | 物理代码分包 / 远程包 / 分离引擎插件（仅 js 模式） | 首包加载链变长；分离引擎与 wasm 互斥，性能须重测 |
| wasm 真机兼容或体积问题 | 切 js 模式 | 求解性能下降，Dynamic 数量预算收紧 |
| 手动步进语义无法精确控制 | 退回 `autoSimulation=true` + `fixedTimeStep=1/60` + `maxSubSteps`，逻辑固定步与物理步解耦、回调入队下一逻辑步读 | 物理与逻辑步序对齐变弱，断言容差放宽，须重新送审（设计稿明令不得静默改回） |
| 碰撞回调组合不全 | 自写接触收集（扫掠/重叠检测）为边沿主判据，引擎回调只作辅助 | 每步多一次查询开销；接触定义全自担 |
| Dynamic 箱求解不稳（翻滚/穿透/休眠吞冲量） | 箱子改运动学+自写位移积分（伪物理） | 违背“真实受力”证据要求，属产品级变更，须 ChatGPT 裁决+用户批准，不得自行降级 |
| 真机性能不达标 | 降 Dynamic 数量、CCD 只给高速物、阴影/透明分级 | 玩法密度与画面品质让步，须产品裁决 |

## 10. 无法确认汇总（不得在后续文档中写成已确认）

1. Creator 3.8 与 3.8.6 的物理细节差异。
2. ammo.js 在 3.8.6 微信构建中的实际体积（js/wasm/fallback 三模式各自数值）。
3. `PhysicsSystem.step()` 两种传参的累加器语义；手动步进后碰撞回调的触发时机；`syncSceneToPhysics()` 的必要调用点。
4. 运动学/CharacterController 与静态、Dynamic 之间碰撞事件的完整组合表。
5. CharacterController `move()` 对 Dynamic 刚体的推挤与唤醒表现；浮台承载语义。
6. `sweepCapsule` 起点已重叠时的返回；结果顺序是否稳定；各后端支持完整度。
7. 速度读取接口（`getLinearVelocity` 类）在 3.8.6 的实际名称与签名；物理材质合成规则。
8. 物理插值支持情况；30/120Hz 设备下 Dynamic 物体抖动程度。
9. `EventTouch.MAX_TOUCHES` 在 3.8.6 的数值；切后台 `TOUCH_CANCEL` 是否必达。
10. 单个普通分包与独立分包的微信官方原文口径（须查微信分包文档原文）。
11. 一切性能量化：单步求解耗时、Dynamic 上限、真机帧率与发热。

## 11. 依据链接清单

Cocos 官方（3.8 优先，版本不符处已标注）：

- 角色控制器（3.8 手册）：<https://docs.cocos.com/creator/3.8/manual/en/physics/character-controller/index.html>
- CapsuleCharacterController API（3.8）：<https://docs.cocos.com/creator/3.8/api/zh/class/physics.CapsuleCharacterController>
- PhysicsSystem API（3.8）：<https://docs.cocos.com/creator/3.8/api/zh/class/physics.PhysicsSystem>
- RigidBody API（3.8）：<https://docs.cocos.com/creator/3.8/api/en/class/physics.RigidBody?id=linearDamping>
- Collider API（3.8）：<https://docs.cocos.com/creator/3.8/api/zh/class/physics.Collider>
- ICollisionEvent API（3.8）：<https://docs.cocos.com/creator/3.8/api/zh/interface/physics.ICollisionEvent>
- Game API（3.8）：<https://docs.cocos.com/creator/3.8/api/en/class/Game>
- 小游戏分包（3.8 手册）：<https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/subpackage.html>
- 几何扫掠（4.0 手册，明写自 v3.8 支持）：<https://docs.cocos.com/creator/4.0/manual/en/physics/physics-sweep.html>
- 物理事件（4.0 手册）：<https://docs.cocos.com/creator/4.0/manual/en/physics/physics-event.html>
- CCD（4.0 手册）：<https://docs.cocos.com/creator/4.0/manual/en/physics/physics-ccd.html>
- 物理引擎选型（3.4 手册）：<https://docs.cocos.com/creator/3.4/manual/en/physics/physics-engine.html>
- 发布到微信小游戏（3.7 手册）：<https://docs.cocos.com/creator/3.7/manual/zh/editor/publish/publish-wechatgame.html>

微信官方：

- wx.onTouchStart：<https://developers.weixin.qq.com/minigame/dev/api/device/touch-event/wx.onTouchStart.html>
- 游戏交互指南：<https://developers.weixin.qq.com/minigame/dev/guide/base-ability/interaction.html>
- 小游戏 API 索引（含 wx.onHide / wx.onShow）：<https://developers.weixin.qq.com/minigame/dev/api/>

项目内依据：`D1-TECH-DESIGN.md`（规则与夹具数值）、`D1-AE-EVIDENCE.md`（既有证据等级与未验证清单）。本报告与两者的关系：只补“官方 API 是否支撑设计”的可行性层，不改设计规则，不提升任何既有证据等级。

## 12. 交付说明

- 本报告为文档核查结论，**A–E 全部未实测**；Creator 预览、微信开发者工具、真机证据均为零。
- 下一步按第 8 章顺序进入隔离原型探针，探针结果回填本报告“无法确认”清单后，再做 A 项选型送审。
- 本文件未推送，等待审核批准。
