# D2：尘土 Cocos 运行时粒子方案（2026-12-11）

- 范围：只做方案与参考实现（`DustParticles.ts`），不接入正式工程与测试工程；本轮不推送、不发 Release；做完停下，等 ChatGPT 审核。
- 归属：尘土“精致”标准是用户要求（2026-12-10 21:32 原话）：“你那个尘土和人家这个比真是一个天一个地，我需要达到那样的效果，我需要精致，而不是粗制滥造。”对照《羊羊大师》参考视频中羊屁股后面的云：柔软分层云团、拖尾连贯、地面滞留缓慢消散。**本方案不声称已达到该标准**——观感是否达标，须用户看 Windows 真机动态效果、ChatGPT 审核后判定。
- 更正（2026-12-11 11:43 用户再次强调后核实）：《羊羊大师》参考视频本地**已找到**，此前线 D 所称“本地未找到”是错的。文件 `~/workspace/user/media_library/video/c3/c3266fd47a0a0443f2d75337f54182bbf794db5dc8a03ac6d240b37fd4694a7e.mp4`，36,966,697 B，1920×1080，30 fps，20.12 秒（ffprobe 已核实）。Windows 目视验收时应与该视频并排对照；本轮未逐帧分析该视频，观感判定仍留给用户与 ChatGPT。
- 输入配方：`hidden_files/jump-lifelikeness-sample-2026-12-11/dust-recipe.md`（117 行，Blender 4.0.2 实测）与 `dust-summary.md`、`jump-sample-comparison.md`，三份均已回读。
- 视频对照（修订版 v2 新增，用户 2026-12-11 11:43 最高优先级追加要求）：对照标准是用户 2026-12-10 21:28 发来的《羊羊大师》20 秒录屏。视频本地已找到并由本轮亲自抽帧核对（ffmpeg 2 fps 共 40 帧，`/tmp/yyshi-d2/f_001–f_040.png`，1280×720；关键帧时间点与实测数见 `dust-blender-to-cocos-mapping.md` §8）。视频是手机录屏《羊羊大师》第 2 关：高角度俯视，一群圆滚滚的白羊/黑羊在围栏草地里，黑羊沿顶部土路向谷仓方向跑。**碰撞头晕画面（头顶冒星星、短暂晕眩）未在本轮抽帧中确认**，本方案不引用它作对照。
- 修订 v2 改动（只改拖尾一路，爆发系统数值不动）：拖尾从“爆发系统兼任（rateOverTime Core 120/s、Halo 60/s）”改为独立的第三个系统 `DustTrail`（单层大 puff，按距离布点）。原因见 mapping §8 G1：视频拖尾是离散大 puff 串，爆发系统的密小 puff 会拖成连续烟柱，对不上视频。
- 更正（2026-12-11 小修正，见 `d2-correction-2026-12-11.md`）：§现状与 §3 接线表的工程引用由旧版 v1 工程改回当前测试工程；删掉“现代码落地 y 写死 60”的修法前提——现代码 `GameFlow.ts:361-364` 早已用 `groundBelow` 查询取落地点顶面，`?? 60` 只作兜底，本方案沿用该取点方式，只替换 `fx.dust` 的 emoji 实现。粒子参数、K、三系统结构、回退方案未动。
- 现状（只读核对，当前测试工程 `~/workspace/cocos/yang-liao-ge-jiang-v2-sheep-test/`，未改任何文件）：
  - 尘土仍是 `'💨'` emoji Label 占位（`assets/scripts/components/EffectsView.ts:13` 字符表，`dust()` 方法 `:54-55`，飘字实现 `spawnText()` `:106`、上飘与淡出 `:128-143`）：最大 32 px（18 + 强度×14，强度 1.0 时 32）、上飘 0.45 秒、0.45 秒淡出、0.6 秒销毁；落地 `landImpact >= 120` 与推箱时出现；冲刺期间完全没有尘土。
  - 落地触发点：`assets/scripts/game/GameFlow.ts:350` `handleStepOutcome`，`out.landImpact > 0` 时 `onLand()`（`:359-364`）；`landImpact >= 120` 时 `fx.dust(out.pos.x - 40, groundY + 10, min(1, landImpact/800))`。现代码的取点方式（`:361-364` 注释原文）：“落地尘土 y 取落地点顶面（groundBelow 点查询），不是写死的 60；x 取羊落点 -40（屁股后方，羊半径 34），y +10 让中心略高于地面线。”代码 `const groundY = groundBelow(this.level, out.pos.x, out.pos.y, this.levelTime) ?? 60;`，`?? 60` 只是查不到地面时的兜底。**本方案沿用该取点方式（x-40 屁股后方、y+10），只替换 `fx.dust` 的 emoji 实现，不再提“改用实际落点”**（该修法在现代码里已经实现了）。
  - 起跳触发点：`assets/scripts/game/GameFlow.ts:256` `onTouchEnd`——松手发射成立后 `sheep.onLaunch()`（`:306`），发射门限 `pullLength < 24 || power < 0.05` 即不发射（`:267`）；起跳时目前没有任何尘土。
  - 推箱触发点：`GameFlow.ts:385-387`——`crate-push` 事件时 `fx.dust(out.pos.x - 40, gy + 10, 0.8)`，其中 `gy` 是 `:371` 的 `groundBelow(this.level, x, 1000, this.levelTime) ?? 60`（以事件 x 为准的最高地面，`?? 60` 同为兜底）；y 同样不是写死 60。
  - 物理口径（`assets/scripts/core/sprint-stepper.ts`）：`StepOutcome` 字段（`:49-70`）为 done / result / pos / vel / time / wool / events / landImpact / speed / reachedCheckpoint，**没有“是否贴地”标志**，疾跑拖尾的贴地判断须用本方案 §3 的办法从已有字段推导，不得改物理层加字段（本轮不改物理）。地面高度按地形段变化（`terrains` 的 top 字段，未填时默认 60，见 `assets/scripts/core/level-ground.ts` 的 `landingTop`），不是单条 y=60 地面线；`pos` 是羊节点原点，落地判定直接拿 `pos.y` 与地面顶面比较（`landingTop` 跨帧交点、airborne 的 `prevY > g0`）。落地冲击 `landImpact = -vel.y`（`:274`），触地后按弹性反弹（`:277`），`|vel.y| < 60` 时置 0（`:278`）。
  - 速度线沿用阈值：`speed > 650` 才画速度线（`GameFlow.ts:356`）；拖尾沿用同一阈值。
  - 羊碰撞半径：蓬松羊 34（`assets/scripts/core/sheep-data.ts:42`），羊身占位球体半径即逻辑半径、球心在节点上方一个半径处（`assets/scripts/components/SheepView.ts:107-108`，身体球体在 (0, radius, 0)；另见 `:28` 缩放注释），即羊视觉高度 ≈ 碰撞直径 68 单位——这是换算系数 K 的锚点（见 §1）。

## 1. 换算口径（全部是假设，待 Windows 真机验证）

Blender 配方单位是米、Z 朝上；Cocos 游戏世界是 XY 侧视平面、单位是关卡逻辑单位（第一关 3960×640）。换算只用一个系数，写死在代码一处，方便真机调参：

**K = 55.7 逻辑单位 / 米**（`DUST_SCALE_UNITS_PER_METER`，见 `DustParticles.ts`）

推导（已实测、可复算，不可当成已验证）：
- V2.1 GLB（SHA `01fbb4ea8285692b08cd36f2b807d72aacb1180bddd4446e5ed759d69174738f`，已核对一致）用脚本量包围盒：X 1.2214 m、Y（高）1.2213 m、Z 1.3532 m，即羊高 1.2213 m。
- Cocos 侧羊视觉高度 ≈ 碰撞直径 68 单位（半径 34，见上文现状）。
- K = 68 / 1.2213 ≈ 55.68 → 取 55.7。
- 假设：GLB 导入后在游戏里的缩放与占位球体 1:1（视觉高度 = 碰撞直径）。**该假设未经证实**：正式工程里模型实际缩放从未在本机量过；若真机上羊视觉高度不是 68 单位，K 按 `K = 实测视觉高度 / 1.2213` 重算，所有派生数跟着变（代码里只改一个常量）。

交叉核对（不支持也不推翻 K，只说明量级一致）：
- 相机 Y=560、Z=560、约 42°、FOV 50（`hidden_files/level1-scene-production-2026-12-11/assets/06-fx/drop-shadow-parabola.ts:10` 注释）。按跟随相机偏移 (+560 Y, +560 Z) 估算，屏高 720 px 对应约 1044 逻辑单位，则羊 68 单位 ≈ 47 px ≈ 屏高 6.5%；阶段二样板估计羊投影占屏高 8.4%（约 60 px）。两者差约 25%，在估计误差内，但未对上——K 的不确定度至少 ±25%，真机须以实测羊高重算（见 `unverified-checklist.md` V-K1）。

帧 → 秒：Blender 24 fps，寿命 48 帧 = 2.0 s、60 帧 = 2.5 s，直接换算，无系数。

## 2. 粒子系统参数（两层：核心 + 外围）

每处爆发用两个 ParticleSystem，`DustCore`（浓白小团）+ `DustHalo`（稀薄大团）；疾跑拖尾另用一个 `DustTrail`（单层大 puff，视频对照，见 §2.6）。三系统共用一张贴图 `dust-soft-disc.png`（本目录已生成，见 §6）。参数表（Inspector 手填值与代码常量一致，代码见 `DustParticles.ts`）：

### 2.1 通用设置（三系统相同）

| 项 | 值 | 依据 |
|---|---|---|
| simulationSpace | WORLD | 粒子留在世界坐标里，羊走开后云团留在原地；LOCAL 会跟着发射器走，错 |
| duration | 3600 | 只播一次、靠 `rateOverTime`/`emit()` 控制，避免 loop 重启清空粒子；若 3600 不被接受，改 loop=true + duration=60（见 §7 假设 A8） |
| loop | false | 同上 |
| prewarm | false | 爆发是事件驱动，不预热 |
| simulationSpeed | 1 | 不变速 |
| useGPU | false（CPU 粒子） | `emit()` 单发爆发在 CPU 路径下语义明确；GPU 粒子另有约束，待验证 |
| renderMode | BILLBOARD | 始终朝向相机，与 Blender 小球观感最接近 |
| 主贴图 | `dust-soft-disc.png` | 边缘柔化烘进贴图（见 §6）；三系统共用，省一次纹理 |
| 主材质 | 内置粒子材质（透明混合） | depthWrite 关、depthTest 开；若误设成不透明/AlphaTest，圆盘会变成硬方块，见 §7 |
| startColor | 白 (1, 1, 1, 1) | 颜色由 colorOvertime 的 alpha 曲线控制，RGB 不变 |
| sizeOvertime | 不用 | 膨胀靠径向速度 + 外围层，与 Blender 一致（Blender 也没有按年龄缩放） |
| capacity | Core 1024 / Halo 512 / Trail 128 | 见 §5 峰值推算 |

### 2.2 分层参数

| 项 | Core（核心） | Halo（外围） | 换算依据 |
|---|---|---|---|
| 爆发数量（起跳） | 300 | 150 | 沿用配方，不换算 |
| 爆发数量（落地） | 350 | 180 | 沿用配方，不换算 |
| 寿命 startLifetime | 2.0 s，范围 [1.3, 2.7] | 2.5 s，范围 [1.6, 3.4] | 48/60 帧 @24 fps；寿命随机 0.35 → ±35% |
| 大小 startSize | 6.1，范围 [2.7, 9.5] | 15.6，范围 [7.0, 24.2] | Blender 大小是实例球**半径**（0.055 / 0.14 m），Cocos startSize 是广告牌**整宽**，故 ×2 再 ×K；大小随机 0.55 → ±55% |
| 速度 startSpeed（法向/上） | 33，范围 [17, 50] | 22，范围 [11, 33] | Blender Normal 0.60 / 0.40 m/s ×K；Factor Random 0.5 → ±50% |
| radiusSpeed（径向/切向） | 111 | 145 | Blender Tangent 2.0 / 2.6 m/s ×K；沿圆盘半径向外 |
| 发射形状 | Circle，半径 25，厚度 1.0（全盘面），Arc 360°，Emit From = Volume | 同左 | 配方发射器圆盘半径 0.45 m ×K = 25.1 → 25；Blender Emit From = Face + Jittered 全盘分布，对应 Cocos Volume |
| 重力 | forceOvertime Y = −55 | forceOvertime Y = −44 | 见 §2.3，**不用** gravityModifier 0.08–0.10 的直抄（那是错的） |
| dampen | 0.06（起始值，须按 §2.4 量测目标调） | 0.06 | 见 §2.4；Blender Drag 0.15–0.25 不能直抄 |
| 不透明度年龄曲线（colorOvertime alpha） | 0.00→0.00，0.06→0.62，0.35→0.53，0.65→0.28，0.90→0.00，1.00→0.00 | 0.00→0.00，0.06→0.30，0.35→0.25，0.65→0.14，0.90→0.00，1.00→0.00 | 沿用配方 ColorRamp_AGE，横轴是年龄/寿命，纵轴是不透明度；数值照抄 |
| 拖尾 | 无（拖尾改由独立 Trail 系统，见 §2.6） | 无（同左） | v2 修订：爆发系统不再兼任拖尾，避免密小 puff 拖成连续烟柱（mapping §8 G1） |

### 2.3 重力为什么不能直抄 0.08–0.10

配方里重力权重 0.08–0.10 的意思是：粒子受的重力 = 0.08–0.10 × 9.8 m/s² ≈ 0.78–0.98 m/s²。Cocos 的 `gravityModifier` 乘的是引擎的固定重力常量（世界单位制，约 (0, −9.8, 0) 单位/s²，未在真机上核实，见假设 A5）。如果照抄 `gravityModifier = 0.08`，实际下落加速度只有约 0.8 单位/s²，而上抛初速是 33 单位/s，粒子会上升 33²/(2×0.8) ≈ 680 单位才落回——尘土直接飞上天，错得离谱。

正确换算：先把物理量换到 Cocos 单位制，再决定用哪个 Cocos 属性。
- 目标下落加速度：Core 0.10 × 9.8 × 55.7 ≈ 55 单位/s²；Halo 0.08 × 9.8 × 55.7 ≈ 44 单位/s²。
- 本方案用 `forceOvertimeModule.y` 直接给这个加速度（单位明确，不依赖引擎重力常量的取值），同时 `gravityModifier = 0`。
- 验算：Core 上抛 33 单位/s、减速 55 单位/s²，最高上升 33²/(2×55) ≈ 9.9 单位 ≈ 0.18 m，与 Blender 实测平均高度 0.05–0.10 m、最大抬升约 0.14 m 同量级，合理。
- 备选：若 Windows 核实引擎重力常量确为 (0, −9.8, 0)，等价写法是 `gravityModifier = 4.4–5.6` 且 forceOvertime.y = 0（55/9.8 ≈ 5.6，44/9.8 ≈ 4.5）。**绝不要用 0.08–0.10**。

### 2.4 阻力为什么不能直抄 Drag 0.15–0.25

Blender 里粒子很快停住，靠的不只是 Drag 0.15–0.25——粒子贴地滑行时地面碰撞的摩擦（Friction 0.2）一直在吃水平速度。Cocos 粒子没有地面碰撞，水平减速只能靠 `limitVelocityOvertimeModule.dampen`。所以 Blender 的 Drag 数值不能直接当 dampen 用；dampen 必须按实测扩散反推：

- 目标（配方实测）：平均半径 f2（0.08 s）0.33 m → f24（1.0 s）0.57 m，最大半径约 1.05 m。
- 换算：1.0 s 时平均半径 0.57 m ≈ 32 单位；2.0 s 时最大半径 1.05 m ≈ 58 单位。
- 若 dampen 是“每帧按比例衰减”（见假设 A6），dampen = 0.06 在 60 fps 下等效衰减率 λ ≈ 3.7/s，则径向 111 单位/s 的粒子 1 s 内位移 ≈ 111/3.7×(1−e^−3.7) ≈ 29 单位，2 s 内高速粒子（217 单位/s，Halo 上限）位移 ≈ 59 单位——与两个目标都对得上。所以 **dampen 起始值 0.06**，不是 0.15–0.25。
- 若真机量到 1 s 平均半径明显大于 32 单位，加大 dampen；明显小于 32，减小 dampen 或降低 radiusSpeed。量测方法见 `unverified-checklist.md` V-T1。

### 2.5 Brownian（布朗运动）没有对应项

配方 Brownian 0.40–0.45（粒子飞行中的随机抖动）在 Cocos ParticleSystem 里**没有直接对应的模块**（无噪声模块）。本方案不硬造一个假映射，处理方式：
- 随机性改由三处已有的每粒子随机覆盖：startSpeed 范围、startSize 范围、startLifetime 范围（配方里三者本来就有随机）。
- 残留差距：云团内部轨迹会比 Blender 更“直”，少一点随机蜿蜒。若真机上看起来太生硬，备选是把 radiusSpeed 也改成范围（代码里已留 `radiusSpeedMin/Max` 结构，Inspector 起始值用单值 111/145），或接受该差距。记入 `unverified-checklist.md` V-L1。

### 2.6 拖尾系统 Trail（单层大 puff，视频对照，v2 新增）

视频依据（mapping §8，本轮亲自抽帧实测，2 fps、1280×720）：
- 8.0 s / 9.0 s：单个可分离 puff 直径约 0.5–0.8 倍羊身长（8.0 s：小 puff 宽 35、羊宽 64 → 0.55 倍；9.0 s：左端 puff 宽 50、羊宽 60 → 0.83 倍；个别 1.1 倍的框是两个 puff 并在一起，不取）；羊身长按 Cocos 68 单位计，单个 puff 目标直径 34–54 单位，取中值 45。
- 9.0 s：清晰可见的尾巴约 1.7 倍羊身长（领头羊后约 137 px ≈ 1.2 s 行程），另有更淡的老 puff 向更远处延伸；puff 间距约 0.5–0.9 倍羊身长（137 px 内 2–3 个 distinct puff）。
- 10.0 s / 17.0 s：羊跑过后约 2–3 秒内散尽（10.0 s 谷仓段路面已清；17.0 s 羊停下后路面基本无尘）。
- 全程：尘土贴地，没有上飘；白色、边缘柔和，无硬球感。

| 项 | Trail 值 | 依据 |
|---|---|---|
| startSize | 45，范围 [20, 70] | 0.66 倍羊身长；大小随机沿用配方 ±55% |
| startLifetime | 2.5 s，范围 [1.6, 3.4] | 寿命随机沿用配方 ±35%；2–3 秒散尽与 10.0 s / 17.0 s 观测一致 |
| rateOverTime | 0 | 拖尾不用按时间发射 |
| rateOverDistance | 0.022（每 45 单位一个 puff） | 间距 = 45 单位 ≈ 0.66 倍羊身长，对应视频间距 0.5–0.9 倍；按距离布点则间距与速度无关，慢跑也不挤成一团 |
| startSpeed（上） | 5，范围 [3, 8] | 视频拖尾完全贴地、无上飘；只给微小初速防贴地穿帮，上升不到 1 单位 |
| radiusSpeed（径向） | 15 | 轻微散开；视频 puff 基本留在路径上，不向外窜 |
| forceOvertime Y | −44 | 与 Halo 相同（重力权重 0.08 换算） |
| dampen | 0.06 | 与爆发系统同值（§2.4） |
| 不透明度年龄曲线 | 0.00→0.00，0.06→0.40，0.35→0.33，0.65→0.19，0.90→0.00，1.00→0.00 | Halo 曲线按 0.40/0.30 等比放大：视频 puff 白色、清晰可见，比 Halo 更实，但不及 Core 的 0.62 |
| 形状 | Circle，半径 25，全盘面 | 与爆发系统同盘；puff 落在羊脚下路径 ±25 单位内 |
| capacity | 128 | 900 单位/s 时约 20/s × 2.5 s = 50 个同时存活，留余量 |

与爆发系统的关系：Trail 只负责疾跑拖尾，不参与起跳/落地爆发；爆发仍由 Core/Halo 的 `emit()` 做。视频里没有跳跃的羊，起跳/落地爆发在视频中**没有对应形态**，其数值沿用 Blender 配方（mapping §8 G0），不得说成“视频验证过”。

## 3. 挂载方式与触发关系

### 3.1 节点树（新增，不改现有节点）

```
Game（现有节点，不改）
└── DustFx（新增普通 Node，位置 (0, 0, 0)；挂 DustParticles 组件）
    ├── DustCore（新增 Node，挂 ParticleSystem，按 §2.2 Core 参数配）
    ├── DustHalo（新增 Node，挂 ParticleSystem，按 §2.2 Halo 参数配）
    └── DustTrail（新增 Node，挂 ParticleSystem，按 §2.6 Trail 参数配）
```

- `DustParticles` 组件的 `core` / `halo` / `trail` 三个槽在 Inspector 里拖入上述三个 ParticleSystem 节点。
- 发射器位置规则：`DustFx` 节点本身就是发射器。**爆发时先把 `DustFx` 移到爆发点再 `emit()`；拖尾时每帧把 `DustFx` 跟到羊脚下。**因为 simulationSpace = WORLD，已发出的粒子留在世界坐标里不动，不会跟着节点走。
- Z 位置：`DustFx` 的 z 取 +2（朝相机方向 2 单位，约 3.6 cm），避免广告牌与羊脚/地面同一深度面互相裁切；粒子材质 depthWrite 关、depthTest 开。z 取值是经验初值，真机目视后调（见 V-L2）。
- 性能相关：三系统共用一张贴图、同一个内置粒子材质，理论上是 3 个 Draw Call（见 §5）。

### 3.2 三种触发（调用方与现有代码的对应关系）

| 触发 | 调用点（现有代码位置，只读核对） | 新调用 | 发射点 |
|---|---|---|---|
| 起跳爆发 | `GameFlow.onTouchEnd`（`GameFlow.ts:256`），发射成立后 `sheep.onLaunch()` 旁（`:306`） | `dust.burstTakeoff(this.pos.x, this.pos.y)` | 羊起跳时的接地点；全量（Core 300 / Halo 150），不随拉力缩放（可选项见下） |
| 落地爆发 | `GameFlow.handleStepOutcome`（`GameFlow.ts:350`），`out.landImpact > 0` 分支（`:359-364`） | `dust.burstLanding(out.pos.x, out.pos.y, Math.min(1, out.landImpact / 800))` | **羊实际落点**，不是配方里的固定 (0, −2.2)；现代码已用 `groundBelow` 查询落地点顶面（`GameFlow.ts:361-364`，`?? 60` 只作兜底），本方案沿用该取点方式（x-40、y+10），只替换 `fx.dust` 的 emoji 实现；强度公式沿用现有 `min(1, landImpact/800)`，`landImpact < 120` 时现有代码不播尘土，本方案沿用该门限（`burstLanding` 内部 intensity <= 0 时不发射） |
| 疾跑拖尾 | 同上 `handleStepOutcome`，每步调用（新增 3 行，见 `DustParticles.ts` 头部注释的接线示例） | `dust.setTrailActive(out.speed, out.pos.x, out.pos.y)` | 羊脚下，连续发射 |
| 推箱 | `crate-push` 事件分支（`GameFlow.ts:385-387`） | `dust.burstLanding(this.pos.x, this.pos.y, 0.8)` | 羊当前位置（羊就在箱子旁），强度沿用现有 0.8；y 沿用现代码的 `gy + 10` 取点（`GameFlow.ts:371`，groundBelow 查询），不是写死 60 |

- 起跳爆发是否随拉力缩放：未定。现有发射门限下最小拉力 power ≈ 0.0923 已能起跳；本方案起跳一律全量爆发（简单、可验证），拉力缩放列为真机调参可选项（在 `burstTakeoff` 里按 power 缩放数量，代码未实现该选项），不作为默认行为。
- 落地爆发与现有效果的衔接：`sheep.onLand()`（落地压扁动画）与 `fx.dust` 的调用顺序不变，尘土只替换 `fx.dust` 这一路；`EffectsView.dust()`（`EffectsView.ts:54-55`）的 emoji 实现本轮不动，等 ChatGPT 审核通过、Windows 验证通过后再由实施方替换（本轮交付物里没有任何一行改现有工程文件）。
- 防重入：同一帧内多次落地只播一次（`landImpact > 0` 每步只出现一次，天然满足）；起跳与落地若同帧发生（弹簧连跳），两次 `emit()` 互不干扰。

### 3.3 拖尾的贴地门（关键推导）

`StepOutcome` 没有“贴地”标志，但拖尾只应在羊贴地滑行/低空掠过时出现，不能在半空抛物线顶端也拖一条云。门条件用已有字段推导：

```
trailActive = (speed >= 650) && (pos.y <= lastGroundY + 68)
```

- `speed >= 650`：沿用速度线阈值（`GameFlow.ts:356`），冲得够快才拖尾。
- `pos.y <= lastGroundY + 68`：羊接地点高度在“上一次实际触地高度 + 一个羊身（68）”以内。`lastGroundY` 由 `DustParticles` 内部维护：每次 `burstLanding` 时记为当次落点 y；每次 `burstTakeoff`（新一轮起跳）时记为起跳点 y。初值取关卡出生点 y。
- 为什么不用关卡地面数据查表：地面高度按地形段分段变化（旗丘顶 240；未填 top 的段默认 60，见 `level-ground.ts` 的 `landingTop`），查表要依赖关卡数据结构版本（`terrains` 的 `top` 字段），而 `lastGroundY` 只依赖 `StepOutcome`，与关卡版本无关。代价是：羊从高处浮岛起跳后、`lastGroundY` 仍是旧值时，门会偏宽松（可能在浮岛上方多拖一小段尾），属于可接受的保守偏差，记入 `unverified-checklist.md` V-L3。
- 拖尾速率：Trail 系统按距离布点，`rateOverDistance = 0.022`（每 45 单位一个 puff，见 §2.6）；`rateOverTime = 0`。按 900 单位/s 的典型冲刺速度，约 20 个/s；2.5 s 寿命下拖尾同时存活约 50 个（已计入 §5 峰值）。速度变化时 puff 间距不变——慢跑不会挤成一团，快跑不会拉成虚线。

## 4. 回退方案：ParticleSystem 不可用或性能不达标时

分两档，按“先试 A，A 不行再试 B”的顺序。两档都用本目录的 `dust-soft-disc.png`，都不需要粒子系统。

### 4.1 A 档：贴图四边形池（推荐回退）

- 做法：`DustFx` 下挂 10 个四边形节点（MeshRenderer + 单位四边形网格 + 透明材质 + `dust-soft-disc.png`），由同一个 `DustParticles` 思路的池化组件驱动（回退组件不在本轮交付内，只给规格；若 ChatGPT 要求，本轮后可补）。
- 爆发：一次取 6 个（Core）+ 4 个（Halo），在爆发点 25 单位半径内随机布点；初尺寸 Core 6.1 / Halo 15.6，2.0/2.5 s 内尺寸 ×1.6、向外漂移约 30 单位、alpha 按 §2.2 同一条年龄曲线淡出；到期回收。
- 拖尾：池子只有 10 个、每 puff 活 2 s，持续 spawn 上限 5/s，900 单位/s 下 puff 间距 180 单位——**拖尾只能是稀疏 puff 串，做不出连续云**。这是 A 档的硬上限，如实记录，不粉饰。
- 为什么不用 `cc.Sprite`：Sprite 是 2D 组件，在 3D 场景里要另配 2D 相机/渲染层，且与 3D 羊的深度排序会错乱；四边形 MeshRenderer 走同一条 3D 渲染管线，深度关系正确。
- 成本对比（全部 [估算]）：Draw Call 最多 10（同材质同贴图的四边形是否合批由引擎决定，不 claim）；内存 = 贴图 256 KB + 10 节点/材质实例，小于 0.5 MB；CPU 每帧只做 10 个节点的位移/缩放/alpha，无逐粒子模拟。

### 4.2 B 档：单 puff 膨胀（最省方案）

- 做法：每次爆发只用 1 个四边形，从 6 单位胀到 60 单位、alpha 按 Core 曲线 2 s 淡出；并发爆发不超过 3 个。
- 代价：完全丢失“核心+外围”分层，云团变一个均匀大圆斑，只比 emoji 好一点。只在 A 档也被证明跑不动时用。
- 成本（[估算]）：Draw Call +1～3；内存只有贴图 256 KB。

### 4.3 回退判定标准

- ParticleSystem 方案在真机上满足以下任一即判不达标、切回退：① 单局帧率比无尘土基线跌 5 fps 以上（同一台机器、同一关卡、同一起跳复测）；② 肉眼可见卡顿或粒子闪烁/黑块；③ 微信小游戏包体或内存预算被击穿（尘土自身 < 1 MB，见 §5，击穿只可能来自叠加效应，以实测为准）。
- 切回退不需要改触发点：`burstTakeoff / burstLanding / setTrailActive` 三个调用签名在 A/B 档里保持不变，只换 `DustFx` 下面的实现节点。

## 5. 性能估算（全部 [估算]，须 Windows 真机验证）

| 项 | 估算值 | 推导 |
|---|---|---|
| Draw Call | +3（Core、Halo、Trail 各 1） | 每个 ParticleSystem 一次绘制；三系统共用贴图与材质；拖尾复用 Trail 系统，不新增 |
| 同时存活粒子（峰值） | Core 650，Halo 330，Trail 50 | Core：起跳 300 + 落地 350 = 650（v2 修订：拖尾不再占用 Core）；Halo：150 + 180 = 330；Trail：900 单位/s ÷ 45 × 2.5 s ≈ 50。起跳与落地间隔 1.5 s、寿命 2.0–2.5 s，故两处爆发会重叠存活，按最坏情况全加 |
| capacity 设置 | Core 1024，Halo 512，Trail 128 | 峰值向上取整到 2 的幂，留约 15% 余量；`capacity` 超限时多余粒子会被丢弃（先发先丢还是后发先丢，见假设 A7，须核实） |
| 内存 | < 1 MB | 粒子缓冲 (1024+512+128) × 约 330 B/粒子 ≈ 0.55 MB（CPU 属性 + GPU 广告牌顶点，系数为经验值）+ 贴图 256×256 RGBA = 256 KB；合计约 0.8 MB |
| CPU | 每帧约 1400 个粒子更新，可忽略 | 60 fps 下 890+480 个粒子的位置/速度/透明度更新是纯 CPU 数组运算，量级远小于一帧预算；但微信小游戏低端 Android 机是风险点，须真机测帧率 |
| Overdraw | 云团中心约 10–20 层半透明叠加 | Halo 峰值 alpha 0.30、Core 0.62，单 puff 面积小；最坏情况（落地 530 个 puff 挤在 58 单位半径内）中心区域叠加层数估算 10–20 层；若帧率跌，先降 Halo 数量（180→120）再降 Core |
| 包体 | 贴图 15,766 B + 代码约 18 KB | `dust-soft-disc.png` 实测 15,766 B（SHA 见交付清单）；`DustParticles.ts` 实测 18,490 B 源码，编译后更小 |

- Blender 侧的“透明反弹 64 次防黑斑”在 Cocos 里没有对应问题：Cocos 是标准 alpha 混合，没有反弹次数上限；但若材质被误设为不透明或 AlphaTest，圆盘会变成硬方块（见 §7 假设 A9，Windows 必查项）。
- 与整关预算的关系：第一关完整 3D 实景的 Draw Call 估算已是 281（超自定 60 目标，见主线生产记录），尘土 +3 是增量中的小头，但仍须计入 M1 实测总数，不单独豁免。

## 6. 贴图 `dust-soft-disc.png`（本目录已生成，可直接用）

- 生成脚本：`make-dust-texture.py`（本目录），PIL 10.2.0 生成，256×256 RGBA，15,766 B，SHA-256 `ada99ab28c01fe5262c9cf0774f0d4695d57c09a722334923c16dac121b1ade3`。
- 映射：RGB = (247, 245, 237)（配方 Principled Base Color (0.97, 0.96, 0.93)）；alpha(r) = EDGE(sqrt(1−(r/R)²))，EDGE 曲线 0.00→0.00、0.35→0.55、0.70→0.90、1.00→1.00 线性插值——即把 Blender 小球的“中心实、边缘虚”烘进一张圆盘贴图。
- 自检（脚本内含，7 个采样点全部通过，误差 ≤ 0.02）：中心 alpha 1.00，r=0.30R 处 0.984，r=0.65R 处 0.922，r=0.80R 处 0.796，r=0.90R 处 0.639，r=0.95R 处 0.475，边缘 0.00。重跑脚本可复现。
- 用途：ParticleSystem 主贴图（§2）与回退四边形贴图（§4）共用一张，不另出 Core/Halo/Trail 三张。

## 7. API 假设清单（全部“待 T0 验证”，不是已确认事实）

本机无 Cocos Creator 编辑器、无引擎源码副本，下列 API 形状按 Creator 3.8 常规写法与测试工程已有代码推断，`DustParticles.ts` 的 `applyConfig()` 按此清单写。Windows 上第一件事就是逐项核对（见 `unverified-checklist.md` V-A1–V-A10）；任一项不符，先改代码再测，不得把“能跑通 tsc”当成“能在 Creator 里跑”。

- A1：`ParticleSystem.emit(count)` 存在，可单发指定数量的粒子。否则改用 `rateOverTime` 抬高 0.2 s 再降回的办法（见代码内 fallback 注释）。
- A2：`rateOverTime` 是可写的每秒发射数；`loop=false, duration=3600, play() 一次` 后，改 `rateOverTime` 即生效，无需重播。
- A3：`startLifetime / startSpeed / startSize` 是 `CurveRange`，可用 `mode = TWO_CONSTANTS` + `constantMin/constantMax` 表范围。
- A4：`shapeModule` 有 Circle 类型与 `radius / radiusThickness / arc / angle / emitFrom / alignToDirection / randomDirection / randomPosition / radiusSpeed`；`radiusSpeed` 是沿圆盘半径向外的速度分量。
- A5：粒子重力常量约为 (0, −9.8, 0) 单位/s²（故 §2.3 不用 gravityModifier 直抄值）；`forceOvertimeModule` 有 x/y/z 三条 Curve，可给恒定加速度。
- A6：`limitVelocityOvertimeModule.dampen` 的语义（每帧比例 vs 每秒系数）未定；§2.4 的 0.06 按“每帧比例”假设给出。
- A7：`capacity` 超限时的丢弃策略未定（先发先丢/后发先丢/随机）。
- A8：`duration = 3600` 是否被编辑器接受未定；不接受时改 loop=true + duration=60。
- A9：内置粒子材质的混合模式、depthWrite、主贴图槽位（`renderer.mainTexture / mainMaterial`）名称未定；须在 Inspector 里亲眼确认是透明混合，否则圆盘变硬方块。
- A10：`colorOvertimeModule.color` 是 `Gradient`，可用 `colorKeys / alphaKeys` 数组赋值；`simulationSpace = WORLD` 时粒子不跟随节点移动。
- A11：`rateOverDistance` 按发射器节点的世界位移累计（节点每帧跟到羊脚下即产生位移）；Trail 系统 `play()` 后 `rateOverDistance` 在 0 与 0.022 之间切换即生效；`rateOverDistance` 为 0 时不发射。

## 8. 未声称事项

- 未做 Cocos Creator / 真机验证；本方案所有数值都是从 Blender 配方换算或推导的，**不是实机效果**。
- 未声称尘土已达到《羊羊大师》标准；观感须用户看动态视频、ChatGPT 审核后判定。
- 未改网格、骨骼、蒙皮、材质、玩法、物理、碰撞；未碰正式工程、测试工程、V2.0/V2.1 原件（只读核对：V2.1 GLB SHA 已核对一致，见 §1；V2.0 GLB 本轮未用到，只读对照未动）。
- 未验证清单见 `unverified-checklist.md`；Blender → Cocos 逐项对照见 `dust-blender-to-cocos-mapping.md`。
