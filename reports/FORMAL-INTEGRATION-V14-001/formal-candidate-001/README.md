# 《羊了个犟》正式工程隔离候选 formal-candidate-001

> 本目录是 YLJ-V14-FORMAL-INTEGRATION-001 建成、YLJ-V14-FORMAL-INTEGRATION-001-R1 补正的**隔离候选工程**，不是正式工程。它以旧正式工程快照为基线、V14 隔离工程为技术候选来源，在独立目录内组装基础架构，用于 Creator 构建、E3 预览和微信 E4 实测前的审查。
> 未经用户另行明确批准，不得把本目录合并、替换或覆盖到用户电脑上的正式工程，不得发布、提审或上线。

## 引擎与入口

- 引擎：Cocos Creator **3.8.6**（`project.json`、`package.json` 的 creator.version 均为 3.8.6）。请用 3.8.6 打开，不要用其他版本打开后保存，以免工程文件被升级改写。
- 唯一场景入口：`assets/Integration.scene`。
- 生产入口组件：`assets/scripts/d1/ProductionAssembly.ts`（ProductionAssembly），已挂在 Integration.scene 的 Stage1BaseRoot 节点上；场景与组件靠 Meta UUID 配对，不要手工改 `.scene` 或 `.meta` 里的 UUID。
- 正式脚本目录只有两个：
  - `assets/scripts/d1/`：D1 基础模块（MotionSystem、BulletPhysicsPort、ProductionInputAdapter、ActionManager、KeyboardGate、BuildGate、AnimationClipGate、ContactLifecycle、LandingJudge、TopHitPolicy 等）。
  - `assets/scripts/production/`：`ProductionConfig.ts`，生产配置唯一来源。基础配置初始犟气 30、爆发消耗 60、`topHit: null`（普通顶撞收益/冲量/木箱结算未接入，OPEN-14 未启用，不要调用 `createOpen14ProductionConfig`）。
- 正式资源：`assets/resources/sheep/fluffy-sheep-v2.glb`（占位蓬松羊，非美术定版，S1 美术暂停中）与 `assets/resources/white.png`。`assets/resources.meta` 当前把 resources 设为分包，这是临时方案，不是永久冻结的分包架构。

## 隔离目录（不要移回 assets）

- `diagnostics/`：诊断隔离区。`diagnostics/assets/scripts/d1/` 下的 DiagnosticEntry、LogExport、RobotCheck 及 `diagnostics/ProductionAssembly.diagnostic.ts.txt`（原组装器诊断版副本）只供诊断构建参考，位于 `assets/` 之外，Creator 不会把它们当正式资源导入，正式构建不包含 LOG 导出按钮、机器人和诊断入口。不要把这三个文件复制回 `assets/scripts/d1/`。
- `archive/`：旧正式工程代码与历史嵌套副本的归档区（旧场景、旧脚本、旧文档、extensions 历史副本），位于 `assets/` 之外，不参与资源导入和编译，只作追溯保留，不要删除，也不要移回 `assets/`。`archive/` 内的历史 README 是旧工程说明，已失效，不要按它操作。

## 横屏配置

- 微信小游戏横屏：`build-templates/wechatgame/game.json` 中 `"deviceOrientation": "landscape"`，与 1280×720 横屏设计一致。
- 构建后必须核对实际产物：打开构建输出目录里的 `game.json`，确认 `deviceOrientation` 仍为 `landscape`。模板正确不等于产物正确，产物对不上就停下来记录，不要继续真机测试。

## 打开、预览、构建步骤（Windows，零编程基础版）

1. 解压候选 ZIP，得到 `formal-candidate-001` 文件夹，放在一个不含中文和空格的路径下（例如 `D:\yang-test\formal-candidate-001`）。
2. 打开 Cocos Creator 3.8.6，在项目列表点「导入」，选中 `formal-candidate-001` 文件夹。首次打开 Creator 会自动重新生成 `library/`、`temp/` 缓存（候选包里没有缓存，这是正常的），等导入进度走完。
3. 在 Creator 左下角「资源管理器」里双击 `assets/Integration.scene` 打开唯一场景。
4. 构建前先确认物理后端：菜单「项目 → 项目设置 → 功能裁剪」，物理引擎选 **bullet**（不要选 builtin）。
5. 点编辑器上方预览按钮运行预览：应看到羊、左摇杆和 JUMP / BURST / BRACE 三个按钮，画面标签显示 `qi=30`。初始犟气 30 小于爆发消耗 60，此时点 BURST 应被拒绝、羊不冲刺，这是预期行为，不是故障。
6. 构建微信小游戏：菜单「项目 → 构建发布」，平台选「微信小游戏」，构建场景选 Integration，点「构建」。构建完成后先打开输出目录的 `game.json` 核对横屏（见上），再用微信开发者工具导入输出目录预览、扫码真机。
7. 不要在本工程里新建场景替代 Integration.scene，不要改 `assets/` 下任何 `.meta` 文件的 UUID。

## 候选门禁（Node 自动化检查）

门禁脚本在审查仓库证据目录：`reports/FORMAL-INTEGRATION-V14-001/evidence/formal-candidate-001/candidate-gate-test.mjs`。在审查仓库根目录执行：

```bash
node reports/FORMAL-INTEGRATION-V14-001/evidence/formal-candidate-001/candidate-gate-test.mjs
```

全部 PASS 且退出码为 0 才算门禁通过。门禁检查横屏配置、诊断隔离、旧代码归档、topHit 关闭与犟气参数、场景与组件 UUID 配对、185 项迁移表完整性、Meta 配对、爆发拒绝行为和羊模型哈希。改动候选任何文件后都要重跑门禁。

## 证据等级与当前状态

- E2（Node 自动化测试）：config-isolation、formal-v11、animation-clip-gate、candidate gate 四组已对本候选重跑，原始日志在证据目录 `e2-logs/`。E2 只证明逻辑与静态配置，不证明 Creator 能构建、不证明真机能跑。
- E3（Creator 3.8.6 预览/构建）：**UNVERIFIED**。本候选尚未由用户在 Creator 里打开、预览和构建，缓存重生成、Bullet 后端、场景加载都要实测确认。
- E4（微信开发者工具与真机）：**UNVERIFIED**。尚未用本候选构建产物做开发者工具和真机测试；爆发拒绝验收步骤见证据目录 `E4验证准备与未验证清单.md`。
- 主包大小：**UNVERIFIED**，要等真实构建产物逐文件核算。

## 尚未验证 / 未决定事项

- Creator 首次导入、缓存重生成、功能裁剪 bullet、构建产物横屏与诊断隔离的产物级核验：UNVERIFIED。
- 微信开发者工具、真机首屏与操作、主包/分包体积：UNVERIFIED。
- OPEN：普通顶撞与 OPEN-14 实施（topHit 继续关闭）、检查点快照字段、音频清单、resources 永久分包架构、摇杆正式布局与多点优先级、羊步态与生命感、S1 美术定版。以上均未裁决或未实施，不要在本工程里自行补上。
