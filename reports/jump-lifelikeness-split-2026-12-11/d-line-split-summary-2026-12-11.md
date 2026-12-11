# D 线并行支线汇总报告 — 事件动画拆分（D1）+ 尘土 Cocos 粒子方案（D2）

- 日期：2026-12-11
- 状态：两线已完成，只写本地，未推送、未发 Release；停下等 ChatGPT 审核，不进入下一阶段。
- 归属：生命感与尘土“精致”标准是用户要求。用户原话（2026-12-10 首次提出、2026-12-11 再次确认）：“羊蹦跳不自然，太呆板，不蹦跳的时候就站着不动，不跳不跑像个死物。”尘土标准为用户 2026-12-10 21:32 原话：“你那个尘土和人家这个比真是一个天一个地，我需要达到那样的效果，我需要精致，而不是粗制滥造。”ChatGPT 遗漏处按用户要求补，两者都要满足；本规则只解决“要求不能丢”，不解决“批准可以省”。

## 一页摘要

- **D1 事件动画拆分已完成**：6.0 秒 jump_sample 拆为 7 个事件剪辑（待机/蓄力/起跳/空中/轻落地/衔接/重落地），新样板 GLB 14 动画 × 27 通道；原 6 剪辑 + jump_sample 与原件比对最大旋转差 ≤0.055°（协调员独立复核：0.038–0.055°，属重导批次噪声）；8 张抽帧目视通过；预览视频 6.75 秒（Workbench 灰阶，只证明运动）。
- **D2 尘土 Cocos 粒子方案已完成**：三系统设计（爆发 Core/Halo + 独立 Trail），换算系数 K = 55.7 单位/米（±25% 不确定度），参数逐项对照 Blender 配方与《羊羊大师》视频实测；TS 参考代码静态检查通过；贴图已生成。未接入任何工程。
- **D2 有一处实质性缺陷（见 §6，必须修正后才交 ChatGPT 审核）**：触发点核对读错了工程——引用的 `GameController.ts` / `EffectsController.ts` / `SheepController.ts` 在当前测试工程里不存在；“现代码落地 y 写死 60”的说法对现代码是错的，现代码 `GameFlow.ts:360-365` 早已用 `groundBelow` 查询取落地点顶面。粒子设计本身不受影响，但 §现状、§3 接线表、对照表相关行、代码头部注释、未验证清单 :75 必须改回当前测试工程的引用，删掉 y=60 的修法前提。
- **D1 最大的差距（见 §4）**：《羊羊大师》对照显示奔跑节奏是高频小碎步，我们的 `air_loop` 是 1 秒大跳弧线；且参考片的奔跑对应原版 `sprint`，本次未动 `sprint`——节奏重做须另立项 + ChatGPT 审核 + 用户批准。
- **观感是否达标，两线均不替用户与 ChatGPT 判定**，须用户看动态视频、ChatGPT 审核后判定。

## D1：事件动画拆分

生产目录 `hidden_files/jump-lifelikeness-split-2026-12-11/d1-event-split/`。

### 交付文件

| 文件 | 大小/行数 | SHA-256（协调员实测） |
|---|---|---|
| `sheep-v21-jump-split.blend` | 1,442,752 B | `56ae1119c4ebd4d7ac4f42b16e31a44dd4d1972a5e6823d17b0886058f67e176` |
| `sheep-v21-jump-split.glb` | 519,632 B | `db79a6d5cd395e45047a811f493847138e7704fde6aff858d07710a996e881ca` |
| `d1-event-split-preview.mp4` | 238,067 B，640×360、24 fps、162 帧、6.75 秒 | `105aa41bdac71cf809ba754a4db310a854cae811d57b84c4f75313c759fb97e9` |
| `d1-event-split.md` | 174 行 | `c8c3a7d7c1562a359f6a88b23db01407885e0bef525b84df27f3f98c30c73fc0` |
| `d1-frame-check.md` | 46 行 | `2801de5033195ed4ef944b6946ba03de8ee4c48dd323025612f7e07b223e2919` |
| `d1-sha-table.md` | 58 行 | `b4b0a8e132366deca87ba5c4898f8b04899caca7b4ba17f1ba42595bcbea4705` |
| `renders/` 8 张抽帧 PNG | — | 见 `d1-sha-table.md`（表内 16 行 SHA 已逐行程序复核全对）；协调员抽查：`d1_air_loop_f014.png` `341209d7…`、`d1_takeoff_f010.png` `5d9615eb…` |
| `d1-split-report.json` | 130 行 | `bd8616af43c492cab39545f2742d927b4d4e88faf540d21c685602978412eafc` |
| `d1-verify-glb-raw.txt` | 55 行 | `77231f1b77fd03adacdbd80ad43a59daf55170dcf59a1d245c3d4b5fc2af52c0` |
| `d1-blend-diff-raw.txt` | 19 行 | `a27722acfcb513fdfab91bf9b0aa5d829d5fd2bc85d8b1af31a9f565b8cbd9ba` |

### 7 个剪辑

| 剪辑 | 源帧 | 本地帧 | 时长 | 循环属性 |
|---|---|---|---|---|
| `idle_loop` 待机 | f1–12 | 1–12 | 0.50 s | 循环（起末逐值相同） |
| `charge_hold` 蓄力 | f13–34 | 1–22 | 0.92 s | 单次＋末帧保持（不循环；`charge` 原名已被原件占用） |
| `takeoff` 起跳 | f35–44 | 1–10 | 0.42 s | 单次 |
| `air_loop` 空中 | f45–64＋4 帧闭合尾 | 1–24 | 1.00 s | 循环（闭合尾末帧＝首帧，GLB 实测差 0.038°） |
| `land_light` 轻落地 | f65–80 | 1–16 | 0.67 s | 单次 |
| `link_jump` 衔接过渡 | f81–94 | 1–14 | 0.58 s | 单次 |
| `land_heavy` 重落地 | f117–134 | 1–18 | 0.75 s | 单次 |

衔接：统一 crossFade 0.15 秒建议（未验证）；实测台阶两处——`link_jump` 末→`takeoff` 起约 4.8°、`air_loop` 末→`land_heavy` 起约 3.7°（均因规范剪辑取第一跳、演示第二跳起姿不同；默认 crossFade 掩盖，或另切 `takeoff2` 作衔接变体，待裁决）。

### 已验证（D1）

- 新剪辑 vs 源段落：GLB 逐采样旋转最大差 0.036–0.093°、平移/缩放 0.0；`.blend` 逐帧求值最大差 ≤0.11°（细分裁剪法；v1 插值法曾达 2.49°，已废弃重做）。
- 原件未动：GLB 原 6 剪辑＋`jump_sample` 平移/缩放差 0.0、旋转差 ≤0.055°，已用对照实验证明不是拆分造成（同一命令重导未拆分原件，得出完全相同的偏差，属重导批次噪声）。协调员独立复核：原 6 剪辑 vs V2.1 GLB 旋转最大差分别为 charge 0.047°、idle 0.040°、intro 0.046°、landing 0.038°、respawn_sheepish 0.050°、sprint 0.054°；jump_sample vs 样板 GLB 0.055°，与上报一致。
- 结构未变：40 节点 / 29 网格 / 6,057 顶点 / 5,932 tris / 1 skin / 5 材质，与 V2.1 一致。
- 8 张抽帧目视全部通过：无炸开、无零件脱落；轻/重落地压扁深浅分明。
- 途中修掉的真问题（已记入文档 §5）：v1 新剪辑取名 `charge` 顶替原件（原件变 `charge.001`）——废弃重做，改名 `charge_hold`；边界插值致段内偏差 2.49°——改精确 Bezier 细分裁剪（de Casteljau），降到 ≤0.11°；渲染相机滚转 90°——改 `to_track_quat('-Z','Y')`；Workbench 崩溃缺 `libEGL.so.1`——VM 替换后 dpkg 包丢失，按 AGENTS.md 办法重装恢复。

## D2：尘土 Cocos 运行时粒子方案

生产目录 `hidden_files/jump-lifelikeness-split-2026-12-11/d2-dust-cocos/`。

### 交付文件

| 文件 | 大小/行数 | SHA-256（协调员实测） |
|---|---|---|
| `d2-dust-cocos-particle-plan.md` | 231 行 | `75f8e2248130e367b57b6675d8bde134bd10ccb79e47628ef5af974cb03d18d0` |
| `dust-blender-to-cocos-mapping.md` | 158 行 | `443ea62c56c0a5f0f2c87f277f3a99164df07dd552d2706d97546b6539acdafe` |
| `unverified-checklist.md` | 86 行 | `d5709bdbe6ea6f5d5450c8478f101e84149d9d6265fae955e35cf7683b9026c5` |
| `DustParticles.ts` | 339 行 | `6ba6fbc44781615d4b4c47a09b6e6ed8472e2e9fd1f173f4245a730b001d5f92` |
| `cc-stub.d.ts` | 133 行 | `479962d1b423b349875e4e7cd942c07207c` |
| `dust-soft-disc.png` | 15,766 B，256×256 RGBA | `ada99ab28c01fe5262c9cf0774f0d4695d57c09a722334923c16dac121b1ade3` |
| `make-dust-texture.py` | 71 行 | `e481d7d5a774ece8bbe0573f5e3fc08f4577c654cd5501e078a3981833d6af99` |

### 关键设计

- **换算系数 K = 55.7 单位/米**：V2.1 GLB 包围盒实测羊高 1.2213 m，Cocos 羊视觉高 ≈ 碰撞直径 68 单位（蓬松羊半径 34，`sheep-data.ts:42`——该引用经协调员核对，当前测试工程 `sheep-data.ts:42` 确为 `radius: 34`），K = 68/1.2213；相机交叉核对差约 25%，K 不确定度至少 ±25%，只改一个常量即可重算。
- **三系统**：爆发 Core（300/350 个、6.1 单位、寿命 2.0 s）+ Halo（150/180 个、15.6 单位、2.5 s）沿用 Blender 配方；拖尾独立为 Trail 系统（单层大 puff 45 单位、每 45 单位布一个、寿命 2.5 s、按距离发射 `rateOverDistance`）。
- **v2 改动原因（视频实测）**：视频拖尾是离散大 puff 串——单个 puff 0.5–0.8 倍羊身长、间距 0.5–0.9 倍羊身长；v1 的密小 puff（每 7.5 单位一个、6–16 单位）会拖成连续烟柱，对不上视频，故拆出独立 Trail 系统。
- **两个“不能直抄”的坑已在方案里排掉**：重力权重 0.08–0.10 照抄会让尘土上升约 680 单位，改用 forceOvertime Y = −55/−44；Drag 0.15–0.25 不能直抄（Blender 靠地面摩擦减速，Cocos 无地面碰撞），dampen 起始值 0.06 是按实测扩散反推的。
- **回退**：A 档四边形池（10 个，拖尾只能做到稀疏 puff 串，如实记录）、B 档单 puff 膨胀；判定标准写清（帧率跌 5 fps 以上即切）。
- **性能 [估算]**：Draw Call +3，峰值存活 Core 650 / Halo 330 / Trail 50，内存 < 1 MB，包体贴图 15,766 B + 代码 18,490 B。

### 已验证（D2）

- V2.1 GLB SHA `01fbb4ea…`、V2.0 GLB SHA `96e75c59…` 与任务书一致，两原件只读未动。
- TS 静态检查：协调员用 stub 头部注明的完整命令重跑，`tsc --noEmit --strict --target ES2020 --module CommonJS --moduleResolution node --experimentalDecorators --lib ES2020,DOM --skipLibCheck cc-stub.d.ts DustParticles.ts`，`TSC_EXIT=0`（TypeScript 5.6.3）。注意：协调员前两次重跑用了缺 flag 的命令（缺 stub 文件、缺 `--experimentalDecorators`）而报错，是协调员调用不对，不是代码问题；桩声明不是 Creator 官方类型，不证明 Creator 编译通过，已注明。
- 贴图自检通过；`dust-soft-disc.png` 经协调员核实为真实 256×256 RGBA PNG。
- 视频抽帧与量度：6.0–17.0 s 时间序列目视 + 8.0 s / 9.0 s bbox 量度；碰撞头晕画面未在本轮抽帧中确认，未引用。
- **不声称尘土已达到《羊羊大师》标准**；观感须用户看真机动态、ChatGPT 审核后判定。起跳/落地爆发在视频中无对应形态（视频的羊只跑不跳），其数值沿用 Blender 配方，不得说成视频验证过。

## 《羊羊大师》视频对照（单列一节）

### 协调员亲自抽帧的证据

- 视频本地已找到：`~/workspace/user/media_library/video/c3/c3266fd47a0a0443f2d75337f54182bbf794db5dc8a03ac6d240b37fd4694a7e.mp4`，36,966,697 B，1920×1080 HEVC，30 fps，599 帧，20.12 秒（ffprobe 已核实）。此前线 D 所称“本地未找到”是错的，文件一直在 media_library 里。
- 协调员抽帧：2/5/8/11/14/17 秒 6 帧（`/tmp/yyshi/f2、f5、f8、f11、f14、f17.png`），已逐帧看过。D1 另做整秒抽帧（s8.png MD5 与协调员 f8.png 相同，`44ae0664abd1b12e7175b687e5f1639f`，协调员独立复核一致，确为同一帧）；D2 另做 2 fps 全片 40 帧。
- 协调员所见：手机录屏《羊羊大师》第 2 关，高角度俯视；一群圆滚滚的白羊/黑羊在围栏草地里，腿很小基本藏在毛里；黑羊跑得最快，沿顶部土路向谷仓方向涌，身子一上一下地颠；尘土（f8 最清楚，约 8 秒）是白色柔软 puff，一团一团拖在奔跑羊身后、沿土路成串，羊跑过后留在原地慢慢散掉，跑得最快的黑羊身后最明显；f14 谷仓口白羊带尘土、“连击×10”；f17“连击×12”、羊群基本停下、尘土大多散去。
- **碰撞头晕画面（头顶冒星星、短暂晕眩）：协调员抽的 4 帧里没直接看到；D1 另做 2 fps 全片 41 帧＋4 fps 裁剪 2–14 秒 48 帧加密抽帧仍未确认；D2 亦未确认。三方均如实写明“未确认”，不得引用它作对照。**

### D1 对照结果（拆分说明 §7、抽帧记录 §2）

- 达到：`idle_loop` 与 17 秒（约 f510，羊群停下）状态对应；`air_loop` 与 5–11 秒奔跑段都有“身子一上一下”。
- 差距：①频率——参考片高频小碎步（高于 4 fps 可分辨上限）vs 我们 1.00 秒大跳弧线；②幅度——参考片贴地小颠 vs 我们 locZ 顶 +0.160；③耳朵联动无法对照（俯视下耳朵基本不可见）；④尘土本拆分不含（不进 GLB）。
- 根本点：**参考片的奔跑对应原版 `sprint`，本次未动 `sprint`**；蓄力/起跳/落地/衔接在参考片中无对应画面，已写“未对照”而非强行对照。
- 诚实注记：`idle_loop` 待机带呼吸与耳 flick，比参考片静止的羊更活——这是按用户原话“不跳不跑像个死物”改的（用户要求），不是参考片直接对照的结果。

### D2 对照结果（对照表 §8，五点逐项）

- ①成团：视频是离散 puff 串（单个 0.5–0.8 倍羊身长、间距 0.5–0.9 倍羊身长）；v1 密小 puff 设计已废弃，v2 独立 Trail 系统（45 单位、每 45 单位一个）——达到（设计上），须真机目视确认。
- ②拖尾：视频清晰尾巴 1.7 倍羊身长（约 1.2 s 行程）+ 更淡的老 puff 延伸；Trail 用 WORLD 空间 + 按距离布点 + 寿命 2.5 s，亮段约 1.2 倍羊身长——达到（设计上），须真机确认。
- ③滞留：视频 10.0 s / 17.0 s 羊跑过后约 2–3 秒内散尽；WORLD 空间 + dampen 0.06 + 寿命 2.5 s + alpha 90% 处归零——达到（设计上）；绝对滞留时长是估计值，真机调参项。
- ④消散：视频渐进变淡、无突然消失；Trail alpha 曲线出生 6% 内显形、缓慢衰减、90% 处归零——达到（设计上），须真机确认。
- ⑤近看颗粒感：视频的云边缘柔和、无硬球；方案根本不用球体——广告牌四边形 + 边缘柔化烘进贴图 alpha，Trail alpha 峰值只给 0.40——达到（办法上）；残留风险：贴图或材质设置不对会显“平盘感”，真机目视确认。
- 起跳/落地爆发在视频中无对应形态，数值沿用 Blender 配方，不得说成视频验证过。

## 协调员独立核对记录

- 两线交付文件 SHA 与行数逐项与上报一致（见上表，全部为协调员实测值）。
- 新 GLB 自行解析核对：14 动画 × 27 通道；29 网格 / 40 节点 / 5 材质 / 1 skin、5,932 tris / 6,057 顶点，与 V2.1 一致。
- D1 预览视频 ffprobe（640×360、24 fps、162 帧、6.75 秒）与抽帧亲自查看（2.0 秒处 `air_loop` 段：羊空中姿态、剪辑名与帧数烧录正确、“WORKBENCH - MOTION ONLY, NOT COCOS”标注在位）。
- 原件 SHA 抽查未变：V2.1 .blend `e976ab39…`、V2.1 GLB `01fbb4ea…`、V2.0 GLB `96e75c59…`、样板 .blend `80ee1d2c…`、样板 GLB `94610722…`。
- D2 的 tsc 与 D1 的 s8 MD5 如上文所述，均为协调员独立复核。
- 两线运行记录里各有未说明的失败 exec（D1：exit 1/2/2/127 各一次 + 一次 SIGTERM kill；D2：exit 1 一次）。D1 的失败与文档 §5 记录的途中修掉的问题（v1 命名顶替、插值偏差、相机滚转、libEGL 重装）能对上号；D2 的一次失败原因未在报告里说明。交付物已独立核对无误，不影响结论，但记录在此备查。

## D2 引用错误专项（必须修正后才交 ChatGPT 审核）

### 事实

- D2 方案“现状（只读核对）”写测试工程是 `~/workspace/cocos/yang-liao-ge-jiang/`，并据此引用 `GameController.ts`、`EffectsController.ts`、`SheepController.ts` 的行号。该目录是旧版 v1 工程，不是当前测试工程（`yang-liao-ge-jiang-v2-sheep-test`）。上述三个文件在当前测试工程里不存在。
- 协调员在当前测试工程核实：`sheep-data.ts:42` 确为 `radius: 34`（K 的锚点成立）；`EffectsView.ts:13` 确为 `dust: '💨'`（emoji 占位成立，文件名不是 EffectsController）；`sprint-stepper.ts:274-275` 确为 `landImpact = -this.vel.y`、`landImpact >= 120`；`GameFlow.ts:356` 确为 `out.speed > 650`；`GameFlow.ts:267` 确为发射门限 `pullLength < 24 || power < 0.05`。数值本身大多是对的（v2 核心逻辑按旧版重建），错的是文件与行号。
- **实质性错误——“落地 y 写死 60”对现代码不成立**：当前测试工程 `GameFlow.ts:360-365` 为 `if (out.landImpact > 0) { this.sheep.onLand(); const groundY = groundBelow(this.level, out.pos.x, out.pos.y, this.levelTime) ?? 60; if (out.landImpact >= 120) this.fx?.dust(out.pos.x - 40, groundY + 10, Math.min(1, out.landImpact / 800)); }`，注释明确写着“落地尘土 y 取落地点顶面（groundBelow 点查询），不是写死的 60；x 取羊落点 -40（屁股后方，羊半径 34），y +10”。D2 提出的“改用实际落点”在现代码里已经实现了，`?? 60` 只是查不到地面时的兜底。同理，推箱尘土现代码也用 `groundBelow` 查询（`GameFlow.ts:387`），不是写死 y=60。
- 边界说明：没有发现访问正式工程的证据。读错的是旧版 v1 工程，属于读错对象、标错路径的范围偏差，不是正式工程访问；但任务书只允许在测试工程做只读核对，读旧版工程仍是越界行为，须记入教训。

### 受影响的位置

- 方案 `d2-dust-cocos-particle-plan.md`：§现状 L10–16、§3 接线表 L142–145、L148、L159。
- `dust-blender-to-cocos-mapping.md`：L28、L73（`GameController.ts:243/251/270` 引用）。
- `DustParticles.ts`：头部接线注释 L21–36、L54。
- `unverified-checklist.md`：L75。

### 修正规格（建议小修正 pass，不由协调员代改）

1. 引用全部改回当前测试工程：发射门限 `GameFlow.ts:267`；速度线 `GameFlow.ts:356`；落地尘土 `GameFlow.ts:360-365`；推箱尘土 `GameFlow.ts:387`；emoji 占位 `EffectsView.ts:13`；`landImpact` 语义 `sprint-stepper.ts:274-275`；`StepOutcome` 无贴地标志（协调员核实：字段只有 time/wool/events/landImpact/speed/reachedCheckpoint）。
2. 删掉“现代码落地 y 写死 60、高地上会飘空/埋地”的说法与对应的“修法”；改为：现代码已用 `groundBelow` 查询落地点顶面，本方案沿用该取点方式（x-40 屁股后方、y+10），只替换 `fx.dust` 的 emoji 实现。
3. 修正后重新核对 SHA 并更新 `unverified-checklist.md` 的触发点行。
4. 不受影响、无须重做：K 换算、三系统参数、视频对照 §8、重力/阻力换算、回退方案、性能估算。

### 更正已执行（2026-12-11 小修正，见 `d2-dust-cocos/d2-correction-2026-12-11.md`）

- 本轮小修正已按上述规格执行：4 份文件原位修订（方案、对照表、`DustParticles.ts`、未验证清单），SHA 已更新（见 D2 交付文件表：方案 231 行、对照表 158 行、代码 339 行、清单 86 行）；tsc 用桩声明头部完整命令重跑，`TSC_EXIT=0`（桩声明不是官方类型，不证明 Creator 编译通过）。
- 另更正一处本节记录：上文“事实”称 `StepOutcome` 字段“只有 time/wool/events/landImpact/speed/reachedCheckpoint”，不全；实测字段为 done / result / pos / vel / time / wool / events / landImpact / speed / reachedCheckpoint（`sprint-stepper.ts:49-70`），无贴地标志的结论不变。
- 未改动：粒子参数、K、三系统结构、回退方案、视频对照、D1 全部内容。

## 已验证清单

- D1：7 剪辑拆分、逐帧保真度、原件未动、结构未变、8 张抽帧目视、预览视频、视频对照抽帧（s8 MD5 与协调员一致）。
- D2：7 份文件 SHA/行数、TS 静态检查（文档命令重跑通过）、贴图真实性、原件未动、视频量度与五点对照、K 换算锚点（`sheep-data.ts:42`）。
- 两线均未碰正式/测试工程文件（D2 的读旧版工程问题见 §6）、未推送、未发 Release。

## 未验证清单（须 Windows 真机验证）

- D1：全部 Cocos 导入、crossFade 0.15 秒遮盖效果、FINISHED 时序、真机；`charge_hold` 拉力—时间映射与末帧保持方式；轻/重落地冲击阈值；连续跳跃窗口。
- D2：K 系数（V-K1）、API 假设 A1–A11（最大不确定点是 dampen 语义 V-A6 与 `emit()` V-A1）、爆发量测目标（V-T1–V-T3）、视频五点对照（V-V1–V-V6）、挂载/跟随/触发（V-F1–V-F6）、性能（V-P1–V-P5，低端 Android 真机）。
- 两线预览视频均为 Workbench 灰阶渲染，只证明运动，不证明颜色/材质；不是 Cocos 实机画面。

## 待 ChatGPT 裁决事项

- D1：crossFade 0.15 秒是否足够遮盖 `link_jump`→`takeoff` 约 4.8°、`air_loop`→`land_heavy` 约 3.7° 的台阶，或另切 `takeoff2` 作衔接变体；`air_loop` 闭合尾每循环多 0.17 秒“重新伸展”是否接受。
- D1：`charge_hold` 末帧保持方式与拉力—时间映射。
- D2：API 假设 A1–A11（尤其 dampen 语义与 `emit()`）；K 系数 ±25% 不确定度是否接受以真机实测重算。
- D2：§6 修正 pass 的范围（只改引用与 y=60 前提，不重做设计）。
- 两线：是否接入、由谁接线、何时上 Windows 验证。

## 待用户决定事项

- D1：`sprint` 奔跑节奏是否按《羊羊大师》重做（高频小碎步）——这是目前最大的节奏差距，但属原版剪辑改动，须另行立项（ChatGPT 审核＋用户批准）。
- D1：待机尾 f135–144 耳 flick 是否立项第二套待机剪辑；第二跳 takeoff2/air2 是否另切。
- D2：Trail 尺寸 45 / alpha 峰值 0.40 是视频中值估计，真机目视后可能调。
- 两线观感是否达到《羊羊大师》标准：须用户看动态视频后判定。

## 未决事项

- 如何接入现有播放编排待另行设计（D1 文档 §10 含 8 项未决）。
- D2 回退 A 档池化组件本轮未写（只给规格），若 ChatGPT 要求再补。
- D1 轻/重落地冲击阈值、连续跳跃窗口未定。
- 本轮完成后停止，等 ChatGPT 审核，不进入下一阶段，不推送。
