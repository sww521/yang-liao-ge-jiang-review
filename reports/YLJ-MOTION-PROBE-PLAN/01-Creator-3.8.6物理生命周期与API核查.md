# 01 · Creator 3.8.6 物理生命周期与 API 核查（R1）

证据标签：[Creator 3.8.6源码事实]（cocos-engine tag v3.8.6）/ [官方API事实] / [项目源码事实] / [研究解释] / [待Creator验证] / [待验证假设]。其他版本行为不作 3.8.6 事实。

## 源码依据索引
| 事实 | 文件 | 函数/位置 |
|---|---|---|
| 默认 autoSimulation=true、fixedTimeStep=1/60、maxSubSteps=1、gravity=(0,-10,0)；setter 只写标志 | `cocos/physics/framework/physics-system.ts` | PhysicsSystem 字段与 autoSimulation setter |
| 自动模拟顺序 syncSceneToPhysics→step→emitEvents→syncAfterEvents，外围 BEFORE/AFTER_PHYSICS、accumulator、固定步长/最大子步控制 | 同上 | `postUpdate(deltaTime)` |
| 公开 step 只转发 physicsWorld.step，不含 sync/emit | 同上 | `step(fixedTimeStep, deltaTime?, maxSubSteps?)` |
| Bullet 参数映射（R1-01） | `cocos/physics/bullet/bullet-world.ts` | `step(deltaTime, timeSinceLastCalled?, maxSubStep=0)` |
| syncAfterEvents 仅条件式再调 syncSceneToPhysics，非 Bullet→Node 回写 | 同上 | `syncAfterEvents()` |
| 夹具调用顺序与参数 | 项目 `FixtureMain.ts` | onLoad / 每步 step→recordRow |

## R1-01 参数映射（纠正）
[Creator 3.8.6源码事实] `PhysicsSystem.step(fixedTimeStep, deltaTime?, maxSubSteps?)` 转发 `physicsWorld.step()`；Bullet `step(deltaTime, timeSinceLastCalled?, maxSubStep=0)` 实际调用 `bt.DynamicsWorld_stepSimulation(world, timeSinceLastCalled, maxSubStep, deltaTime)`，未传 timeSinceLastCalled 时默认等于 deltaTime。
夹具 `ps.step(1/60)`：deltaTime=1/60、timeSinceLastCalled=1/60、maxSubStep=0（实际默认值），底层为 **`stepSimulation(world, 1/60, 0, 1/60)`**，第二/第三参数不得写反。适用范围：3.8.6 Bullet 后端此重载路径；其他后端/版本不自动适用。
[待验证假设] maxSubStep=0 是否造成零位移未证实，不得仅凭映射认定根因；须 MANUAL-3 带参对照实测（02）。Bullet 内部是否积分、内部位置、节点回写阶段均为[待Creator验证]。

## 自动管线与同步
[Creator 3.8.6源码事实] postUpdate 自动顺序见上表；autoSimulation=false 时 postUpdate 不执行该管线（enable=false 时仅 syncSceneToPhysics）。syncSceneToPhysics、emitEvents 为公开方法；syncAfterEvents 未在 PhysicsSystem 层公开，且非回写。节点回写路径 TS 层未见，[待Creator验证]，不得凭其他 AI/版本说法认定。
[官方API事实] 3.4 手册称 lateUpdate 后同步到物理世界、模拟、同步回场景（版本差异注意），与 postUpdate 顺序方向一致，不替代 3.8.6 源码。

## 项目事实
[项目源码事实] FixtureMain onLoad：autoSimulation=false、fixedTimeStep=1/60、maxSubSteps=8（手动未传参，此设置对手动不生效）；每步写速度/力→ps.step(1/60)→立即 recordRow 读 char.worldPosition，无 sync/emit、无 T2 读取；角色运行时 CapsuleCollider+RigidBody（DYNAMIC、mass=5、angularFactor=0、allowSleep=false）。E3：速度写入且变化、节点 174 轮不变。速度变化不能证明积分发生（getLinearVelocity 读缓存或 Bullet 状态[待Creator验证]）。
