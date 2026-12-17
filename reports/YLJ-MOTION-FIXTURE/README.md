# YLJ-MOTION-FIXTURE 独立运动验证夹具

- 任务：YLJ-MOTION-VALIDATION-002（依据方案 R1.1 `72468c73f1708a6d2f90a3b7c0789c081747bfd7`）
- 性质：独立 Creator 3.8.6 测试工程，比较运动架构 A/B/C。**本包只完成编码与 E1/E2 验证；Creator E3 实测未授权、未执行，全部物理行为 UNVERIFIED。**
- 隔离：不引用 YLJ-001/YLJ-006/B1/B2a，不含正式模型/动画/Prefab；角色为胶囊占位。
- 所有数值均为夹具测试条件，不是正式玩法参数；不预设 A/B/C 胜负。

## 启动（E3 获授权后）
1. Creator 3.8.6 打开本工程（解压后顶层文件夹 `YLJ-MOTION-FIXTURE/`）。
2. 打开场景 `assets/scenes/MotionFixture.scene`，选**编辑器预览**点 ▶（不要浏览器预览）。
3. 自动按队列跑 A→B→C × T1–T10（含变体）× 重复次数；HUD 显示架构/测试/步数/速度/箱体模式。
4. 键位：`1/2/3` 只跑 A/B/C，`0` 全部，`Space` 暂停，`E` 把上一轮 JSONL 打到 Console。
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
