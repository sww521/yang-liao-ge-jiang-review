# creator-collision-test（C11/C12 最小探针）

独立隔离工程，只验证方案 C′ 的两个前提，不覆盖已通过的 A–E 包
（creator-physics-test），不含 C01–C10/C13–C18，不含 Motor 钳制，
不宣称 C′ 已解决。正式工程/v1.1.4/旧沙盒未触碰。

- C11：碰撞分组/掩码四配对——羊实体—木箱实体应无实体碰撞、
  羊—地面正常、木箱—地面正常、羊—木箱 Trigger 感应子节点有事件，
  且父木箱受控位移后子节点同步、Trigger 仍在新位置触发。
- C12：采用结构验证——BoxEntity 实体节点 + BoxSense Trigger 子节点
  分离（z=-2 车道独立复验精确 group/mask、无实体阻挡、Trigger 事件、
  子-父偏移）。同节点双 Collider 已于 2026-12-14 实测共享 group/mask
  判 FAIL，正式淘汰，不再尝试修复。

## 历史实测（2026-12-14，原始日志保留在 Review 仓库 evidence/）

上一轮 Creator 3.8.6 + Bullet 实跑：C11 行为项全部通过（羊穿箱无实体
碰撞、羊/箱与地面正常、子节点跟随动态木箱、移动后 Trigger 触发），
但汇总因已移除 API 的旧判定门判 BLOCKED；C12 同节点判 FAIL。
Creator 3.8.6 已移除 PhysicsSystem 的 useCollisionMatrix 与
setCollisionGroup，本修订删除对其读取/赋值与判定门。
**上一轮 C11 BLOCKED 不改写为 PASS；本修订版须经 ChatGPT 审查后
重新实跑、取得新日志才有新判定。当前状态 UNVERIFIED。**
未经审查，不要求用户再次运行。Node 检查不代替 Creator 实测。
操作见 WINDOWS-OPEN-GUIDE.md，预期对照见 docs/EXPECTED-VS-ACTUAL.md。

## 严格判定条件（本修订版）

C11 PASS 必须同时满足：精确回读 ground=1/6、sheep=2/9、
box-entity=4/5、box-sense(child)=8/2；羊-木箱实体无 collision-enter、
羊-地面≥1、木箱-地面≥1、Trigger≥1、羊穿过（x>0.8）、木箱有符号位移 boxDeltaX=finalX-boxStartX 满足 |boxDeltaX-1.0|<0.05
（受控 +1.0m、无实体推动；反向 -1.0m 偏差2.0判FAIL，日志记有符号boxDeltaX）、父子同步探针通过（见下）。
任一不满足 → FAIL；未实跑 → UNVERIFIED。（手动步进 API 缺失时
日志标 BLOCKED 且全部 UNVERIFIED，不判 PASS。）

C12 PASS 必须同时满足：c12-box-entity 精确 4/5、c12-box-sense(child)
精确 8/2；羊-实体无 collision-enter、地面接触验证通过（见下）、
Trigger≥1、羊穿过（x>0.8）、木箱位移<0.05、结束时子-父偏移≤0.02，
并记录 attachedRigidBody 归属。任一不满足 → FAIL；未实跑 → UNVERIFIED。

C12 地面接触验证（2026-12-14 复测后修正判定缺陷，不删验证）：
c12 木箱在测试开始即生成，首次触地 enter 发生在 C11 阶段
（复测日志 simStep=7），进入 C12 时仍静止接触、不会必然再有新 enter；
旧判定只统计 phase=C12 的 enter，导致 C12 误判 FAIL（C11 同轮 PASS，
原始日志保留在 Review 仓库 evidence/，不改写）。新判定区分三件事：
①首次接触：C11 阶段 c12-box-entity—ground enter≥1 并记录 firstEnterStep；
②持续接触：C11+C12 stay 合计≥1（静止睡眠刚体可能停发 stay，故不单独
作证）且 C11+C12 ground exit=0（exit 即失去接触）；
③阶段切换后新 enter：仅记录 newEnterC12，不作 PASS 必要条件。
另加位置实证：C12 全 300 步逐步采样木箱中心 y，须全程在静止接触
高度 0.400±0.02 内（地面顶 y=0+箱半高 0.4；无地面约束时重力会使其
远低于此），且结束时 |vy|≤0.1。四者齐备 groundContactOk 才为真。
本修订版尚未实跑，状态 UNVERIFIED，须 ChatGPT 审查后重跑取得新日志。

## C11 父木箱受控位移同步探针（保留已实测通过逻辑）

C11 同一 300 步内第 30 步（羊尚远、Trigger 尚未触发）将父 Dynamic
木箱受控位移 +1.0m（x 方向，速度清零），记录父/子节点 ID、移动前后
世界坐标、parentDeltaX/childDeltaX、syncDeviation、子-父偏移及
Trigger Collider 的 attachedRigidBody 实际归属。PASS 还必须同时满足：
移动前 trigger-enter=0；父、子位移均≈1.0（±0.05）；syncDeviation≤0.02；
移动后及 C11 结束时子-父偏移≤0.02；移动后 trigger-enter≥1 且首次触发时
羊 x>-0.5（证明感应形状在新位置生效，而非旧位置残留形状）。
仅静止位置的一次 Trigger 事件不能使 C11 PASS。
