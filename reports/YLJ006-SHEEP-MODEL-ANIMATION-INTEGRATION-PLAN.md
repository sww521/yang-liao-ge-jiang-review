# YLJ-006 羊模型与动画系统隔离接入实施方案

- 基线 Commit：`a431f1cf`（任务书指定；远端 HEAD 以推送时核对为准）
- 性质：只读调查与方案编制。**未实施、未修改任何代码/场景/Prefab/GLB/Meta，未启动 Creator。**
- 依据：根纲要 V1.1、对齐修订报告、动画闭环诊断报告、intro 修复历史、当前 YLJ-006 工程静态核对。
- 证据纪律：历史测试工程验证 ≠ YLJ-006 通过；每阶段须 Creator 3.8.6 实测（E3）后才进下一阶段。

## 1. 当前工程结构与现状（静态核对）

- 主角：场景节点 `Sheep`（GreyboxMain adopt，L457-460），RigidBody + CapsuleCollider（r=0.35、cylH=0.6、总高1.3、mass=5，L24/L493），`angularFactor=(0,0,0)`（L470，B-A 已实测成果，**不动**）。
- 视觉：`sheep-visual` 子节点（L473）下盒体 body/head/ear 占位，程序化 bob/squash（L556-561）；朝向由 visual 独占（L536-542，head 朝 -Z，yaw 对齐移动方向），物理与视觉旋转已分离——这是接入的现成挂点。
- 移动/跳跃：WASD 4.0m/s 候选、空格 vy=5.6 候选、grounded 向下射线（L496-530）；相机斜俯视偏移 (0,13,11) 平滑跟随（L562 起）。**全部不动。**
- 状态机雏形已存在：idle/move/jump-up/fall/land（L544-553），可作为动画映射输入，不需新造状态源。
- 缺口：工程内无 GLB/Prefab/SkeletalAnimation（诊断报告结论），动画闭环未建立；charge/sprint/respawn/intro 的游戏事件在 YLJ-006 尚不存在（犟气/爆发/重生未实施），动画映射须等对应玩法或以隔离触发验证，不得为播动画强行造事件。

## 2. 羊模型资源清单（实算）

| 资源 | 位置/标识 | 大小 | SHA256 |
|---|---|---|---|
| fluffy-sheep-v2.glb | films/yang-liao-ge-jiang/fluffy-sheep-v2/ | 415784 | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` |
| 运行时 Prefab（intro 修复版） | goals/.../files/fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab | 89768 | `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844` |

- GLB：6 动画（idle/charge/sprint/landing/respawn_sheepish/intro）各 27 通道，meta 42 subMetas 完整（诊断报告实算）。
- Prefab：SkeletalAnimation 六 clips 齐全、defaultClip=idle、playOnLoad=false（诊断报告 [169] 核对）；intro `_clips[5]` 历史 null 已修复，**拟采用前须再次逐项核对六引用非空**，不凭历史报告认定。
- UUID：以资源迁入时 Creator 生成/保留的 .meta 为准，方案阶段不预填、不伪造；迁入后记录 GLB/Prefab/六 Clip 的 UUID 入验收报告。
- 历史参数：缩放曾用 60.71、路径 `sheep/fluffy-sheep-runtime`、层级 FluffySheep/body/SheepArmature——均为历史线索，接入时以实测标定（见阶段A），不直接照抄。
- State 名为裸名（idle 等），**禁止添加 `.animation` 后缀**（已证伪）。

## 3. 六动画引用核验表（接入前逐项复核）

| 动画 | GLB Clip | Prefab _clips | State 裸名 | 当前证据 |
|---|---|---|---|---|
| idle | 有 | 非空（default） | idle | E1 静态+历史 E3 显示 |
| charge | 有 | 非空 | charge | E1；逐个播放未验 |
| sprint | 有 | 非空 | sprint | E1；未验 |
| landing | 有 | 非空 | landing | E1；未验 |
| respawn_sheepish | 有 | 非空 | respawn_sheepish | E1；未验 |
| intro | 有 | 修复版非空（须复核） | intro | 历史 E3 六槽齐全 |

## 4. 物理与视觉节点结构（推荐）

```
Sheep（物理根：RigidBody+Capsule，angularFactor=(0,0,0)，不动）
└─ sheep-visual（朝向独占，现有；bob/squash 程序化层保留或按阶段退役）
   └─ FluffySheep（Prefab 实例：Skeleton+SkeletalAnimation，纯视觉）
```
- 骨骼动画不控制刚体、不改碰撞体；模型局部位置/旋转/缩放只在 FluffySheep 节点标定（脚底对齐胶囊底、朝向对齐 -Z、体型由产品美术定、不为胶囊大幅缩小）。
- 动画控制器为新增独立组件（建议 `SheepAnimController.ts`），只读 GreyboxMain 暴露的状态（state/grounded/vel），不反向写物理；GreyboxMain 仅小改：暴露只读状态、挂载视觉（或由控制器自挂）。

## 5. 接入方式比较

| | A 现有 visual 下加视觉模型 | B 重构物理根/视觉分层 |
|---|---|---|
| 改动文件 | 新增资源+1组件，GreyboxMain 小改 | 场景层级+GreyboxMain 结构改 |
| 物理影响 | 无（挂点现成） | 需回归 B-A 全部实测 |
| 动画复杂度 | 低 | 中 |
| 加载风险 | Prefab 实例化一处 | 同左+层级迁移 |
| 回滚 | 删视觉节点即回盒体 | 需还原层级 |
| 兼容性 | 3.8.6 常规 | 同左 |

**推荐 A**：最小改动、易回滚、不碰已验收物理；B 的分层收益当前结构已基本具备（visual 已独立），无重构必要。

## 6. 动画状态机与优先级

优先级（高→低）：intro（开场一次性，不可打断除跳过）> respawn_sheepish（重生一次性）> landing（落地一次性，可被移动打断后段）> charge（蓄力持续，松开即出）> sprint（爆发/高速持续）> move（暂以 sprint 低速或 idle 过渡，待步态动画决策）> idle（循环兜底）。

| 动画 | 触发 | 循环 | 结束/打断 | 失败回退 |
|---|---|---|---|---|
| idle | 静止/停止 | 循环 | 被任意状态打断 | 盒体占位保留开关 |
| charge | 犟住/蓄力事件（玩法未实施前隔离触发验） | 循环（保持压低） | 松开→sprint/idle | 回 idle |
| sprint | 爆发/高速移动 | 循环 | 速度回落→idle/move | 回 idle |
| landing | grounded 由 false→true 且下落速度达阈 | 单次 | 播完→idle/move；移动可打断后段 | 程序化 squash 保留 |
| respawn_sheepish | 重生/失败恢复事件 | 单次 | 播完→idle | 回 idle |
| intro | 关卡开场 | 单次 | 播完→idle；可跳过 | 直接 idle |

- 播放失败（State 缺失/引用空）：日志断言 + 回退 idle/盒体，绝不阻断移动物理。
- 暂停：动画随引擎暂停；死亡/重生期间锁定输入的规则属玩法裁决，本方案不预设。
- 生命感（用户原话：“羊蹦跳不自然，太呆板，不蹦跳的时候就站着不动，不跳不跑像个死物。”）：idle 呼吸/耳尾微动、移动身体起伏为验收项，非可选装饰。

## 7. 分阶段实施与验收（每阶段独立授权）

- **阶段A 资源接入静态显示**：迁入 GLB+Prefab+meta（原样、核 UUID 与六引用）、visual 下实例化、标定缩放/朝向/脚底。验收：Creator 打开场景羊显示、体型比例自然、毛绒材质完整、不穿地不悬空、移动跳跃相机回归无变化、Console 无新增错误。回滚：移除视觉实例。
- **阶段B idle+intro**：裸名 State 断言日志、idle 循环、intro 单次。验收：待机生命感、intro 完整播放后回 idle、无 State 不存在日志。
- **阶段C charge+sprint**：隔离触发键验证（玩法事件未到前不接正式逻辑）。验收：蓄力压低重心、冲刺动作合速度、切换无抖动。
- **阶段D landing+respawn**：落地阈值触发、重生隔离触发。验收：落地缓冲自然、重生表达清楚、与 squash 不叠加冲突（届时决定退役程序化层）。
- **阶段E 联调**：与真实移动/跳跃/蓄力/冲刺/重生事件接线（依赖对应玩法实施授权）。验收：状态优先级实测、打断规则、失败回退。
- **阶段F 整关回归**：Level1RingIsland 全流程、平台/B-A 回归、包体增量记录（GLB 约416KB，微信主包4M预算内评估分包）。

每阶段记录：修改文件、Creator 操作步骤（零基础逐项）、预期/实际、截图或视频、证据等级、失败判定、回滚方法。

## 8. 视觉体验验收清单

体型比例、毛绒品质、站姿、待机生命感、蓄力压低、冲刺合速、落地缓冲、重生表达、不穿地/不悬空/不抖动、镜头视觉中心、动作与物理一致——逐项以用户实测视频为准（用户既定口径），不以 Console 无报错代替。

## 9. 保护清单与风险

- 不动：angularFactor=(0,0,0)、胶囊尺寸、平台结构、移动/跳跃/grounded/相机参数、DIAG06/07 证据、正式工程与 C11/C12。
- 风险：Prefab 引用在新工程导入时再次丢失（迁入后逐项核对+运行时断言）；缩放/朝向标定偏差（阶段A 单独验收）；动画与程序化 squash 叠加（阶段D 决策退役）；包体（阶段F 评估）；intro 子资源编辑器不显示原因 UNVERIFIED（以运行时 State 断言为准）。
- 未验证：六动画逐个播放/wrap、状态切换、适配尺寸、微信真机（E4）。

## 10. 声明

本方案未修改任何工程文件，未启动 Creator，未实施。待 ChatGPT 审查并另行授权阶段A 后实施。
