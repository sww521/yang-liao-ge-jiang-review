# 19 L1-R3 M7 承载单变量探针与 B-OFF 诊断（第一轮，2026-12-19）

基准 `c6eec37d15e84d90f07fb1ecf99a7c4eb0632ea0`（报告 18）。本轮只做源码调查 + 单变量探针代码 + E2，未实测（E3 待用户亲测 T 队列 60 轮），不自宣 M7 闭合/六门闭合，不进第二层。未改正式工程、MotionA/B/C、冻结参数/阈值、M3/M8 已通过代码。未调用其他 AI。

## M7 源码调查（假设与证据边界，均未证实）

现状驱动链（`FixtureMain.physicsStepOnce` + `KinematicPlatform.driveAt`）：每物理步先架构驱动（A 每渲染帧覆写水平速度为输入目标，M7 无输入即 vx=0；B 每步力驱动 dampIdle=8 把速度拉向 0），再 `driveAt(step*dt)`：`setLinearVelocity(profileVel)` → `node.setPosition(origin+offset)` → `syncSceneToPhysics()`，然后 `PhysicsSystem.step`。

待区分假设：
1. **sync 覆盖速度**：setPosition+syncSceneToPhysics 把运动学刚体传送到新位置，预先 setLinearVelocity 可能被 sync 清除/忽略，Bullet 接触点速度≈0，摩擦不传递承载速度。B 被部分带走（2.349）可能只是接触穿透推挤。
2. **A 覆写清零**：即使摩擦给了 vx，A 下一渲染帧覆写 vx=0，承载位移被逐帧抹掉（A 位移≈0 与此一致，但也与假设 1 一致，不能单独归因）。
3. **B 阻尼刹车**：B dampIdle 把 vx 拉向地面系 0，相对平台漂移 -1.40 与此一致；平台系目标速度不在 B 设计内。
4. **摩擦系数**：平台/角色 sharedMaterial 摩擦从未读回，默认值未知；本轮只加读回（materialFriction/Restitution），不改值。

## 单变量探针（T 队列，M7 A/B×3×6 变体=36 轮）

每变体只改一个因素，profile（distance4/vmax1.2/accel1.2/dwell1）、起始接触 y=1.05、360 步、判定阈值（漂移≤1.0）不变：
- `base`：R2 现状复现对照。
- `free`：夹具层关架构驱动（A 不覆写、B 不施力，MotionA/B 代码不动），纯接触承载。free 能承载而 base 不能 → 架构驱动是主因；free 也不能 → 平台驱动/摩擦是主因。
- `velonly`：只 setLinearVelocity，不 setPosition、不同步。平台是否运动、是否承载，隔离速度驱动。
- `posonly`：setPosition+sync 且速度清零，隔离位置传送的推挤作用。
- `syncfirst`：setPosition→sync→再 setLinearVelocity，隔离 sync 覆盖速度（假设 1 的直接检验）。
- `vel2x`：base 但速度翻倍，检验速度量级是否参与摩擦传递。

采样新增：每步 platformProfileVel、relX、contacts 数；header 记录 probe/driveMode 与平台/角色 materialFriction 读回。判定工具 baseCellId 剥离 `-probe-*` 后缀，按 M7 原口径判定，不改阈值。

## B-OFF 诊断（T 队列后段 24 轮，定义不变）

baseline/no-wake/no-vel-zero/no-pos-set 四组×3+setup，新增证据：resetTrace.prevRun（上一轮 cellId/arch/finalPos/finalVel）、afterSyncVel；首步 s0/s2/pos 已有采样。公开 API 仍无法观察刚体内部状态，机制继续 **UNVERIFIED**；no-pos-set 负对照成立≠根因成立，不增加重置操作掩盖异常。

## E2 结果（E2≠E3）

test-l1 71/71（新增 probe 变体 baseCellId×6、probe-free PASS、probe drift FAIL）、test-fixture 62/62、static 19/19。

## 修改文件

- `reports/YLJ-MOTION-FIXTURE/assets/scripts/platform/KinematicPlatform.ts`（driveMode 五模式）
- `reports/YLJ-MOTION-FIXTURE/assets/scripts/fixture/FixtureMain.ts`（T 队列、free 跳过驱动、material 读回、prevRun/afterSyncVel、采样字段）
- `reports/YLJ-MOTION-FIXTURE/assets/scripts/l1/L1Core.ts`（样本可选字段、baseCellId 剥 probe 后缀）
- `reports/YLJ-MOTION-FIXTURE/tests/test-l1.mjs`、`tests/static-check.mjs`
- 本报告 + `CURRENT-STATUS.md`

## 未验证 / 停止点

M7 根因、承载是否成立、B-OFF 机制、material 摩擦实际值均 UNVERIFIED，等 T 队列 E3 日志判定；任一变体 NaN/数据缺失即停。六门未闭合，不进第二层，停等亲测后集中复审。
