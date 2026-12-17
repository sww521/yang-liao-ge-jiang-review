# 01 · Creator 3.8.6 物理生命周期与 API 核查

证据分级：A 官方文档 / B 3.8.6 引擎源码（cocos-engine tag v3.8.6）/ C 本项目源码事实 / D 待实测假设。

## 已核实（B，`cocos/physics/framework/physics-system.ts`）

- `PhysicsSystem.instance` 单例；`_autoSimulation=true`、`_fixedTimeStep=1/60`、`_maxSubSteps=1`、`_gravity=(0,-10,0)` 为默认值；`autoSimulation` setter 只写标志位，无其他副作用。
- 自动模拟在 `postUpdate(deltaTime)`：`autoSimulation=true` 时累加器循环，每子步依次 `physicsWorld.syncSceneToPhysics()` → `physicsWorld.step(fixedTimeStep)` → `emitEvents()` → `syncAfterEvents()`，并 emit BEFORE/AFTER_PHYSICS。`autoSimulation=false` 时 postUpdate 什么都不做（enable=false 时仅 syncSceneToPhysics）。
- 公开 `PhysicsSystem.step(fixedTimeStep, deltaTime?, maxSubSteps?)` **只转发** `physicsWorld.step(...)`，不做 syncSceneToPhysics、不 emitEvents、不 syncAfterEvents。手动步进 ≠ 完整物理帧，这是源码事实，不是推测。
- `syncSceneToPhysics()`、`emitEvents()` 均为公开方法；`syncAfterEvents` 未在 PhysicsSystem 层公开（仅 physicsWorld 内部），且 Bullet 实现（`bullet-world.ts`）中它只是条件式再调 syncSceneToPhysics，**不是** Bullet→Node 回写。节点回写路径（motion state 回调等）在 TS 层未见，属 D，须探针实测，不得凭 Gemini 或其他版本说法认定。
- Bullet `world.step(deltaTime, timeSinceLastCalled?, maxSubStep=0)`：未传 timeSinceLastCalled 时取 deltaTime；调用 `bt.DynamicsWorld_stepSimulation(world, timeSinceLastCalled, maxSubStep, deltaTime)`。夹具 `ps.step(1/60)` 即 stepSimulation(1/60, 0, 1/60)；maxSubSteps=0 在 Bullet 语义下是否执行单步积分，TS 源码不能证明，属 D，探针须验证（P2/P4 与带参调用对照，见 02）。
- 官方文档（A，3.4 手册 physics 页，版本差异须注意）：所有组件 lateUpdate 后引擎把物理节点同步到物理世界、驱动模拟、再把结果同步回场景节点。与 B 的 postUpdate 顺序一致。

## 本项目事实（C，FixtureMain.ts）

- onLoad：`autoSimulation=false`、`fixedTimeStep=1/60`、`maxSubSteps=8`（手动 step 未传 maxSubSteps，此设置对手动调用不生效，源码可证）。
- 每物理步：架构写速度/力 → `ps.step(FIXED.fixedTimeStep)` → 立即 `recordRow()` 读 `char.worldPosition`。无 syncSceneToPhysics、无 emitEvents、无 postUpdate 后读取。
- 角色运行时创建 CapsuleCollider+RigidBody（DYNAMIC、mass=5、angularFactor=0、allowSleep=false）。
- E3 实测：速度被写入且变化（B 的 |vy| 累积约 5269.5），节点位置 174 轮不变；ApiProbe 证实 step 为 function、autoSimulation=false、fixedTimeStep≈1/60。

## 待实测（D）

stepSimulation(maxSubSteps=0) 是否真积分；Bullet 内部位置是否变化；节点回写发生在哪个阶段；运行时刚体注册时机；`getLinearVelocity()` 读到的是组件缓存还是 Bullet 状态（速度变化不能证明积分发生）。
