# D1 隔离原型技术复核（离线准备）

基准：Review 仓库 Commit `20b7eb7476812ebcdf6879f9ca473b86fcd99438`（ZIP 交付提交）；
验证工程 `creator-physics-test.zip` 30825 字节，SHA256
`829334fe4f57ff0b01f9ef8f875cb873b08df98b261831c55368a1b8eac1c1f5`。
范围：只复核 D1 隔离原型与 creator-physics-test；未进入正式工程、v1.1.4、旧沙盒，
未改 D1 冻结产品规则（左摇杆+右三键、顶撞接触自动、犟住按钮+摇杆方向、
爆发满100耗100不返气、650ms 全局冷却、Q12 8/0/7.5、Reset 保留犟气/Q12/冷却/账本）。

状态口径：VERIFIED=有可核验真实证据；CODE-REVIEWED=仅代码审查；
NODE-TESTED=仅 Node 逻辑测试；UNVERIFIED=尚未真实验证；BLOCKED=环境/授权受限。
本机 Linux 无 Creator 3.8.6（官方无 Linux 版），Creator/Bullet/Motor/真实羊运动
全部 UNVERIFIED/BLOCKED，Node 结果不得冒充 Creator 实测。

## 本轮 Node 重跑记录（NODE-TESTED，仅限 Node 逻辑；未附完整原始终端输出，不写成独立核验完成）
- `node d1-test.mjs`：pass=90 fail=0，EXIT=0。
- `node creator-physics-test/tests/stats-check-test.mjs`：pass=7 fail=0，EXIT=0
  （统计边界：正常余量/剩一整步/剩多整步/浮点边界/计数不一致 WARNING/
  abandoned>dropped WARNING/NaN WARNING）。
- 文件规模：d1-core.ts 278 行、D1CreatorAdapter.ts 181 行、
  PhysicsTestScene.ts 687 行、DiagLog.ts 27 行、StatsCheck.ts 70 行。

## 1. 羊真实物理运动控制
- 方案（CODE-REVIEWED）：Dynamic 胶囊刚体，电机以 setLinearVelocity 写水平速度、
  保留物理 vy；setPosition 只用于复位，避免与物理双驱动。空中有限修正
  （候选 10m/s²、上限 6m/s），无输入保留惯性、不能瞬间反向。
- 逻辑层（NODE-TESTED）：Move/Idle/Burst/Recover/Brace/Airborne 状态速度清理、
  跳跃保留水平速度、落地清速、Recover 衰减、Brace 清速，90 项内覆盖。
- 未验证（UNVERIFIED）：Bullet 下胶囊摩擦/坡面滑移/台阶、转向手感、跳跃高度距离、
  斜俯视落点判定。A 测试即为此设：平地 4m/s 驱动 120 步+停 60 步，
  再从坡脚实际驱动上 20° 坡、过顶、下坡，记录各区位置速度与 vy 跳变。

## 2. 固定时间步与物理更新时序
- 方案（CODE-REVIEWED）：autoSimulation=false，组件自持累加器；渲染帧只喂时间，
  每满 FIXED=1/60 执行恰一步，顺序 pre-step 逻辑→syncSceneToPhysics→
  step(FIXED,FIXED,1)→emitEvents→post-step 采样；每帧最多 4 子步，
  超出与 dt>0.25s 截断部分计入 droppedTime；done 时未执行整步记 abandonedTime。
- 统计一致性（NODE-TESTED）：StatsCheck 核对 finite、simTime=simStep×FIXED、
  step/sync/emit 计数、dropped>=abandoned>=0、abandoned 整 FIXED 倍数、
  余量 [0,FIXED)、序号 sync<step<emit；任一不成立输出 DIAGNOSTIC WARNING。
- 未验证（UNVERIFIED）：step 内部累加/同步/事件派发确切语义、碰撞事件相对
  emitEvents 的真实顺序、掉帧时 Bullet 行为。日志带全局 seq+simStep 待实测核对。

## 3. Brace 外力抵抗
- 方案（CODE-REVIEWED）：脚本主动外力（机关/环境触发器）在施加前判定抵抗方向，
  只施加一次；正确方向 scale 候选 0.2、方向阈值 cos<=-0.5 候选，均待标定，
  不得宣布最终产品规则。Brace 须按住右按钮+左摇杆方向；Brace 中禁跳，
  顶撞进 Recover 后须松开重按。
- 判定（CODE-REVIEWED）：B 测试五情形（不按/正确/反向/垂直/无方向）以实测
  Δv 为准，scale 返回值仅辅助；期望 Δvx=scale×2，容差 max(0.25, 期望×35%)。
- 逻辑层（NODE-TESTED）：正确方向位移显著小于错误/垂直/无输入、非 Brace 不抵抗、
  外力反向判定翻转、step extImpulse 入口。
- 未验证（UNVERIFIED）：真实刚体碰撞（敌人、Dynamic 木箱、Kinematic 平台）
  由 Bullet 求解，onCollisionEnter 非求解前拦截点；已发生冲量不得交 Core
  重复施加，逻辑位移与 Bullet 位移不得同时推动同一角色。敌人 A/B/C 方案未定。

## 4. Dynamic 木箱真实碰撞
- 方案（CODE-REVIEWED）：纯碰撞轮 Dynamic 羊驱动撞 Dynamic 箱（2kg/8kg 各一轮），
  无距离探针、无脚本冲量；脚本冲量另设独立轮（羊远离、单次 applyImpulse 6，
  实测 Δv 对 6/mass）。两模式不混，避免与 Bullet 接触冲量叠加。
- 接触回合（CODE-REVIEWED）：逐箱记录 firstEnter→firstExit→secondEnter 的 simStep，
  PASS 候选须位移>0.1 且完整有序回合成立；缺 exit 或第二次 enter 直接 FAIL。
- 逻辑层（NODE-TESTED）：Q12 收益 8/0/7.5、650ms 冷却门控、账本去重与
  LEDGER_EPISODE 拒绝、爆发不返气。
- 未验证（UNVERIFIED）：Bullet 真实推箱速度匹配、持续接触抖动、箱子堆叠与
  连锁、质量比手感。木箱最终方案与敌人方案联合待裁决。

## 5. Kinematic 平台接触与承载
- 方案（CODE-REVIEWED）：官方 Transform 控制法，每模拟步 setPosition 增量
  1.2×FIXED，静置 30 步后移动 180 步（位移≈3.6）；记录平台实测位移/换算速度、
  羊位置速度、相对位置三向、接触 enter/stay/exit 与事件顺序。
- 防假 PASS（CODE-REVIEWED）：平台车道下方挖坑（x -2..5.5、z -5..-3 无地面），
  未承载的羊掉坑 y<0；PASS 候选须平台移动+接触 enter>=1+移动期>=80% 步在
  有效区+结束三向仍在平台上+未掉坑。平台移动成功不等于承载成功。
- 未验证（UNVERIFIED）：Kinematic 平台能否带动 Dynamic 羊、摩擦传递、
  求解时序；不预设带动、不声称求解前拦截，结论由实测决定。

## 6. Burst 真实 Sweep 与 deferred
- API（CODE-REVIEWED）：Creator 3.8 sweepCapsule(worldRay, radius, height,
  orientation, mask, maxDistance, queryTrigger)，结果在
  PhysicsSystem.instance.sweepCastResults，下次查询后失效，须立即拷贝。
  旧适配层三参调用与 sweepTestResults 为错误签名，待后续同步修正（已知缺口）。
- 方案（CODE-REVIEWED）：每模拟步先结算 deferred 队列（配额 3/步共享），再扫
  本步线段（maxDistance=16×FIXED=实际步行程）；5 个薄目标簇集构造单步发现>3，
  超出进持久队列下一步真正处理，越过不丢失，同目标一次 Burst 只结算一次；
  记录发现/结算顺序、队列进出、raw distance 与 computedTravel。
- 逻辑层（NODE-TESTED）：排序、截断延后、去重、Burst 外不结算、Burst 结束
  丢弃 pending、超 3 目标账本拒绝其余结算。
- 未验证（UNVERIFIED）：真实 sweepCapsule 命中与 distance 语义、薄目标漏检、
  降级解析探针强制 UNVERIFIED 不冒充真实 Sweep。

## 7. Reset 与检查点恢复
- 规则（NODE-TESTED）：Reset 保留犟气、Q12 次数、650ms 冷却剩余、关卡账本；
  清速度/临时状态/输入/累加器/externalVel/pending，位置回检查点；
  restart 才初始化新账本与冷却。Reset 后立即顶撞仍受保留冷却门控，
  冷却后收益 7.5 而非 8（防刷）；半步+Reset+半步仍 0 步（无陈旧时间）。
- 未验证（UNVERIFIED）：Creator 侧刚体速度/角速度清零与 sync 时序、
  检查点与机关状态（水闸已开、木箱位置）的联合恢复，灰盒阶段实测。

## 结论
逻辑层可进入 Creator 实测（NODE-TESTED 90+7）；物理层零实测（UNVERIFIED）。
下一步唯一真瓶颈：Windows Creator 3.8.6 按 CREATOR-WINDOWS-TEST-GUIDE.md
跑 A–E 并回传截图+完整 [D1PHYS] 日志，逐项翻 PASS/FAIL 后再谈灰盒。
