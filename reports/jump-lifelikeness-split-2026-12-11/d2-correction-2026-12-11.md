# D2 小修正记录（2026-12-11）

- 修正对象：D2 尘土 Cocos 粒子方案的工程引用错误（汇总报告 `d-line-split-summary-2026-12-11.md` §6 专项）。
- 修正方式：4 份 D2 文件原位修订 + 汇总报告追加更正段落（不重写）；另新写本修正记录。
- 本轮不推送、不发 Release；修正后停下，等 ChatGPT 审核。

## 1. 缺陷（已核实）

D2 方案写测试工程是旧版 v1 工程 `~/workspace/cocos/yang-liao-ge-jiang/`，并引用 `GameController.ts`、`EffectsController.ts`、`SheepController.ts`——这三个文件在当前测试工程 `~/workspace/cocos/yang-liao-ge-jiang-v2-sheep-test/` 里不存在。

实质性错误：“现代码落地 y 写死 60”的说法对现代码不成立。当前测试工程 `GameFlow.ts:361-364` 注释原文：“落地尘土 y 取落地点顶面（groundBelow 点查询），不是写死的 60；x 取羊落点 -40（屁股后方，羊半径 34），y +10 让中心略高于地面线。”`?? 60` 只是查不到地面时的兜底。D2 提出的“改用实际落点”在现代码里已经实现了。同理，推箱尘土现代码也用 `groundBelow` 查询（`GameFlow.ts:371`、`:387`），不是写死 y=60。

## 2. 逐项核实结果（当前测试工程，只读核对，未改任何工程文件）

| 引用 | 实测位置 | 实测内容 |
|---|---|---|
| 测试工程路径 | `~/workspace/cocos/yang-liao-ge-jiang-v2-sheep-test/` | `assets/scripts/game/GameFlow.ts`、`components/EffectsView.ts`、`core/sprint-stepper.ts`、`core/sheep-data.ts`、`core/level-ground.ts` 均存在；`GameController.ts` / `EffectsController.ts` / `SheepController.ts` 不存在 |
| emoji 占位 | `components/EffectsView.ts:13` | `dust: '💨'`（字符表）；`dust()` 方法 `:54-55`；飘字实现 `spawnText()` `:106`、上飘与淡出 `:128-143`（上飘 0.45 s、0.45 s 淡出、600 ms 销毁；最大 32 px = 18 + 强度×14） |
| 发射门限 | `game/GameFlow.ts:267` | `if (!release \|\| release.launch.pullLength < 24 \|\| release.feedback.power < 0.05)` 即不发射 |
| 起跳触发 | `game/GameFlow.ts:256` `onTouchEnd`；`onLaunch()` 在 `:306` | 松手发射成立后 `sheep.onLaunch()` |
| 步进结果处理 | `game/GameFlow.ts:350` `handleStepOutcome` | `out.speed > 650` 速度线在 `:356` |
| 落地尘土 | `game/GameFlow.ts:359-364` | `out.landImpact > 0` 时 `onLand()`；`const groundY = groundBelow(this.level, out.pos.x, out.pos.y, this.levelTime) ?? 60;`；`landImpact >= 120` 时 `fx.dust(out.pos.x - 40, groundY + 10, min(1, landImpact/800))` |
| 机关特效落点 | `game/GameFlow.ts:371` | `const gy = groundBelow(this.level, x, 1000, this.levelTime) ?? 60;`（以事件 x 为准的最高地面） |
| 推箱尘土 | `game/GameFlow.ts:385-387` | `crate-push` 时 `fx.dust(out.pos.x - 40, gy + 10, 0.8)` |
| StepOutcome 字段 | `core/sprint-stepper.ts:49-70` | done / result / pos / vel / time / wool / events / landImpact / speed / reachedCheckpoint；无“是否贴地”标志 |
| landImpact 语义 | `core/sprint-stepper.ts:274-278` | `landImpact = -this.vel.y`（`:274`）；触地后按弹性反弹（`:277`）；`|vel.y| < 60` 时置 0（`:278`） |
| 地面高度 | `core/level-ground.ts` 的 `landingTop` | 地面高度按地形段变化（`terrains` 的 top 字段，未填时默认 60）；不是单条 y=60 地面线 |
| 羊半径 / 视觉高度 | `core/sheep-data.ts:42`；`components/SheepView.ts:107-108`、`:28` | 蓬松羊 `radius: 34`；身体球体在 (0, radius, 0)，球心在节点上方一个半径处；视觉高度 ≈ 碰撞直径 68 单位（K 的锚点，成立） |

另核实：D2 文件中无正式工程（`yang-liao-ge-jiang-v2/`）引用，正式工程未被访问；本次修正只读当前测试工程，未读旧版 v1 工程。

## 3. 改了哪些文件（改前 / 改后 SHA，全部为本轮实测）

| 文件 | 改前 SHA-256 / 行数 | 改后 SHA-256 / 行数 | 改动 |
|---|---|---|---|
| `d2-dust-cocos/d2-dust-cocos-particle-plan.md` | `a12b0300…` / 230 行 | `75f8e2248130e367b57b6675d8bde134bd10ccb79e47628ef5af974cb03d18d0` / 231 行 | §现状 L10–16 改回当前测试工程引用；删掉“y 写死 60”修法前提，改为沿用 `groundBelow` 取点方式；§3 接线表 L142–145、L148、L159 同步修正；§3.3 “V1 地面是常量 60”改为按地形段分段变化；顶部加更正 bullet（+1 行） |
| `d2-dust-cocos/dust-blender-to-cocos-mapping.md` | `2b6ec0b3…` / 158 行 | `443ea62c56c0a5f0f2c87f277f3a99164df07dd552d2706d97546b6539acdafe` / 158 行 | L28 `GameController.ts:251,270` → `GameFlow.ts:364,387`；L73 `GameController.ts:243` → `GameFlow.ts:356` |
| `d2-dust-cocos/DustParticles.ts` | `2e69fd46…` / 338 行 | `6ba6fbc44781615d4b4c47a09b6e6ed8472e2e9fd1f173f4245a730b001d5f92` / 339 行 | 头部接线注释 L21–22、L28、L35–38、L54 改回当前测试工程引用；推箱替换公式由误引的 `fx.dust(x, 60, 0.8)` 改为实测的 `fx.dust(out.pos.x - 40, gy + 10, 0.8)`；`StepOutcome` 字段清单补全（+1 行） |
| `d2-dust-cocos/unverified-checklist.md` | `29ec502d…` / 86 行 | `d5709bdbe6ea6f5d5450c8478f101e84149d9d6265fae955e35cf7683b9026c5` / 86 行 | V-A10 的 `GameController` → `GameFlow`；已验证表触发点行（L75）改回当前测试工程引用并注明 `?? 60` 只作兜底 |
| `d-line-split-summary-2026-12-11.md` | 改前 SHA 未单独记录（协调员原表） / 178 行 | `7d3807a47dfa7c9229843bab942dea435a9d06a46458dc6ea2177135543bcda0` / 184 行 | D2 交付文件表 4 行 SHA/行数更新；§6 追加“更正已执行”段落（+6 行）；D1 内容未动 |

注：方案文件行号变化——顶部加 1 行更正 bullet 后，§现状现为 L10–17、§3 接线表现为 L143–146、L149、L160；对照表与清单行号未变；`DustParticles.ts` 触发点注释块现为 L35–38、速度线阈值注释现为 L55。

未改动：`cc-stub.d.ts`、`dust-soft-disc.png`、`make-dust-texture.py`、全部 D1 交付物、V2.0/V2.1 原件、任何工程文件。

## 4. tsc 复核

按 `cc-stub.d.ts` 头部注明的完整命令重跑（测试工程自带 TypeScript 5.6.3，只运行二进制，不改测试工程）：

```
tsc --noEmit --strict --target ES2020 --module CommonJS --moduleResolution node \
    --experimentalDecorators --lib ES2020,DOM --skipLibCheck \
    cc-stub.d.ts DustParticles.ts
```

结果：`TSC_EXIT=0`。局限：桩声明不是 Creator 官方类型，不证明 Creator 编译通过；API 假设 A1–A11 仍全部“待 T0 验证”。

## 5. 仍待 ChatGPT 裁决的事项

1. **接线示例与现代码取点未完全对齐**（本轮未改，留待裁决）：现代码落地传 `(out.pos.x - 40, groundY + 10)`、推箱传 `(out.pos.x - 40, gy + 10)`；接线示例传 `(out.pos.x, out.pos.y)` / `(this.pos.x, this.pos.y)`。x-40 屁股后方偏移与 y+10 未体现在接线里；`burstLanding` 内部同时用传入的 y 更新 `lastGroundY`（拖尾贴地门的基准）。是否把接线对齐现代码的取点，由 ChatGPT 裁决；本轮只修正引用与前提，未改接线签名与粒子设计。
2. **汇总 §6 协调员记录的一处不全已补**：原文称 `StepOutcome` 字段“只有 time/wool/events/landImpact/speed/reachedCheckpoint”，实测为 10 个字段（见 §2 表），无贴地标志的结论不变。
3. **其余 D2 未验证事项不变**：API 假设 A1–A11（尤其 dampen 语义 V-A6 与 `emit()` V-A1）、K 系数 ±25% 不确定度、爆发量测目标 V-T1–V-T3、视频五点对照 V-V1–V6、挂载/跟随/触发 V-F1–V-F6、性能 V-P1–V-P5。观感是否达《羊羊大师》标准，仍须用户看 Windows 真机动态效果、ChatGPT 审核后判定。

## 6. 边界遵守

- 只读核对只在当前测试工程做；未读旧版 v1 工程，未访问正式工程（含只读），未改任何工程文件。
- 未碰 V2.0/V2.1 原件与 D1 交付物；未改粒子参数、换算系数 K、三系统结构、回退方案。
- 本轮不推送、不发 Release。
