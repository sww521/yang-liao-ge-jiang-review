# 五项物理验证验收标准（D1-PROTOTYPE-18）

通则：PASS 必须有 Creator 真实运行日志 + 截图/录屏；脚本内判定只是
候选口径，ChatGPT 独立审查后才算验收。数值多为候选，待标定。
全部测试以模拟步（1/60s）计数：手动步进 autoSimulation=false，累加器
每满 1/60 执行一步 syncSceneToPhysics→step(FIXED,FIXED,1)→emitEvents，
每渲染帧最多 4 子步，超出时间丢弃并记录 droppedTime（dt>0.25s 的截断
部分同样计入 droppedTime 并单列 truncatedDt）。诊断记录 step/sync/emit
调用次数与序号、累计模拟时间、每帧子步直方图、累加器余量；事件真实
派发顺序未在 Creator 运行前标 UNVERIFIED。最终统计在当前帧步进结算完成后输出，accumulatorRemainder 为真实剩余时间（16 修订）；done 时未执行的整 FIXED 步记 abandonedTime 并计入 droppedTime，余量只剩不足一个 FIXED（17 修订）。finish() 经 StatsCheck 全项核对（finite、simTime=simStep×FIXED、计数、dropped>=abandoned>=0、abandoned 整 FIXED 倍数、余量范围、序号），任一不成立输出 DIAGNOSTIC WARNING 并逐项列结果，全过才 consistency OK（18 修订）；浮点边界余量钳制非负。渲染帧率不决定
测试步数；Burst 每模拟步扫掠结算一次。

## A 角色物理运动 + 坡面通过
- 平地：Dynamic 胶囊 setLinearVelocity 4m/s 驱动 120 步、停 60 步，
  终点 x>0、|vx|<1.5、y 在地面带内。
- 坡面：羊从坡脚 (-11.5,1,-4) 实际驱动上 20° 坡、过坡顶、下坡；
  记录 pre/up/crest-down/down 各区首末位置速度、每 15 步采样、maxY/minY、
  vy 最大跳变。maxY>1.6、终点 x>-4、minY>0.25（未穿地）→ PASS 候选。
- 失败：穿地、弹飞、持续抖动、setPosition 与物理双驱动（代码审查项）。

## B 犟住与脚本外力（实测速度判定）
- 五情形（不按/正确/反向/垂直/无方向），冲量 10、羊质量 5，
  期望 Δvx = scale×2（2 / 0.4 / 2 / 2 / 2）。
- 判定只看实测：施力前速度、施力后第一步速度、实测 Δv 与期望差
  ≤ max(0.25, 期望×35%)；scale 返回值仅辅助日志。另记录 60 步位移。
- 阈值 cos≤-0.5 与系数 0.2 为候选，待产品标定，不得宣布最终规则。

## C Dynamic 木箱（纯碰撞与脚本施力分离）
- 纯碰撞：Dynamic 羊驱动撞 Dynamic 木箱（2kg、8kg 各一轮），
  无距离探针、无脚本冲量；记录木箱位移/速度、羊速度、
  enter/stay/exit 次数（驱动→退开→再接近，含脱离与重新接触记录）。
- 脚本施力（独立轮）：羊远离木箱，单次 applyImpulse 6，
  实测木箱 Δv 与 6/mass 差 ≤ max(0.2, 期望×35%)，记录位移。
- 接触回合里程碑逐箱记录 simStep：firstEnter → firstExit → secondEnter。
- PASS 候选：两箱纯碰撞位移均 >0.1、完整有序接触回合成立、脚本 Δv
  均达标。缺 exit 或第二次 enter → FAIL，不得仅凭第一次接触通过。
- 失败：真实碰撞模式叠加脚本冲量、重复施力、穿地/飞出。

## D Kinematic 平台
- 官方控制法：Transform 移动；每模拟步 setPosition 增量 = 1.2×FIXED，
  静置 30 步后移动 180 步。记录平台位置、每步实测位移与换算速度、
  羊位置/速度、事件顺序（seq+simStep）。
- 平台车道下方为坑（x -2..5.5、z -5..-3 无地面）：未被承载的羊掉入
  坑中 y<0，消除地面落地假 PASS。记录羊-平台相对位置、平台接触
  enter/stay/exit、移动期 onPlatform 步数占比、是否掉坑。
- 分开判定：平台自身移动（位移≈3.6±0.25）≠ 羊被承载。PASS 候选须
  平台移动成功 + 接触 enter≥1 + 移动期 ≥80% 步在平台有效区 + 结束仍在
  平台上（endRelX/endRelY/endRelZ 三向均在有效承载范围，|endRelZ|≤1.35）+ 未掉坑。不预设一定带动，不声称求解前拦截。

## E Burst 扫掠（deferred 持久队列）
- 5 个静态薄目标簇集于一个爆发步行程内（中心 x=2.00..2.20），
  构造单步发现 >3 的情形。每模拟步：先结算 deferred 队列（配额 3/步），
  再以真实 sweepCapsule 扫本步线段（maxDistance=16×FIXED=实际步行程），
  新发现按 travel 排序结算至配额，超出进 deferred 下一步真正处理，
  即使羊已越过也不丢失；同目标一次 Burst 只结算一次。
- 记录发现顺序、结算顺序、deferred 进/出、raw distance 与 computedTravel。
- PASS 候选：源为 sweepCapsule、5 目标全结算、deferred 确被触发；
  降级解析探针 → 强制 UNVERIFIED。

## 证据清单（回传）
Creator 版本截图、Bullet 设置截图、预览截图/录屏、控制台完整 [D1PHYS] 日志、
Label 汇总截图。缺项标缺项，禁止补造。
