# Creator/Bullet API 能力核查与未验证清单

静态阶段只能登记「代码将如何核查」，不能证明引擎行为。
`fixture/ApiProbe.ts` 在 E3 启动时打印下列能力，全部 UNVERIFIED：

| 能力 | 夹具用法 | 状态 |
|---|---|---|
| PhysicsSystem.step 手动步进 | autoSimulation=false 后逐物理步调用 | UNVERIFIED：与自动模拟等价性、Bullet 子步语义待 E3 |
| raycastClosest grounded | 同灰盒口径（法线 y>0.6） | 灰盒 E3 已用；本工程未跑，UNVERIFIED |
| RigidBody.applyForce | B 每物理步施力 | UNVERIFIED：力累积/清零时序待 E3 |
| Kinematic setLinearVelocity 驱动 | 平台梯形轨迹速度驱动，禁瞬移 | UNVERIFIED：Bullet 是否 honoured、承载摩擦待 E3；setKinematicTarget 是否存在由探针打印 |
| 碰撞回调接触信息 | 只记接触对象名 | 穿透深度不依赖回调，几何法为主（方案 03）；回调深度能力 UNVERIFIED |
| game.frameRate | T10 目标帧率 30/60/120 | UNVERIFIED：实际 FPS 以 Recorder 实测为准 |
| sys.localStorage 导出 | 每轮 JSONL 落盘 | UNVERIFIED：容量/编辑器预览可用性待 E3，Console 为兜底 |

## 未验证事项（不得写 PASS）
1. 全部 T1–T10 物理行为、A 冲量存活分布、B/C 曲线与公平性实测。
2. 动态箱推撞、平台承载、撞墙穿透数值（几何法公式已 E2，引擎侧未测）。
3. 场景在 Creator 3.8.6 的导入/编译（meta imported=false 强制导入编译，
   沿用既有教训；本机无 Creator，未导入验证）。
4. HUD/相机观察效果、队列总时长、localStorage 容量。
5. A/B/C 胜负与正式参数：本任务不判定、不确定。

R1 未验证追加：45°斜墙 Bullet 接触、竖直 Kinematic 平台承载、localStorage 容量、game.frameRate 实际效果、手动步进等价性——全部 UNVERIFIED，E3 核实。
