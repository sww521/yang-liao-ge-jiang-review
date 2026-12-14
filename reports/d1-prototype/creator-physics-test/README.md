# D1 Creator 3.8.6 隔离物理验证工程（D1-PROTOTYPE-18）

独立工程，不依赖正式工程 / v1.1.4 / 旧沙盒，不含完整第一关与正式美术。
当前状态：**全部 UNVERIFIED**。本机 Linux 无 Creator，未编译、未运行；
Node 90 PASS 是逻辑测试，不等于 Creator/Bullet PASS。

## 打开与运行（Windows，零编程基础）
1. 打开 Cocos Creator 3.8.6 → 打开项目 → 选本文件夹 `creator-physics-test`
   （含 `package.json` + `assets` 即可识别；编辑器生成的 library/temp/local 不要回传）。
2. 菜单 项目 → 项目设置 → 功能裁剪 → 物理系统：确认选 **Bullet**，截图回传。
   若不是 Bullet，本轮结果无效，先停下回传截图。
3. 在 Assets 面板新建空场景（右键 → 新建 → Scene），双击打开。
4. Hierarchy 里新建空节点，改名 `PhysicsTest`；把
   `assets/scripts/PhysicsTestScene.ts` 拖到该节点上（DiagLog 会自动引用）。
   控制台若有红色报错，整段复制回传，不要自己改代码。
5. 点顶部 ▶ 预览。脚本自动依次跑 A→E 五项，左上角 Label 显示
   PASS/FAIL/UNVERIFIED，控制台输出 `[D1PHYS]` 日志。
6. 跑完（Label 显示 done 汇总）后回传：Creator 版本截图、Bullet 设置截图、
   预览截图或录屏、控制台完整日志。缺哪项标哪项，不要补造。
7. 全程自动跑完 A→E（约 35 秒模拟时间）；不要中途操作，Label 显示 done 后再回传。

## 结构
- `package.json` 工程标识（creator 3.8.6）
- `assets/scripts/PhysicsTestScene.ts` 运行时建世界 + 手动固定步进（autoSimulation 关、累加器、每步 sync→step→emitEvents）+ A–E 自动测试
- `assets/scripts/DiagLog.ts` 诊断日志与判定（默认 UNVERIFIED）
- `docs/API-COMPATIBILITY.md` API 核查报告
- `docs/ACCEPTANCE.md` 五项验收标准
- `evidence/` 回传证据放这里（当前为空，禁止预填结果）

## 铁律
- 羊只由 Dynamic RigidBody + setLinearVelocity 驱动；setPosition 仅测试夹具复位。
- 脚本外力施力前判定、只施加一次；Bullet 已求解的冲量不重复施加。
- sweepCapsule 不存在时自动降级为解析探针并标 UNVERIFIED，不冒充物理扫掠。

## D1-PROTOTYPE-16 修订（历史）
- D 平台最终判定同时检查 endRelX/endRelY/endRelZ（|endRelZ|≤1.35，与持续承载判定同口径），日志输出三向相对位置；80% 持续承载判定与平台速度不变。
- finish() 延后到当前帧步进结算（累加器扣减、子步直方图、丢弃处理）之后执行，最终 accumulatorRemainder 为真实剩余时间；固定步逻辑、最大子步与丢弃策略不变。
- Creator/Bullet/Motor 仍未真实运行验证，全部 UNVERIFIED。

## D1-PROTOTYPE-17 修订（历史，最终统计终止边界）
- done 时若累加器仍含完整 FIXED 步长未执行，不额外跑物理步：整步部分记 abandonedTime 并计入 droppedTime，accumulatorRemainder 只剩不足一个 FIXED 的真实余量。
- finish() 输出前做最终计数一致性检查（simStep 与 step/sync/emit 调用次数、simStep×FIXED、droppedTime、abandonedTime、accumulatorRemainder< FIXED、末次序号 sync<step<emit）；不一致输出 DIAGNOSTIC WARNING，不静默报正常。
- A–E 测试与物理参数不变；Creator/Bullet/Motor 仍未真实运行验证，全部 UNVERIFIED。父提交 199fb6e1a62fda6a05853cc766d1d80fed0ab789（Review 审查提交，非游戏源码 Commit）。

## D1-PROTOTYPE-18 修订（最终统计一致性收尾）
- 新增纯逻辑 `assets/scripts/StatsCheck.ts`（无 cc 依赖）：`settleAbandoned` 处理浮点边界（累加器距 FIXED 不足 1e-9 视为整步、余量钳制非负且 <FIXED；真实不足 FIXED-1e-7 保留为余量），`checkFinalStats` 全项核对 finite/simTime=simStep×FIXED/step·sync·emit 计数/dropped>=abandoned>=0/abandoned 为整 FIXED 倍数/0<=remainder<FIXED/序号顺序；任一不成立输出 DIAGNOSTIC WARNING 并逐项列检查结果，全过才 consistency OK。abandonedTime 是 droppedTime 组成部分，不重复加算；未记录总输入时间，不宣称总时间守恒。
- 六项边界验证 `tests/stats-check-test.mjs`（Node 隔离统计逻辑，非 Creator/Bullet 实测）：正常余量/剩一整步/剩多整步/浮点边界/计数不一致 WARNING/abandoned>dropped 与 NaN WARNING，本轮实跑 pass=7 fail=0 EXIT=0。
- A–E 物理参数与顺序不变；Creator/Bullet/Motor 仍未真实运行验证，全部 UNVERIFIED。父提交 4c04d673523ac8ee6298fcc22959b1fc34baf8af（Review 审查提交，非游戏源码 Commit）。


> 2026-12-14 修复包：已修复 Windows Creator 3.8.6 首次实跑的 mesh 创建 TypeError，重新下载本 ZIP 覆盖后按原步骤运行即可，无需改代码。

> 2026-12-14 第二轮修复（A-motor）：BoxCollider 尺寸改 `col.size = new Vec3(...)` 触发 setter（旧 `col.size.set()` 绕过 setter，Bullet 形状停留默认 1×1×1，羊穿地面下坠）。BUILD 日志逐个回读 ground/slope/box2/box8/kinematic-platform/sweepT1–T5 的 designSize/readBackSize/match。A–E 标准不变；上一轮 B/C/D/E PASS 是在错误碰撞尺寸下取得，须全量重跑复核，不得沿用。
