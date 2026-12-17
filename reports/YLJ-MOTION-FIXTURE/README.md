# YLJ-MOTION-FIXTURE 独立运动验证夹具

- 任务：YLJ-MOTION-VALIDATION-002（依据方案 R1.1 `72468c73f1708a6d2f90a3b7c0789c081747bfd7`）
- 性质：独立 Creator 3.8.6 测试工程，比较运动架构 A/B/C。**本包只完成编码与 E1/E2 验证；Creator E3 实测未授权、未执行，全部物理行为 UNVERIFIED。**
- 隔离：不引用 YLJ-001/YLJ-006/B1/B2a，不含正式模型/动画/Prefab；角色为胶囊占位。
- 所有数值均为夹具测试条件，不是正式玩法参数；不预设 A/B/C 胜负。

## 启动（E3 获授权后）
1. Creator 3.8.6 打开本工程（解压后顶层文件夹 `YLJ-MOTION-FIXTURE/`）。
2. 打开场景 `assets/scenes/MotionFixture.scene`，选**编辑器预览**点 ▶（不要浏览器预览）。
3. 待机不自动跑：1/2/3/0 选架构后按 Enter 才启动队列（E3 获授权后）。
4. 键位：Space 暂停/恢复，X 中止(ABORTED)，E 上一轮，B 整批，M 指标状态。
5. 每轮日志含 runId、BEGIN/END、参数快照、逐物理步数据；同时存 `sys.localStorage` 键 `fixture:<runId>`。

## 结构
- `assets/scripts/core/` 纯逻辑类型/几何（无 cc 依赖，Node 可测）
- `input/FixtureInput.ts` 脚本化输入；`forces/ExternalForceSource.ts` 只发事件不写刚体
- `motion/MotionA|B|C.ts` 三架构；`fixture/` 控制器/测试定义/API 探针
- `recorder/Recorder.ts` 逐物理步采集；`box/` STATIC/DYNAMIC 箱；`platform/` Kinematic 平台；`ui/` HUD
- `tests/` E2 自动化 + 静态检查；`reports/` 说明与日志

## 本地复跑 E2/静态（Node ≥22.6，实测 v24.22.1）
```
node --import ./tests/register-hook.mjs tests/test-fixture.mjs
node tests/static-check.mjs
```

## R1 修订（YLJ-MOTION-VALIDATION-002-R1，基线 870a30ef）
- E3 启动授权门：场景加载待机不自动跑；`1/2/3/0` 选架构，`Enter` 明确启动，
  `Space` 暂停/恢复，`X` 中止（保存数据、标 ABORTED，不伪装 END），
  `E` 上一轮导出，`B` 整批导出，`M` 保存/指标状态。HUD 显示架构与待运行。
- T4 新增 wall45 变体（直墙保留）；T7 新增 platformY-vertical 变体。
- 手动步进：autoSimulation=false + PhysicsSystem.step(1/60)，与自动模拟
  等价性 UNVERIFIED。E2 53/53、静态 15/15；Creator 未启动。

## R1.1 修订（YLJ-MOTION-VALIDATION-002-R1.1，基线 b23dee5b）
- 只修 R1-05：`fpsStats()` 不再无条件丢弃最后一桶，完整秒由覆盖时长
  判定（`completeSeconds`），不完整尾秒单独记 `partialSecondFrames`，
  空秒记 0，秒边界吸附防浮点误桶。说明见
  `reports/05-R1.1-fpsStats时间桶修订说明.md`。
- E2 62/62（原 53 回归 + 新增 9）、静态 15/15；Creator 未启动，
  物理行为仍 UNVERIFIED。
