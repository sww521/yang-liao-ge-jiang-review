# Creator 3.8.6 API 兼容性核查（D1-PROTOTYPE-14）

证据分级：CONFIRMED=3.8 系官方文档明确；INFERRED=由文档推导未运行；
UNVERIFIED=无充分依据；BLOCKED=本机无 Creator 无法运行；TESTED=真实运行（本轮为 0）。

## 已核查
| 项 | 结论 | 级别 | 依据/说明 |
|---|---|---|---|
| 工程结构 | package.json + assets 为工程标识；settings 存项目设置 | CONFIRMED | 官方 Project Structure 文档（版本页差异需编辑器确认） |
| 物理后端 | 默认 Bullet(ammo.js)；可在项目设置功能裁剪切换 Bullet/cannon/PhysX/builtin；builtin 只有碰撞检测 | CONFIRMED | 官方 Physics Engines 文档；本工程须在编辑器确认选 Bullet |
| RigidBody 类型 | DYNAMIC / KINEMATIC / STATIC | CONFIRMED | 官方 RigidBody 文档 |
| RigidBody API | applyForce/applyImpulse(impulse, relativePoint?)/setLinearVelocity/setAngularVelocity/getLinearVelocity/useGravity/mass/linearDamping | CONFIRMED（存在）/ UNVERIFIED（3.8.6 实际行为） | 官方文档；签名细节以编辑器类型提示为准 |
| CapsuleCollider | radius / cylinderHeight / center / direction；cannon 不支持胶囊 | CONFIRMED | 官方 Collider 文档 |
| BoxCollider | size / center | CONFIRMED | 官方 Collider 文档 |
| sweepCapsule | **自 v3.8 起支持**；sweepCapsule(worldRay, radius, height, orientation, mask, maxDistance, queryTrigger) 返回全部命中，sweepCapsuleClosest 返回最近；命中返回 true；结果存 PhysicsSystem.instance.sweepCastResults / sweepCastClosestResult，下一次查询后旧结果可能失效，须立即拷贝 | CONFIRMED（3.8 文档） | 官方 Geometry Cast Detection 文档。注意：旧适配层写的 sweepTestResults 与三参调用是错的，本工程已按此签名写 |
| PhysicsRayResult | 含 hitPoint / distance / collider / hitNormal；distance 是否等于胶囊中心行程未明 | CONFIRMED（字段）/ UNVERIFIED（distance 语义） | 脚本同时记录 raw distance 与投影 computedTravel 待实测核对 |
| fixedTimeStep / maxSubSteps | 每步固定时长 / 每帧最大子步数；默认 1/60、1（配置文档） | CONFIRMED（3.8 API+配置文档） | 本工程设 1/60 与 4 并读回日志 |
| autoSimulation | 是否自动模拟 | CONFIRMED（3.8 API） | 本工程设 false 改手动步进；设后是否立即生效 UNVERIFIED，日志读回 |
| PhysicsSystem.update 时机 | 在所有组件 update 与 lateUpdate 之间调用 | CONFIRMED（3.8 API） | 故组件 update() 计数 ≠ 物理步数，旧版问题根源 |
| step(fixedTimeStep, deltaTime, maxSubSteps) | 执行物理世界模拟步进 | CONFIRMED（签名存在）/ UNVERIFIED（内部累加与同步细节） | 本工程每模拟步调用 step(FIXED,FIXED,1) 求恰一步，待实测验证 |
| syncSceneToPhysics / emitEvents / resetAccumulator | 同步场景变化到物理 / 触发 trigger 与 collision 事件 / 重置累加器 | CONFIRMED（存在）/ UNVERIFIED（与 step 的确切先后语义） | 本工程顺序 sync→step→emitEvents，事件带 seq+simStep 日志待实测核对 |
| Kinematic 移动 | 通过 Transform（位置/旋转）控制运动，摩擦带动接触刚体 | CONFIRMED（官方 RigidBody 文档） | setPosition 增量≠已验证物理速度，实测位移单独记录 |
| 碰撞事件 | Collider onCollisionEnter/Stay/Exit | INFERRED | 派发时机（步前/步后）UNVERIFIED，脚本记录 step 号与位置待实测 |
| Material builtin-standard / mainColor | 运行时材质 | INFERRED | 同上，报错回传 |
| ERigidBodyType 枚举名 | DYNAMIC/KINEMATIC/STATIC | INFERRED | 若枚举导出名不同，编辑器报错回传 |

## 尚未确认（须 Windows Creator 验证）
- Bullet 在本工程的实际启用状态、胶囊与地面/斜坡接触稳定性
- 手动步进 step(FIXED,FIXED,1) 是否恰好一步、sync/emitEvents 顺序、事件派发时机
- setLinearVelocity 电机在坡面/碰撞后的速度表现、是否抖动穿透
- Kinematic 平台承载与事件顺序、求解前不可拦截的实际表现
- sweepCapsule 在 Bullet 后端的结果完整性、排序、distance 语义
- Dynamic 木箱冲量到位移的实际量级（2kg/8kg）
- 微信小游戏构建包体与真机表现（本轮不做）

## 替代方案
- 若 sweepCapsule 在 3.8.6 Bullet 下不可用：脚本自动降级解析 AABB 探针，
  结果标 UNVERIFIED；正式方案候选为分段 raycastClosest + 自算行程，待裁决。
- 若 Dynamic 电机不稳：候选 Kinematic 角色 + 脚本碰撞响应，代价是木箱
  互动改脚本推力、物理真实性下降，待实测后裁决，不预先宣布。


## 2026-12-14 Windows Creator 3.8.6 首次实跑修复

- 实跑日志确认：Bullet 切换成功，PhysicsSystem/step/syncSceneToPhysics/emitEvents/sweepCapsule 均存在，fixedTimeStep/maxSubSteps/autoSimulation 配置回读正确。
- 唯一启动错误：旧 box/capsule primitive 调用不存在（TypeError）。已改为官方 3.8 路径 `utils.MeshUtils.createMesh(IGeometry)`，Box/Capsule 几何数据在脚本内显式构建（positions/normals/uvs/indices/minPos/maxPos），运行时回退 `utils.createMesh` 并在 ENV 日志打印两者 typeof，缺失时 BLOCKED 不静默。
- 全面复查其余 cc API：Material.initialize({effectName:'builtin-standard'})/setProperty('mainColor')、MeshRenderer.setMaterial、Box/CapsuleCollider、RigidBody applyImpulse/get/setLinearVelocity、collider onCollisionEnter/Stay/Exit、geometry.Ray、sweepCapsule/sweepCastResults、Camera/DirectionalLight/Label 均为 3.8 官方 API；Canvas 不再重复手动添加 UITransform（Canvas 自动添加）。
- A-E 测试内容、阈值、统计、日志未删减。Node 测试仅逻辑，Creator/Bullet 判定仍以 Windows 实跑日志为准。

## 2026-12-14 第二轮实跑 A-motor 修复
- 实跑：Bullet 切换成功，A FAIL（羊 y 持续下坠至 -50），B/C/D/E PASS，固定步统计一致。
- 根因：`col.size.set(...)` 原地修改 Vec3 绕过 BoxCollider.size setter，未执行 updateSize()，全部 Box 形状为默认 1×1×1。修复为 `col.size = new Vec3(size.x,size.y,size.z)`，BUILD 日志回读每个 collider 尺寸并标 match。
- D 平台与 E 薄目标上一轮 PASS 在错误尺寸下取得，修复后必须全量重跑重新验证。
