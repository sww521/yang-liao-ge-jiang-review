# 第一关 V0 版本识别结论（静态分析，2026-12-10）

结论先行：按 Linux 测试工程当前源码，GameFlow 加载的是 V2；但这只能确定到代码层面，不能确定用户 Windows 真机实际运行的是 V2，仍须按第 4 节做最少操作预览确认。

## 1. 结论：能确定到哪一步

[已确认事实] 测试工程源码层面，第一关加载 V2。
[静态推断] Windows 真机大概率运行 V2，但未证实。
[待验证事项] Windows 真机实际运行的数据版本、第一处弹簧坐标、薄平台位置，三项均待第 4 节确认。

## 2. 判断依据（文件路径 + 行号 + 关键原文）

[已确认事实]
- `assets/scripts/game/GameFlow.ts:12`：`import { FIRST_LEVEL_V2 } from '../core/first-level';`
- `assets/scripts/game/GameFlow.ts:49`：`private level: LevelDef = FIRST_LEVEL_V2;`
- `assets/scripts/game/GameFlow.ts:146-148`：`/** 换关；第一关专用场景用 FIRST_LEVEL_V2，不走 levels.ts */`；`this.level = this.useFirstLevel ? FIRST_LEVEL_V2 : getLevel(id);`
- `assets/scripts/game/GameFlow.ts:46`：`public useFirstLevel = true;`，全工程无其他赋值处，无运行时切换开关、标志位或条件分支。
- `assets/scripts/core/first-level.ts:17-32` 为 V1 数据：宽 960；`flag: { x: 830, y: 200 }`（第 23 行）；弹簧 `{ kind: 'spring', x: 600, y: 40, angle: 80, power: 700 }`（第 28 行）；`parLaunches: 1`（第 31 行）。
- `assets/scripts/core/first-level.ts:48-93` 为 V2 数据：`width: 3960`（第 77 行）；`flag: { x: 3760, y: 240 }`（第 54 行）；弹簧 (1480,40)、(2370,40)、(3480,40)（第 69、71、73 行）；浮岛 A/B/C/D（第 86-91 行）；薄平台 `{ kind: 'grass', x0: 1740, x1: 1980, top: 220, thin: true }`（第 59 行）；`parLaunches: 9`（第 76 行）。
- `assets/scripts/core/first-level.ts:45-46` 注释原文：“注意：GameFlow 暂不切换到 V2（P1 步骤 3 审核决定：stepper、LevelView、CameraRig 与新关卡流程尚未适配，切换推迟到步骤 4 之后）；本数据只供 sweep-v2-data 验证。”
- `LevelView.ts`、`GameBootstrap.ts`、`sprint-stepper.ts` 均无独立关卡数据引用：LevelView 只接收 GameFlow 传入的 `build(level)`（第 39 行）；GameBootstrap 只做节点引用与运行时挂组件，无关卡数据；stepper 只接收 GameFlow 传入的 level。
- 场景本身无独立绑定：Linux 测试工程内不存在任何 `.scene` 文件（`find` 全工程无结果），场景只存在于用户 Windows 机器；按 `GameBootstrap.ts` 设计，场景只挂节点与组件，关卡数据全部由 GameFlow 代码加载。

[静态推断] 上述注释已过期：GameFlow 代码已实际改用 V2，注释仍写“暂不切换”，两者矛盾，以代码为准；但注释过期说明版本切换历史有断点，Windows 侧是否同步了这份代码须实测。“场景无法自带另一套数据”是设计推断（本地无 .scene 文件可查），须由 Windows 侧确认场景挂载。

## 3. 静态代码无法确定的部分（缺少的运行时证据）

[待验证事项]
- 缺少 1：Windows 测试工程里 GameFlow.ts 的实际内容与 SHA，未确认与 Linux 当前源码一致。
- 缺少 2：Windows 上 `level1-first-stubborn` 场景是否挂载 GameBootstrap、四个节点引用是否齐全。
- 缺少 3：运行时坐标日志。GameFlow、LevelView、stepper、level-ground 均无任何输出关卡坐标的 Console 日志；现有 [Diag] 只在 SheepView 输出动画 clips，与关卡数据无关。因此第一处弹簧、薄平台的实际运行坐标无法从现有日志确认，唯一不改代码的确认途径是预览画面肉眼观察。

## 4. Windows 最少操作确认步骤（只看不动手改，共 5 步）

[待验证事项] 以下步骤全部只看不改，不改代码、不改场景、不加诊断。
1. 在 Cocos Creator 打开测试工程（不是正式工程），双击打开场景 `level1-first-stubborn`，只看不动手改。
2. 点运行预览，只看不动手改。
3. 看出生点右侧：V2 应有两处木箱（450、950）与一处石柱（620）；V1 只有一处木箱（450），无石柱。只看不动手改。
4. 向右拖动画面看中段：V2 应出现三处红色弹簧与四处浮岛 A/B/C/D，右上方有一处明显抬高的薄平台；V1 只有一处弹簧、没有任何浮岛、地面一平到底。只看不动手改。
5. 记录三项结果发回：第一处弹簧是否在画面中段（V2 约 1480 处，V1 在 600 处）；薄平台是否在右上方且明显高于地面；终点旗是否在很远处（V2 旗在 3760，须拖很久才到；V1 旗在 830，很快就到）。只看不动手改。

## 5. V0 三项硬性门控原文（须同时满足）

[已确认事实] 引自 Bug1 §4.0 与 Bug2 §4.0 V0，原文照录：
1. V2 正在运行。
2. 第一处弹簧坐标为 (1480,40)。
3. 薄平台范围为 x=1740-1980 且顶面 y=220。
三项必须同时满足，缺一不可。

## 6. 停止规则

[已确认事实] 任一项不符或无法确认，立即停止后续 V2 真机验证；若仍为 V1，立即停止，不得按 V2 路线验证；V2 未启用时，Bug1、Bug2 只保留为代码模拟诊断，不得声称已经完成真实复现。

## 本轮新发现的问题

[已确认事实]
- 新问题 1：Linux 测试工程内无任何 `.scene` 文件，`level1-first-stubborn.scene` 只存在于用户 Windows 机器，场景挂载情况无法在本机静态核对。
- 新问题 2：`GameFlow.ts:45` 注释写“用 FIRST_LEVEL”，与第 49、148 行实际用 `FIRST_LEVEL_V2` 的代码矛盾；`first-level.ts:45-46`“暂不切换到 V2”注释同样过期。建议后续修订时同步注释，避免再误判。

本报告为静态分析结论，不是真机运行结论；Windows 确认结果出来后另行记录。
