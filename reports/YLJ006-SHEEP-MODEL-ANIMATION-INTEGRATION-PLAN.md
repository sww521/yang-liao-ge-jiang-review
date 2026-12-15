# YLJ-006 羊模型与动画系统隔离接入实施方案

- 基线 Commit：`e88c2b76996cb3b804a888059102d1c15cabc80e`（本轮修订基线；原方案基线 `a431f1cf`）
- 本轮修订（四项）：①资源路径补全（完整来源/目标路径、六 Clip 实际引用标识）；②普通移动与冲刺区分；③动画状态仲裁规则补齐；④阶段A验收细化且只接静态模型。仍只改本报告，未实施。
- 性质：只读调查与方案编制。**未实施、未修改任何代码/场景/Prefab/GLB/Meta，未启动 Creator。**
- 依据：根纲要 V1.1、对齐修订报告、动画闭环诊断报告、intro 修复历史、当前 YLJ-006 工程静态核对。
- 证据纪律：历史测试工程验证 ≠ YLJ-006 通过；每阶段须 Creator 3.8.6 实测（E3）后才进下一阶段。

## 1. 当前工程结构与现状（静态核对）

- 主角：场景节点 `Sheep`（GreyboxMain adopt，L457-460），RigidBody + CapsuleCollider（r=0.35、cylH=0.6、总高1.3、mass=5，L24/L493），`angularFactor=(0,0,0)`（L470，B-A 已实测成果，**不动**）。
- 视觉：`sheep-visual` 子节点（L473）下盒体 body/head/ear 占位，程序化 bob/squash（L556-561）；朝向由 visual 独占（L536-542，head 朝 -Z，yaw 对齐移动方向），物理与视觉旋转已分离——这是接入的现成挂点。
- 移动/跳跃：WASD 4.0m/s 候选、空格 vy=5.6 候选、grounded 向下射线（L496-530）；相机斜俯视偏移 (0,13,11) 平滑跟随（L562 起）。**全部不动。**
- 状态机雏形已存在：idle/move/jump-up/fall/land（L544-553），可作为动画映射输入，不需新造状态源。
- 缺口：工程内无 GLB/Prefab/SkeletalAnimation（诊断报告结论），动画闭环未建立；charge/sprint/respawn/intro 的游戏事件在 YLJ-006 尚不存在（犟气/爆发/重生未实施），动画映射须等对应玩法或以隔离触发验证，不得为播动画强行造事件。

## 2. 羊模型资源清单与路径（实算，2026-12-15 复核）

### 2.1 来源路径 → 目标迁入路径（完整路径，不省略）

YLJ-006 工程根（本地）：`/home/hatch/workspace/yang-liao-ge-jiang-level1-greybox/`。目标目录统一 `assets/resources/sheep/`（与历史加载路径 `sheep/fluffy-sheep-runtime` 对应）。

| 资源 | 来源完整路径 | 目标迁入完整路径 | 大小(字节) | SHA256 |
|---|---|---|---|---|
| GLB 本体 | `/home/hatch/workspace/films/yang-liao-ge-jiang/fluffy-sheep-v2/fluffy-sheep-v2.glb` | `/home/hatch/workspace/yang-liao-ge-jiang-level1-greybox/assets/resources/sheep/fluffy-sheep-v2.glb` | 415784 | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` |
| GLB 副本（同文件校验） | `/home/hatch/workspace/cocos/yang-liao-ge-jiang-v2-sheep-test/assets/resources/sheep/fluffy-sheep-v2.glb` | 不迁入（仅证明同 SHA 的历史测试工程副本） | 415784 | 同上 |
| GLB .meta | `/home/hatch/workspace/user/files/fluffy-sheep-v2.glb_3_kuh1.meta`（与 `fluffy-sheep-v2.glb__1__42_ahcx.meta` 逐字节相同，21748 字节，SHA256 `535f3d43facfee03f51e4c19c1030531672852f65b139f46ed96f847da6cd35e`） | `/home/hatch/workspace/yang-liao-ge-jiang-level1-greybox/assets/resources/sheep/fluffy-sheep-v2.glb.meta` | 21748 | `535f3d43facfee03f51e4c19c1030531672852f65b139f46ed96f847da6cd35e` |
| 运行时 Prefab（intro 修复版） | `/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/files/fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab`（Review 副本：`/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab`） | `/home/hatch/workspace/yang-liao-ge-jiang-level1-greybox/assets/resources/sheep/fluffy-sheep-runtime.prefab`（仅改文件名与历史加载路径对齐，文件内容原样，迁入后 SHA256 须仍为右列值） | 89768 | `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844` |
| Prefab .meta | **本地未找到对应 .meta 源文件（已检索 goals 与 user/files，仅有 .prefab 本体）——标记缺失，不猜测 UUID** | `/home/hatch/workspace/yang-liao-ge-jiang-level1-greybox/assets/resources/sheep/fluffy-sheep-runtime.prefab.meta`（由 Creator 3.8.6 首次导入时生成，生成后记录其 UUID 入阶段A验收报告；生成前不得手写伪造） | — | — |
| 目录 .meta | 无源文件 | `assets/resources.meta`、`assets/resources/sheep.meta` 由 Creator 导入时生成并记录 | — | — |

- GLB .meta 主 UUID（实读）：`c80d0a86-e394-4b33-8186-497ce73575ae`，42 subMetas 完整。迁入时 GLB 与其 .meta 必须成对原样复制，保住主 UUID 与全部子资源标识，否则 Prefab 六引用全部失效。
- Prefab 内部结构（实读，172 对象）：根节点 `fluffy-sheep-runtime` → `FluffySheep`（29 个网格子节点 + `SheepArmature/Root` 骨骼）→ 对象 [169] `cc.SkeletalAnimation`（挂根节点，playOnLoad=false，_useBakedAnimation=true，_defaultClip=idle 引用）。历史层级说法 FluffySheep/body/SheepArmature 以此实读为准。
- 历史参数：缩放曾用 60.71——历史线索，阶段A 实测标定，不直接照抄。
- State 名为裸名（idle 等），**禁止添加 `.animation` 后缀**（`.animation` 只是 .meta 子资源显示名后缀，已证伪）。

## 3. 六 Clip 实际引用标识与核验表（实读 Prefab [169]._clips 与 GLB .meta subMetas，一致）

| 槽 | 动画/State 裸名 | .meta 子资源名 | 实际引用标识（__uuid__，__expectedType__=cc.AnimationClip） | 当前证据 |
|---|---|---|---|---|
| _clips[0] | idle | idle.animation | `c80d0a86-e394-4b33-8186-497ce73575ae@1f586`（亦为 _defaultClip） | E1 静态+历史 E3 显示 |
| _clips[1] | charge | charge.animation | `c80d0a86-e394-4b33-8186-497ce73575ae@3d705` | E1；逐个播放未验 |
| _clips[2] | sprint | sprint.animation | `c80d0a86-e394-4b33-8186-497ce73575ae@74d9e` | E1；未验 |
| _clips[3] | landing | landing.animation | `c80d0a86-e394-4b33-8186-497ce73575ae@f9b45` | E1；未验 |
| _clips[4] | respawn_sheepish | respawn_sheepish.animation | `c80d0a86-e394-4b33-8186-497ce73575ae@a272c` | E1；未验 |
| _clips[5] | intro | intro.animation | `c80d0a86-e394-4b33-8186-497ce73575ae@c11c5` | 历史 null 已修复，修复版实读非空；迁入后须再次逐项核对六槽非空 |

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

## 6. 动画状态机、移动/冲刺区分与仲裁规则

### 6.1 普通移动 ≠ 冲刺（能力边界）

- 现有六 Clip 中**没有普通步行/小跑（walk/trot）动画**：idle 是站立待机、sprint 是高速奔跑（身体前倾、四肢大步幅）、charge 是蓄力压低。普通移动速度（当前候选 4.0m/s）直接播 sprint 会出现步幅与位移速度不匹配、滑步感；播 idle 则腿不动、身体平移，像"死物滑行"，正撞用户生命感要求。
- **sprint 只在动作语义成立时播放**：爆发冲刺（犟气爆发，玩法未实施）、或速度达到经实测标定的高速阈值（阈值待阶段C/E 实测后由产品裁决，本方案不预填数值）。普通移动不得默认映射 sprint。
- 普通移动临时表现（步行动画到位前）：idle 骨骼动画 + 程序化身体起伏（现有 bob 保留并按速度调幅频）+ 朝向平滑转向 + 落地 squash；明确标注为临时方案，验收时按用户视频判定是否可接受，不宣称步态已完成。
- 未来补充步行动画条件：新增 walk/trot Clip（自建羊 v2.1 已有 6 动画之外的步态需另行制作/筛选）须单独授权、隔离验收步幅-速度匹配后，才替换临时表现；在此之前 move 状态只驱动程序化层，不占用 sprint。

### 6.2 状态仲裁表（触发/优先级/退出/打断/冲突）

优先级（高→低）：intro > respawn_sheepish > landing > charge > sprint > move（程序化层）> idle。同级冲突以最新触发事件为准；高优先级播放期间低优先级触发只记录不抢占，结束后按当前真实状态重新仲裁，不补播过期动画。

| 状态 | 触发 | 循环 | 退出 | 打断规则 | 冲突处理 |
|---|---|---|---|---|---|
| intro | 关卡开场事件（玩法未实施前仅隔离触发验） | 单次 | 播完→idle | 不可被 move/idle/charge/sprint 打断；是否可跳过、播放期间是否允许操作，属玩法裁决，未裁决前隔离验证默认锁定动画但不锁物理，正式规则待裁决不预设 | 与 respawn 同时触发时 respawn 优先，intro 作废不补播 |
| respawn_sheepish | 重生/失败恢复事件（未实施前隔离触发） | 单次 | 播完→idle | 不可被低优先级打断 | 重生期间输入处理（锁定/可移动）属玩法裁决，本方案不预设；动画层只保证播完回 idle，不反向控制输入与物理 |
| landing | grounded false→true 且下落速度达阈（阈值实测标定） | 单次 | 播完→按当前速度仲裁 move/idle | 前段（缓冲压缩期）不可打断；后段允许被 move 打断（玩家已输入移动且水平速度>0 时切 move 程序化层），具体分界帧/比例阶段D 实测后定，不预填 | 空中再次起跳（grounded 再 false）立即终止 landing；与 charge 同时满足时 landing 先播完前段 |
| charge | 犟住/蓄力事件（未实施前隔离触发） | 循环保持压低 | 事件结束→sprint（若爆发）或 idle/move | 可被 landing/respawn/intro 打断；不可被 move/idle 打断 | 蓄力中移动输入不切 move；松开瞬间若 grounded 为 false，先仲裁空中状态不播 sprint |
| sprint | 爆发事件或速度达高速阈（见 6.1） | 循环 | 速度回落/爆发结束→move/idle | 可被 landing/respawn/intro 打断；charge 触发时让位于 charge | 普通移动速度区间永不触发 sprint（6.1） |
| move | grounded 且水平速度>0 且未达 sprint 语义 | 程序化层持续 | 速度归零→idle | 被任意骨骼动画状态覆盖 | 与 idle 互斥，按速度仲裁带迟滞防抖（阈值实测） |
| idle | 静止兜底 | 循环 | 任意状态触发即退出 | 可被一切打断 | 播放失败（State 缺失/引用空）时日志断言+回退 idle/盒体占位，绝不阻断移动物理 |

- 空中（jump-up/fall）：六 Clip 无跳跃动画，空中保持起跳前状态或 idle + 程序化拉伸（现有层），不强行播 sprint/landing；landing 只在落地瞬间触发。
- 暂停：动画随引擎暂停，不单独处理。死亡/重生/intro 的输入锁定规则全部列为待产品裁决，动画方案不擅自创造正式玩法事件；charge/sprint/respawn/intro 在对应玩法实施前只做隔离触发验证。
- 生命感（用户原话："羊蹦跳不自然，太呆板，不蹦跳的时候就站着不动，不跳不跑像个死物。"）：idle 呼吸/耳尾微动、移动身体起伏为验收项，非可选装饰。

## 7. 分阶段实施与验收（每阶段独立授权）

- **阶段A 资源接入静态显示（只接静态模型，不接任何动画控制逻辑）**：按 2.1 路径表迁入 GLB+GLB.meta（成对原样）+修复版 Prefab（改名 fluffy-sheep-runtime.prefab、内容原样），Creator 首次导入生成 Prefab/目录 .meta 并记录 UUID；在 sheep-visual 下实例化，标定缩放/朝向/脚底。**阶段A 禁止**：新增 SheepAnimController、写任何 play/getState 调用、改 GreyboxMain 状态机、接 charge/sprint 等触发——动画控制从阶段B 起另行授权。验收逐项（缺一不进阶段B）：
  1. 资源 SHA256：迁入后 GLB=`96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d`、GLB.meta=`535f3d43facfee03f51e4c19c1030531672852f65b139f46ed96f847da6cd35e`、Prefab=`dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844`，与来源逐项一致；
  2. Prefab 六槽引用：导入后打开 Prefab 核对 SkeletalAnimation _clips[0..5] 与第3节六个引用标识逐项一致、均非空，_defaultClip=idle 引用，playOnLoad=false；
  3. 节点层级：Sheep（物理根）→sheep-visual→fluffy-sheep-runtime→FluffySheep/SheepArmature，与第4节结构一致，无多余刚体/碰撞体被带入；
  4. 脚底对齐：静止站立时羊蹄底与地面贴合，不穿地、不悬空（截图+视频）；
  5. 胶囊适配：模型视觉体与胶囊（r=0.35、总高1.3）关系记录在案，贴墙/贴台阶时穿插观感可接受，正式体型不为胶囊大幅缩小；
  6. 盒体回退：关闭/移除羊视觉实例后盒体占位可恢复显示，开关路径记录，回滚演练一次；
  7. 移动跳跃物理回归：WASD 移动、空格跳跃、落地、平台站立、相机跟随与接入前一致，angularFactor=(0,0,0) 未变，无躺倒/钻平台底；
  8. Console 无新增错误，体型比例/毛绒材质以用户视频判定。
  回滚：移除视觉实例与迁入资源即回盒体，物理与场景其余部分不动。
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
