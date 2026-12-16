# YLJ-006 阶段B实施方案（只编制方案，未获编码授权）

状态：阶段A已正式验收通过（用户转达 ChatGPT 审查结论，2026-12-16）。本文件只编制阶段B方案，**不改代码、不改场景、不改资源、不改物理**；提交 ChatGPT 审查，等待明确授权再实施。执行者不自宣通过。

## 0. 基线声明（实际读取）

- 唯一工程基线：仓库 `sww521/yang-liao-ge-jiang-review`，阶段A最终验收 Commit `4419d1049d4bdd14a03737cbf956e40f956d9e68`。
- 实际读取：仓库根 `AGENTS.md`（2486 字节）；`reports/design-bible-v1.1/11_爆款机制与玩家喜爱因素深度研究补充纲领.md`（53991 字节，归档 Commit `97d0028d`，重点对照 §3 核心动作、§7 角色动作人格与“动画不能抢走操作权”、§10 审查清单）；`reports/YLJ006-STAGE-A-A4-A5-ACCEPTANCE-REPORT.md`；`reports/YLJ006-STAGE-A-A5-WALL-CIRCLE-RETEST-REPORT.md`；镜像工程 `reports/level1-greybox/assets/scripts/GreyboxMain.ts` 阶段A挂载段与 `assets/resources/sheep/` 资源清单。
- 11 号纲领为长期必读研究文件，不是玩法冻结、实施授权或验收结论；本方案引用其原则时区分研究建议与项目假设，不把建议转为冻结参数。

## 1. 当前工程基线调查（事实）

- 层级：`Sheep（物理根，Dynamic 胶囊 r=0.35/cylH=0.6/mass=5/angularFactor=(0,0,0)）→ sheep-visual（visual 独占朝向）→ fluffy-sheep-runtime（Prefab 实例，scale=1/y=-0.65/yaw=180）→ FluffySheep`；盒体整组在 `box-placeholder`，模型加载成功才隐藏，失败自动保持盒体（A4 正常/回退 E3 通过）。
- 资源：`assets/resources/sheep/fluffy-sheep-v2.glb` + 原始 `.meta`（主 UUID 与 42 subMetas，六动画槽 idle/charge/sprint/landing/respawn_sheepish/intro 引用完整）+ `fluffy-sheep-runtime.prefab`（SkeletalAnimation，defaultClip=idle，playOnLoad=false）。阶段A日志 `animationControl=none`：**动画尚未播放**，当前是静态模型 + 程序化 squash/bob。
- 已验收（E3）：A3 静态显示、A4 正常/回退、A5 Step1/Step2/Platform 顶面站立、贴 Platform 四面一圈（4/4 面、穿墙0/翻滚0/弹起0/卡住0）、移动/跳跃/落地；相机跟随用户目测+录屏支持。
- 未验证：骨骼动画逐个播放与 wrap、状态切换、普通移动步态（六 Clip 无 walk/trot）、触屏、微信真机、RUN-END（UNVERIFIED，与阶段B无关不扩大）。
- 用户生命感要求（原话，2026-12-10/11）：“羊蹦跳不自然，太呆板，不蹦跳的时候就站着不动，不跳不跑像个死物。”阶段B正是回应此项，但不得以动画破坏已验收物理。

## 2. 阶段B核心目标与范围

核心目标：让已静态接入的毛绒羊**活起来且不抢操作权**——待机有呼吸生命感、移动/跳跃/落地有可读的身体反馈、动作体现“犟”的性格；玩家第一感受是“这只羊有脾气、听我指挥”，而不是“动画很多”。

范围（建议分 B1/B2 两步，每步独立授权与验收）：
- B1（本方案建议先行）：idle 播放与待机生命感 + 移动临时表现（idle+程序化 bob/转向倾斜，明确标注临时）+ 跳跃/落地与现有状态日志对齐的动画触发（landing 优先）。只读游戏状态，不反向写物理。
- B2（B1 验收后另行授权）：charge/sprint/respawn_sheepish/intro 的隔离触发验证与接入（对应玩法事件在 YLJ-006 尚不存在时只做隔离验证，不为播动画强行造事件）；普通移动步态动画（walk/trot）如需新增资源单独授权。
- 不在范围：冲撞/爆发/犟住玩法实现、触控正式方案、机关、场景扩展、正式工程整合、微信构建。

为什么这个顺序：先证明“动画能播且不破坏物理/朝向/相机”（风险最低、回退最易），再接事件型动画；idle/landing 与现有状态一一对应、无需新玩法事件；charge/sprint 语义依赖未实现的玩法，提前接入易把普通移动误播成冲刺、误导手感判断（11 号 §3.2 三动作分工、§7.3 动画不能抢操作权）。

三方向比较：A 优化（推荐）独立 SheepAnimController 只读状态驱动 SkeletalAnimation；B 简单可靠（只播 idle 循环、其余保持程序化）风险最低但生命感提升有限，可作 B1 失败回退档；C 创造性（程序化全身次级运动+骨骼混合）表现上限高但调参面大、易与物理冲突，列储备不首选。推荐 A，B 作回退。

## 3. 技术架构

- 新增独立组件 `SheepAnimController.ts`（+`.meta`，imported=false 强制 Creator 导入编译）：挂在 `fluffy-sheep-runtime` 或 `sheep-visual` 下（实施时以不改 Prefab 内部为原则，优先运行时 addComponent，避免改 Prefab 资源）；只读 GreyboxMain 暴露的状态（idle/move/jump-up/fall/landed 事件、grounded、速度方向），调用 SkeletalAnimation 的 play/crossFade（API 以 Creator 3.8.6 实测为准，不凭记忆写死）。
- GreyboxMain 最小改动：模型挂载成功后创建并初始化 AnimController（传入状态读取接口与日志回调）；挂载失败走既有盒体回退，AnimController 不创建。**不改**物理根、胶囊、mass、angularFactor、移动/跳跃/grounded/相机代码路径；状态暴露只加只读 getter/事件，不改状态机判定。
- 动画状态映射（候选，待实测校准，非冻结参数）：idle→idle 循环；move→临时 idle+bob（标注 TEMP，步态缺失如实记录）；jump-up/fall→保持当前或轻微程序化拉伸，不强播 sprint；landed→landing 一次后回 idle/move；charge/sprint/respawn/intro→B2 隔离验证。优先级建议 intro>respawn>landing>charge>sprint>move>idle，冲突与打断规则实施前逐项列明。
- 朝向：继续 visual 独占 yaw，动画根节点不写世界朝向；模型 yaw=180 标定不变；转向倾斜只作用 visual 子层且幅度设上限候选值、实测后定。
- 相机：不改跟随逻辑与偏移；动画不得驱动相机，验收含相机丢失检查。

## 4. 文件修改清单（实施时，须授权后）

| 文件 | 动作 | 必要性 |
|---|---|---|
| `assets/scripts/SheepAnimController.ts`（新） | 新增 | 动画控制与物理解耦，失败可整组摘除回退阶段A |
| `assets/scripts/SheepAnimController.ts.meta`（新，imported=false） | 新增 | 强制 Creator 编译注册，防 Missing class |
| `assets/scripts/GreyboxMain.ts` | 最小改 | 挂载成功后初始化控制器+只读状态暴露；其余逐字不动，Diff 逐行审查 |
| `evidence/STAGE-B-*.md`（新） | 新增 | 零基础实测指南、预期日志、失败判定 |
| `SHA256SUMS.txt`/`README.md` | 更新 | 包一致性与状态说明 |
| 场景/Prefab/GLB/.meta/物理参数 | **不改** | 保护阶段A验收成果；如实测证明必须改，停下单独报批 |

## 5. 物理与动画冲突风险分析

- 根运动（root motion）位移叠加物理位移→双倍移动/穿墙：禁用或忽略动画根位移，位移唯一来源为物理根；验收查贴墙四面与台阶站立回归。
- 动画骨骼缩放/位移改变视觉脚底→悬空/穿地观感：保持 y=-0.65 标定，逐动画查脚底；landing 挤压与现有程序化 squash 叠加→双重挤压，实施时二选一并记录。
- 状态切换抖动（grounded 边缘反复触发 landing）：加触发条件与冷却候选，日志记录每次切换，E3 实测判定，不预设数值冻结。
- 动画播放异常（State 缺失/引用丢失，如历史 intro null）：逐 Clip 隔离验证，任一失败只禁用该 Clip 并日志告警，不阻断移动；六槽完整性沿用阶段A核验方法。
- 性能：骨骼动画+毛绒网格在微信真机帧率未验证（E4），阶段B只做 Creator E3，性能结论不外推。
- 输入延迟感：动画预备不得延迟移动响应（11 号 §7.3）；移动仍由物理即时响应，动画只跟随状态。

## 6. 失败回退与异常恢复

- 三级回退：①单 Clip 失败→禁用该 Clip、其余继续；②AnimController 初始化/播放异常→摘除控制器、回到阶段A静态模型+程序化反馈；③模型加载失败→既有盒体回退（A4 已验收）。每级均有明确日志（`[STAGE-B] ANIM-...`）且不阻断移动/跳跃。
- 开关：保留类似 USE_SHEEP_MODEL 的动画总开关候选，关后等同阶段A行为，便于 A/B 对照与快速回退；开关默认值实施时报批。
- 回滚：阶段B包与阶段A基线 ZIP 并存，任一验收失败直接回用基线包，不在失败包上叠补丁。

## 7. 测试包交付计划

- 独立隔离工程包（带顶层文件夹 ZIP），用户直接 Creator 3.8.6 打开、选 Level1RingIsland、编辑器预览；不要求用户改代码。附零基础指南：点哪里、按什么键、预期画面与 Console 关键日志、失败判定、录屏/日志回传要求。
- 交付前自查：全新解压 SHA256SUMS 全 OK、与基线 Diff 只含清单文件、工程/ZIP/镜像三方一致；文本与 ZIP 两段都落地并取回核对字节/SHA 后只给最终 HEAD 转交审查。
- 自动化/Node 只作逻辑证据（E2），不冒充 Creator 实测（E3）；真机（E4）与玩家（E5）不在本阶段宣称。

## 8. 验收矩阵与失败条件

| 项 | 验收（E3） | 失败条件（任一即停） |
|---|---|---|
| B1-1 idle 生命感 | 站立 10 秒呼吸/耳尾微动可见，不僵硬、不漂移 | 模型抖动/脚底滑动/穿地 |
| B1-2 移动表现 | WASD 四向移动动画跟随、朝向正确、响应无迟滞 | 朝向反转、动画锁移动、贴墙穿透 |
| B1-3 跳跃/落地 | 跳起-下落-落地动画与状态日志对齐，landing 不重复触发 | 落地无反馈或连播、异常弹起 |
| B1-4 物理回归 | Step1/Step2/Platform 站立、贴墙四面、euler 全零复测通过 | 任一阶段A项退化 |
| B1-5 回退 | 关动画开关=阶段A行为；模拟 Clip 失败不阻断移动 | 回退后无法移动/红字报错 |
| B1-6 Console | 无新增 error，动画日志齐全 | 新增红字或日志缺失无法判定 |
| B2（另行授权） | charge/sprint/respawn/intro 隔离逐个播放、wrap/打断符合预案 | 引用丢失须改 Prefab 内部、须改物理才能播 |

停止条件：须改物理根/胶囊/场景布局、须改 Prefab 内部、六槽引用丢失、动画与物理位移叠加无法消除、阶段A回归退化。出现即停、报告、等裁决，不硬闯。

## 9. 未定问题与需 ChatGPT 裁决

1. B1 是否只做 idle+landing+移动临时表现，charge/sprint 是否等玩法事件存在后再接？
2. 普通移动无 walk/trot：临时 idle+bob 可接受到何时？是否授权新增步态动画资源（自制/外购/生成）？
3. intro 是否可跳过、播放期间可否操作；respawn 输入锁定规则（玩法未定，不预设）。
4. landing 前段不可打断/后段可打断的分界以何实测标准判定？
5. 动画总开关默认值与 A/B 对照方式。
6. 生命感验收的目测标准（对照用户原话与参考录屏）由谁判定、是否需录屏逐帧比对。

## 10. 交付十问（简答）

目标让羊活起来不抢操作；顺序先低风险后事件型；改动限新增控制器+最小挂载；物理唯一位移源；回退三级；测试包可直接打开；验收 E3 逐项+失败即停；11 号对照 §3/§7/§10 且不冻结参数；未定项已列待裁决；本文件只交方案，实施须新授权。

变更清单：仅新增本方案文件 `reports/YLJ006-STAGE-B-IMPLEMENTATION-PLAN.md`，未改任何代码/场景/资源。
