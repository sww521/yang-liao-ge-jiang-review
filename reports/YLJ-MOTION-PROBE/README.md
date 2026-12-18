# YLJ-MOTION-PROBE-003 因果实验 E3 门控修正（待复审，17 格待干净重跑）

C 键 17 轮筛选（每预览只启动一次），V 键第二阶段确认/交叉，X 中止、B 导出、M 汇总；Enter/0/S/数字键忽略并记录。E2 77/77、静态 41/41。B 组运动学 verdict 与 mechanismVerdict 分开，配置读回不符不覆盖运动学判定。详见 `reports/15-003E3停批门控与入口修正说明.md`。新包待 ChatGPT 复审后才可全 17 格干净实测。

---

# YLJ-MOTION-PROBE-002-R3 独立物理诊断探针（首测阻塞修复，E3 120轮已跑）

R3（2026-12-18，用户授权先单轮冒烟）：首测 E3 阻塞 0/120 后修复——官方 Director.EVENT_* 常量（删错误字符串）、预置两阶段激活+属性读回日志、runtime/ground 先进场景再加组件、3 秒无推进 BLOCKED-TIMEOUT 停整批、S 键单轮冒烟 P1-AUTO-F-r1。详见 `reports/12-R3首测阻塞修复说明.md`。E2 59/59、静态 37/37。用户 2026-12-18 亲测实际直接跑满 120 轮（START runs=120，无 SMOKE-START，未先单轮冒烟，偏差如实记录）：END 120、onLoad 红字 0、init 全 PASS；87 raw=PASS、24 raw=UNVERIFIED（G 组）、9 FAIL（P4-MANUAL-1 HVEL/F/IMPULSE 零位移）。结果报告 `reports/YLJ-MOTION-PROBE-E3/02-E3修复后120轮结果报告.md`，停等 ChatGPT 复审，不选架构。

---

## R2.1.6 历史说明

基线：探针首轮 `d2c5b68031fbb02de4b9325b6346f7e90a1997b6`，方案 R1.2 `3cf68d9876151c7f78608dad01e6be920a1997b6`；夹具 `dac94f1d…`、首轮 E3 BLOCKED `8a05bb1d…` 保留不覆盖。R1 复审未通过；R2 六项修订（`e1cf0609f40cc6e1c96d6bc312a16c06272b0b5c`，审查基线 `980752689d9ad9001603d4ad2e4118c3ac4da06e`）后 R2.1 五项修订（`bd9a9551ac16c58af1e1160de0b9f3a9dcb7dff9`）后 R2.1.1 六项修订（`9663fae16ca1c37faded4ba4efa0a88033a778b3`）后 R2.1.2 五项修订（`a6ad7fc8be7574f7118bf3c5824154412b2448c7`）后 R2.1.3 三项修订（`3d9063f2f41d5fafe58c0301fa1e52c9ea475445`，复审未通过）后 R2.1.4 修订（`93112531a27e45796dd9ea74e4c283274a844641`）后 R2.1.5 接线修复见 `reports/10-R2.1.5接线修复说明.md`（最终 `5e9eb28658557b603c962a4dc73a38f0069820eb`，复审未通过：集成测试未真正经过 ProbeMain.finishRun）后 R2.1.6 补正见 `reports/11-R2.1.6补正说明.md`：Node E2 以 cc mock + 仅剥离 @ccclass 注册行执行真实 ProbeMain.finishRun/nextRun/update 方法体 A–H，plannedWorld 与 pre-physics 实际 world 三轴实比、回调/step 计数不冒充矩阵同步证据（无公开同步来源，生产 position 恒 UNVERIFIED）。E2 51/51、静态 35/35。Creator E3 NOT STARTED，微信 E4 NOT STARTED，等待 ChatGPT 独立复审。
授权：仅独立探针编码+E2。不含 Creator E3、微信、真机、夹具修复、正式工程修改、A/B/C 选型。

## 结构
- `assets/scenes/MotionProbe.scene`：相机/灯光（无 StaticLightSettings，避开夹具 Main Light corrupted）/ProbeRoot/60 个 PresetBody 节点。
- `assets/scripts/ProbeCore.ts`：纯逻辑（矩阵/预期/判定/A-B-C-D 证据/对照），无 cc 依赖，E2 可测。
- `assets/scripts/ProbeMain.ts`：Creator 适配，待机门、P1–P4、AUTO/MANUAL-1/2/3、T0/T1/T2 采样、JSONL 导出。
- `tests/`：E2 + 静态检查；`cc-mock.mjs` 为 Node 逻辑接线测试替身（非 Creator/Bullet），loader 仅剥离 ProbeMain 的 @ccclass 注册行、方法体原文执行。`reports/`：交付说明、API 依据、日志。

## 矩阵（120 轮）
P1 预置+自动 15、P2 预置+手动三变体 45、P3 运行时+自动 15、P4 运行时+手动三变体 45。
每格实验：STATIC 静止 / HVEL 水平初速 4m/s 3s / F 自由落体无地面 1s / G 地面接触 2s / IMPULSE J=15N·s 理论 3s；各 3 轮。
参数统一：m=5、线/角阻尼 0、angularFactor=0、allowSleep=false（尝试设置，读回登记）、fixedTimeStep=1/60、碰撞体 0.6 立方、组 body=2/ground=1。

## 诚实标注（偏差/UNVERIFIED）
- 预置 = 场景节点预先存在（inactive）+ R3 两阶段 setup（激活→加组件→设属性→读回→停用）、单次使用；真编辑器序列化 RigidBody 预置无已核实样本，记 UNVERIFIED，不冒充。
- Bullet 内部位置/积分状态、刚体注册状态无公开读法，记 UNVERIFIED；C 级证据只由 AUTO 对照+F/G 独立+HVEL/IMPULSE 全 PASS 的对照链支持，单轮永不升级。
- wakeUp/isAwake/clearState/syncPositionToPhysics/raycast 未核实，未使用。
- AUTO 的 T1 为 AFTER_PHYSICS 采样，与 MANUAL 的 step 后立即采样非同点，已在数据 lifecyclePhase 区分。
- R2.1.6 时点为 E2；其后首测 E3 阻塞 0/120，R3 修复后 E3 已跑满 120 轮（见上）；物理注册/Bullet 内部/AUTO 子步仍 UNVERIFIED。

## E3 操作（R3：先单轮冒烟）
Dashboard 导入本文件夹 → 双击 MotionProbe.scene → 编辑器预览 → 点画面 → 按 S 单轮冒烟（P1-AUTO-F-r1）→ M 汇总（runs=1）→ B 导出 → 存完整日志回传。冒烟通过后停预览、重新预览，才选 0 + Enter 跑满 120（预置单次使用，池不足代码会 BLOCKED-POOL 拒绝开跑）。分格跑只得局部结果（contrast UNVERIFIED）。
