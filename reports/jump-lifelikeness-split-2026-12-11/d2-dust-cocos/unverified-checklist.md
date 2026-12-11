# D2 未验证清单：须 Windows 真机验证的项（2026-12-11）

- 原则：本清单每一项在 Windows Creator 3.8.6 + 真机验证通过之前，都是“未验证”，不得在汇报、记忆或审查材料里写成已验证、已达标、已通过。
- 观感是否达到《羊羊大师》标准，须用户看动态视频、ChatGPT 审核后判定；本清单只列“怎么验”，不代判。
- 视频对照源：`~/workspace/user/media_library/video/c3/c3266fd47a0a0443f2d75337f54182bbf794db5dc8a03ac6d240b37fd4694a7e.mp4`（20.1 秒）；本轮抽帧 `/tmp/yyshi-d2/f_001–f_040.png`（2 fps，1280×720）。碰撞头晕画面未在本轮抽帧中确认，不列入本清单。

## V-K：换算系数（所有尺寸参数的前提）

| 编号 | 验证项 | 方法 | 通过标准 | 状态 |
|---|---|---|---|---|
| V-K1 | K = 55.7 是否成立 | 真机上量羊视觉高度（逻辑单位）：Creator 里量羊节点包围盒高，或截图量羊屏高反推 | 实测羊高 68 ± 10% → K 不变；否则 K = 实测羊高 / 1.2213 重算，全部派生尺寸跟着变（只改 `DUST_SCALE_UNITS_PER_METER` 一个常量） | 未验证 |
| V-K2 | 相机交叉核对 | 同一画面量羊屏高占比 | 与阶段二估计 8.4% 在同一量级（6–10%）；差太多时优先信实测羊高（V-K1），相机估算只作旁证 | 未验证 |

## V-A：API 假设（DustParticles.ts 末尾 A1–A11，Windows 上第一件事逐项核对）

| 编号 | 假设 | 核对方法 | 不符时的处理 |
|---|---|---|---|
| V-A1 | `emit(count)` 存在 | 空场景挂一个 ParticleSystem，运行时调 `emit(10)`，看是否出 10 个粒子 | 改 fallback：`rateOverTime = count/0.2` 发 0.2 秒再降回 0（见代码内注释） |
| V-A2 | 改 `rateOverTime/rateOverDistance` 即生效，无需重播 | Trail 系统 play 后切 rate，看拖尾是否跟随启停 | 改每次启停都 `play()`/`stop()`（注意 stop 是否清粒子） |
| V-A3 | startLifetime/startSpeed/startSize 是 CurveRange（TWO_CONSTANTS + min/max） | Inspector 里看三个字段是否为范围输入；代码赋值后读回核对 | 改 Inspector 手填，代码里只写单值 constant |
| V-A4 | shapeModule 有 CIRCLE + radius/radiusThickness/arc/emitFrom/alignToDirection/randomDirection/randomPosition/radiusSpeed；radiusSpeed 为径向速度 | Inspector 对照；改 radiusSpeed 看粒子是否向外扩散 | radiusSpeed 不存在时：改用 Sphere 形状压扁，或用 velocityOvertime 横向分量近似 |
| V-A5 | 粒子重力常量约 (0, −9.8, 0)；forceOvertimeModule 有 x/y/z | 读 3.8.6 引擎源码（或文档）确认常量；设 forceY = −44 看粒子是否贴地 | 常量不是 9.8 时：forceY 按“目标加速度 = 权重 × 常量 × K”重算 |
| V-A6 | dampen 语义（每帧比例 vs 每秒系数） | 固定 radiusSpeed，dampen 分别取 0.03 / 0.06 / 0.12，量 1 s 平均半径 | 按 V-T1 目标反推有效值；若 dampen 是每秒系数且上限 1 仍不够，改降 radiusSpeed |
| V-A7 | capacity 超限丢弃策略 | 故意把 capacity 设小（如 10）发 300 个，看丢的是先发还是后发 | 先发先丢可接受（旧云先散）；后发先丢则须把 capacity 留更大余量 |
| V-A8 | duration = 3600 可接受 | Inspector 填 3600，看是否报错/截断 | 改 loop=true + duration=60（每 60 秒清空一次，一局 1–3 分钟最多 2 次，可接受） |
| V-A9 | 内置粒子材质为透明混合、depthWrite 关；renderer.mainTexture/mainMaterial 槽位名 | Inspector 亲眼确认混合模式与贴图槽；画面确认圆盘不是硬方块 | 材质不对时换材质或改 mainMaterial 赋值；圆盘变方块即本项不通过 |
| V-A10 | colorOvertimeModule.color 是 Gradient（colorKeys/alphaKeys）；WORLD 空间粒子不跟随节点 | 代码赋值后读回；移动 DustFx 节点，已发粒子是否留在原地 | 改 Inspector 手填渐变；WORLD 不生效时改 Local + 发射器不动（拖尾改由 GameFlow 每帧把粒子系统瞬移到羊脚下——会拖尾断裂，须重新设计） |
| V-A11 | rateOverDistance 按节点世界位移累计；0 ↔ 0.022 切换生效 | Trail 系统 play 后，拖动 DustFx 节点，看是否按距离出粒子；停下是否停发 | 改 rateOverTime + 速度换算（rate = speed/45，每步更新） |

## V-T：爆发量测目标（Blender 实测 → Cocos 目标）

| 编号 | 验证项 | 方法 | 通过标准 | 状态 |
|---|---|---|---|---|
| V-T1 | 扩散半径 | 录屏起跳/落地爆发，逐帧量云团平均半径 | 1.0 s 时平均半径 ≈ 32 单位（配方 0.57 m）；2.0 s 时最大半径 ≈ 58 单位（配方 1.05 m）；误差 ±30% 内可接受，超了调 dampen 或 radiusSpeed | 未验证 |
| V-T2 | 贴地高度 | 侧视截图量云团平均高度 | 平均高度 3–6 单位（配方 0.05–0.10 m）；明显上飘时降 startSpeed 或加大 \|forceY\| | 未验证 |
| V-T3 | 滞留与消散 | 录屏量云团可见时长 | 1.4 s 仍可见；3.5 s 只剩淡淡白雾（配方 f34/f84）；突然消失即不通过 | 未验证 |

## V-V：视频对照（《羊羊大师》录屏，mapping §8）

| 编号 | 验证项 | 方法 | 通过标准 | 状态 |
|---|---|---|---|---|
| V-V1 | 成团：离散 puff 串，不是连续烟柱 | 真机疾跑录屏，与视频 8.0 s / 9.0 s 并排看 | 拖尾由一个个可分辨的 puff 组成，间距看得见；拖成一条均匀烟柱即不通过（调小 rateOverDistance 或加大 startSize） | 未验证 |
| V-V2 | 拖尾：沿路径滞留成串 | 真机疾跑录屏，量清晰尾巴长度 | 清晰段约 1–2 倍羊身长 + 淡段延伸；尾巴跟着羊走（粒子不留在原地）即不通过（查 simulationSpace） | 未验证 |
| V-V3 | 消散：柔和变淡、无跳变 | 慢放羊停下后 3 秒内的画面 | 逐渐变淡消失；突然整团消失即不通过（查 alpha 曲线 90% 归零点与寿命） | 未验证 |
| V-V4 | 颗粒感：边缘柔和、无硬球、无平盘感 | 真机近景截图（相机推近或羊放大时） | 单个 puff 是柔边白团，无硬边、无球体明暗、无圆盘轮廓；出现硬边即不通过（查贴图 alpha 与材质混合） | 未验证 |
| V-V5 | 贴地：无上飘 | 真机侧视截图 | 尘土贴在地面线上，不上飘；明显上升即不通过（降 Trail startSpeed） | 未验证 |
| V-V6 | 观感总判：是否达到《羊羊大师》标准 | 用户看真机动态视频 + ChatGPT 审核 | 由用户与 ChatGPT 判定；本清单不代判 | 未验证 |

## V-F：挂载、跟随、触发（功能项）

| 编号 | 验证项 | 方法 | 通过标准 | 状态 |
|---|---|---|---|---|
| V-F1 | 导入：三个 ParticleSystem + 贴图能进工程 | Windows Creator 导入 `dust-soft-disc.png`，建 DustFx/DustCore/DustHalo/DustTrail 节点，挂 DustParticles.ts | 无报错、无缺失引用；Inspector 参数与 plan §2 一致 | 未验证 |
| V-F2 | 显示：爆发可见 | 测试场景起跳/落地各一次 | 起跳、落地、推箱三处都有尘土；无尘土即查 V-A1/V-A9 | 未验证 |
| V-F3 | 跟随：拖尾跟羊脚、粒子留原地 | 疾跑录屏 | 拖尾从羊脚下生出，旧 puff 留在跑过的路上；旧 puff 跟着羊走即不通过 | 未验证 |
| V-F4 | 触发：三处调用点 | 按 plan §3.2 接线后逐项触发 | 起跳爆发、落地爆发（强度随 landImpact 变）、推箱、拖尾启停四项都对；落地 y 用实际落点（高地上尘土不飘空、不埋地） | 未验证 |
| V-F5 | 贴地门：空中不拖尾 | 高抛后下落段录屏 | 羊在抛物线顶端时无拖尾；全程拖尾即不通过（查 lastGroundY 门） | 未验证 |
| V-F6 | 回退切换 | 按 plan §4.3 判定标准复测 | ParticleSystem 不达标时切 A 档（四边形池）或 B 档（单 puff），触发签名不变 | 未验证 |

## V-P：性能（全部 [估算]，须真机实测）

| 编号 | 验证项 | 方法 | 通过标准 | 状态 |
|---|---|---|---|---|
| V-P1 | Draw Call | Creator Stats / 真机帧调试 | 尘土 +3（Core/Halo/Trail 各 1）；超了查是否每系统多次绘制 | 未验证 |
| V-P2 | 帧率 | 同一台真机、同一关卡、同一起跳，有尘土 vs 无尘土基线复测 | 单局帧率跌 ≤ 5 fps；跌超了先降 Halo 数量（180→120），再考虑回退 | 未验证 |
| V-P3 | 内存 | 真机内存监测 | 尘土 < 1 MB（粒子缓冲约 0.55 MB + 贴图 256 KB） | 未验证 |
| V-P4 | Overdraw | 目视 + 帧率 | 云团中心无明显卡顿；卡顿时降 Halo alpha 峰值或数量 | 未验证 |
| V-P5 | 低端机 | 微信小游戏低端 Android 真机复测 V-P2 | 同 V-P2 标准；低端机不达标即切回退（plan §4.3） | 未验证 |

## 已验证（本轮实际做过的）

| 项 | 证据 |
|---|---|
| V2.1 GLB SHA 与任务书一致 | `sha256sum`：`01fbb4ea8285692b08cd36f2b807d72aacb1180bddd4446e5ed759d69174738f`；包围盒 X 1.2214 / Y 1.2213 / Z 1.3532 m（脚本实测） |
| 触发点位置（只读） | 当前测试工程 `GameFlow.ts:256` 起跳（onLaunch `:306`）、`:350` handleStepOutcome、`:359-364` 落地、`:385-387` 推箱、`:356` 速度线阈值；`sprint-stepper.ts:49-70` StepOutcome 字段与 `:274-278` landImpact 语义；`sheep-data.ts:42` 蓬松羊半径 34；落地/推箱 y 已用 groundBelow 查询（`GameFlow.ts:361-364`、`:371`），`?? 60` 只作兜底 |
| 贴图生成与自检 | `make-dust-texture.py`：256×256 RGBA，7 个采样点全部通过（误差 ≤ 0.02），SHA 见交付清单 |
| 视频抽帧与量度 | ffmpeg 2 fps 40 帧；8.0 s / 9.0 s 尺寸量度（visual_grounding bbox）；6.0–17.0 s 时间序列目视 |
| TS 静态检查 | tsc 5.6.3 `--noEmit --strict`，结果见交付清单（桩声明不是官方类型，不证明 Creator 编译通过） |
| 交付文件 SHA | 全部文件 sha256sum 已核对，见交付清单 |

## 未决事项

- D2 本轮只做方案与参考实现；是否接入、由谁接线、何时上 Windows 验证，等 ChatGPT 审核 + 用户批准。
- Trail startSize 45 / alpha 峰值 0.40 是视频中值估计（G2/G4），真机目视后可能调。
- dampen 0.06 的语义（V-A6）是本方案最大的不确定点之一：若语义与假设不符，扩散半径（V-T1）须重调。
- 回退 A 档的池化组件本轮未写（只给规格）；若 ChatGPT 要求，先补组件再验证。
