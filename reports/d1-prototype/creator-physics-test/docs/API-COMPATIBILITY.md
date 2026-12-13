# Creator 3.8.6 API 兼容性核查（D1-PROTOTYPE-13）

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
| fixedTimeStep | PhysicsSystem.instance.fixedTimeStep 存在 | CONFIRMED（存在） | 官方文档示例；手动 step/emitEvents 时序 UNVERIFIED，本工程不手动步进，只用引擎默认步进 + update 观察 |
| 碰撞事件 | Collider onCollisionEnter/Stay/Exit | INFERRED | 派发时机（步前/步后）UNVERIFIED，脚本记录 step 号与位置待实测 |
| primitives.createBox/createCapsule | 运行时建网格 | INFERRED | 若 3.8.6 签名不同，编辑器会报错，回传日志后修正，不猜 |
| Material builtin-standard / mainColor | 运行时材质 | INFERRED | 同上，报错回传 |
| ERigidBodyType 枚举名 | DYNAMIC/KINEMATIC/STATIC | INFERRED | 若枚举导出名不同，编辑器报错回传 |

## 尚未确认（须 Windows Creator 验证）
- Bullet 在本工程的实际启用状态、胶囊与地面/斜坡接触稳定性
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
