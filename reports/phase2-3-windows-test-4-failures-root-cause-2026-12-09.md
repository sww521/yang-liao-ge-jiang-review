# Windows 测试工程 npm.cmd test 4 项失败只读根因调查报告（2026-12-09）

## 先说结论

**根因：构建产物不一致——Windows 测试工程的 dist 是碰撞修复前的旧产物。**

新版 sweep.mjs（分类版，SHA `13107fff…`）期望新版圆形-AABB 碰撞，但 Windows 的 dist 里仍是旧版点距碰撞。已在 Linux 用新 sweep.mjs 对旧 dist 完整复现，**结果与 Windows 逐项一致：99 通过、4 失败，L2 斜角 46 组、L6 斜角 41 组、L2 水平 5 档通关、L6 水平 3 档通关，minGap 负值、minSweptGap=-27、unexplainedSwept>0 全部重现**。

- 不是物理逻辑变化（Linux 源码正确，未改）。
- 不是测试扫描口径变化（扫描范围两版完全相同）。
- 不是 L2/L6 关卡数据变化（旧 dist 与新源码的 L2/L6 数据完全一致）。
- 水平通关是**穿过**未破的 2 血箱（幽灵箱），不是**打破**它；`brokeTwoBlood=false` 是正确的，2 血箱从未被打破。

## 1. sweep.mjs 版本核对

- Linux 测试工程 `tools/verify/sweep.mjs`：394 行、24899 字节、SHA-256 `13107fff1bec15db70702e30f94815018d48383823d138e1dfa7a963435c621a`，与批准的分类版本**一致**。测试脚本本身没有问题。
- 扫描口径（`sweep.mjs:177-186` `diagonalWins`）：角度 25°–70°（5° 步进）× 蓄力 0.1–1.0，共 100 个组合，两版完全相同。**组数变化不是扫描口径造成的。**

## 2. 决定性复现：新 sweep.mjs + 旧 dist = Windows 结果逐项一致

Linux 测试工程的 dist 仍是 2026-12-08 22:28 的旧产物（碰撞修复 23:44 之前，从未重建）：

| 检查 | 结果 |
|---|---|
| `dist/scripts/core/levels.js` 是否含新 L10（`angle: 89`） | 0 处（旧） |
| `dist/scripts/core/sprint-stepper.js` 是否含 `circleAABB` | 0 处（旧） |
| `dist/scripts/core/sprint-stepper.js` 是否含 `hideCrate` | 0 处（旧） |
| 源码 `assets/scripts/core/sprint-stepper.ts` 含 `circleAABB` | 3 处（新） |

在 /tmp 副本（`node_modules` 符号链接已删除，未引用正式工程任何文件）中**不重建 dist**、直接跑新 sweep.mjs，得到：

| 项目 | Windows 报告 | Linux 复现（旧 dist） | 是否一致 |
|---|---|---|---|
| 总结果 | 99 通过、4 失败 | 99 通过、4 失败 | ✓ |
| L2 cool 斜角越箱 | 46 组、45 组不干净 | 46 组（无接触 1、贴顶滑过 0、不干净 45） | ✓ |
| L6 cool 斜角越箱 | 41 组、全部不干净 | 41 组（无接触 0、贴顶滑过 0、不干净 41） | ✓ |
| L2 cool 水平单发 | 5 档意外通关 | 5 档（0.6/0.7/0.8/0.9/1.0），事件 `[crate-break:480, crate-push:560]` | ✓ |
| L6 cool 水平单发 | 3 档意外通关 | 3 档（0.8/0.9/1.0），事件 `[crate-break:420, crate-push:500, crate-push:580]`（1.0 另有 `crate-break:580`） | ✓ |
| 异常数据特征 | minGap 负值、minSweptGap=-27、unexplainedSwept>0 | 同样特征（例 L2 25°/0.6 minGap=-41.8119、minSweptGap=-27、unexplainedSwept=18） | ✓ |
| 唯一干净组 | 未注明 | L2 70°/0.9 间距=7.0297（与新 dist 基线完全相同的唯一无接触组） | ✓ |

复现日志：`/tmp/stale-sweep.log`（/tmp 临时文件，调查用，不进工程）。

## 3. 逐项根因

### 3.1 为什么 35 组变成 46 组和 41 组

**旧碰撞对木箱顶部是盲的，更多斜角发射能飞过去并获胜。**

旧 dist `sprint-stepper.js:166,179`：

```js
const dist = Math.hypot(this.pos.x - m.x, this.pos.y - m.y);
// ...
else if (m.kind === 'crate' && !this.brokenCrates.has(i) && !this.pushedCrates.has(i) && dist < this.stats.radius + 34) {
```

木箱被当作以 `(m.x, m.y=60)` 为圆心、半径 34 的圆，只有羊**中心**与箱心距离 < 羊半径+34（酷酷羊：27+34=61）才触发。箱顶在 y=128，羊中心飞越箱顶时与箱心距离至少 68（>61），**永远不触发**。新碰撞下会被箱顶推出、减速或弹开而失败的发射，在旧碰撞下畅通无阻地飞到旗子，于是获胜组合增多：L2 21→46（+25），L6 14→41（+27）。扫描范围未变，变的是物理。

### 3.2 为什么出现负间距、minSweptGap=-27、未解释扫掠穿透

新测试用整个碰撞体度量（`sweep.mjs:177-277` 的 `pointAABBGap` / `segAABBGap`），旧碰撞从不把圆推出 AABB，于是：

- **minGap 负值**：羊中心飞入 AABB 内或圆底探入 AABB（例 L2 25°/0.6 minGap=-41.8119，中心已深入箱内；L2 25°/0.4 minGap=-28.4792）。旧碰撞不做位置修正，轨迹直接穿箱而过。
- **minSweptGap=-27**：相邻两步的线段穿过 AABB，`segAABBGap` 按定义返回 `-r`（酷酷羊 r=27）。这是**整段路径穿箱**的签名，不是擦碰。
- **unexplainedSwept>0**：扫掠为负、且本步/上一步间隙都不等于推出余量 0.01。旧碰撞从不推出（没有 0.01 签名），所以每一处扫掠穿透都无法解释（例 L2 25°/0.4 unexplainedSwept=28）。
- 反证：唯一干净组 L2 70°/0.9（间距 7.0297）在新旧 dist 下**完全相同**——它是唯一真正飞越、不碰箱子的组合，不依赖碰撞逻辑。

### 3.3 为什么酷酷羊水平单发能“打破或通过”2 血箱

**是“通过”，不是“打破”。2 血箱从未被打破，`brokeTwoBlood=false` 是正确的。**

复现的事件链（L2 0.6–1.0 五档完全相同）：

```
0.6:win[crate-break:480, crate-push:560]
```

- `crate-break:480`：撞碎了 hp=1 的前箱（480），合法。
- `crate-push:560`：撞上 hp=2 的箱子（560），撞不碎，只发 push 事件。**没有 `crate-break:560`，所以 `brokeTwoBlood=false` 正确。**

但旧代码随即把该箱加入 `pushedCrates`（`sprint-stepper.js:187`），而检测条件含 `!this.pushedCrates.has(i)`（`:179`）——**此后该箱被永久忽略**，羊直接穿过这个完好无损的 2 血箱到达旗子。旧代码的非破处理只有速度 ×0.7（`:188-189`），没有位置修正、没有持续阻挡。这正是碰撞修复时明确修掉的 bug（新代码注释 `sprint-stepper.ts:319`：“pushedCrates 不再屏蔽碰撞……撞不碎时木箱持续是实墙”）。

L6 同理：`0.8:win[crate-break:420, crate-push:500, crate-push:580]`——撞碎 hp=1 的 420，推开 hp=2 的 500（此后忽略、穿过），再推开 hp=1 的 580（此后忽略）。1.0 档另有 `crate-break:580`（高速撞碎了第三个 hp=1 箱），但 500 的 2 血箱始终只是被 push、从未被 break。

**`crate-break` 事件与 `brokeTwoBlood` 的关系**：`brokeTwoBlood` 由 `events.includes('crate-break:' + twoBloodX)` 直接导出（`sweep.mjs:281`），两者严格一致。水平测试失败的判定来自 `r.result.kind === 'win'`（羊穿过到达旗子），不是来自破箱。逐核查的 `noPenetration` 在水平 0.6–0.9 档显示 `true`，是因为 `inside` 只查羊**中心**是否进入 AABB——水平穿行时中心贴着箱底边缘走、圆却重叠（minGap=-27），中心未入内但圆已穿箱；0.6–1.0 档的 minGap=-27 已证明圆体穿透。

### 3.4 为什么其余 99 项仍通过

- **L2/L6 关卡数据新旧一致**：旧 dist 与新源码均为 L2 箱 480(hp1)/560(hp2)、L6 箱 420(hp1)/500(hp2)/580(hp1)（`levels.ts:32-33,102-104`；旧 dist `levels.js:34-35,105`）。数据类断言不受影响。
- **蓬松/犟角水平测试**：`crateBreaks` 阈值未变（`physics.ts:132-133`，`impactSpeed * mass >= 420 * hp`），两羊冲击足够、正面撞碎 2 血箱合法通关，新旧碰撞下都赢。
- **L10 六项**：断言只查“能赢 / 须踩板 / 结构齐全”，不查具体区间；旧 L10（弹簧 80°/500、石柱 520、压力板 780、木箱 360）下三羊仍能赢且须踩板，所以通过。L10 具体区间（0.50–0.66 等）是另行扫描验证的，不在 sweep.mjs 断言里。
- **混合帧率等价 30 项**：sim 与 runner 用的是**同一套**旧物理，互相一致，所以通过。
- **弱拉 0.05**：羊根本到不了木箱，碰撞差异无从体现。
- **L3/L8**：只查蓬松羊低蓄力必输，新旧数据下都成立（L3 石柱 520→480、L8 弹簧 65°/650→75°/750 的差异不影响该断言）。

## 4. 根因分类判定

| 候选原因 | 是否成立 | 证据 |
|---|---|---|
| **构建产物不一致（dist 旧）** | **成立，主因** | 新 sweep.mjs + 旧 dist 复现 Windows 结果逐项一致；Linux dist 时间戳 2026-12-08 22:28（修复前），无 `circleAABB`/`hideCrate`/`angle: 89` |
| 物理逻辑变化 | 不成立 | Linux 源码 `sprint-stepper.ts` 自碰撞修复后未改（SHA `320fa93c…`）；新碰撞是已批准行为，旧碰撞是已修掉的 bug |
| 测试扫描口径变化 | 不成立 | `diagonalWins` 扫描范围两版相同（25°–70° × 0.1–1.0）；组数变化由物理导致 |
| L2/L6 关卡数据变化 | 不成立 | 旧 dist 与新源码的 L2/L6 木箱位置与 hp 逐项一致 |
| 测试脚本版本错误 | 不成立 | sweep.mjs SHA 与批准的分类版一致 |

**为什么 Windows 上 `npm.cmd run build` 后 dist 仍是旧的**：碰撞修复（2026-12-08 23:44）只改了 Linux 测试工程的 `sprint-stepper.ts`、`GameFlow.ts`、`LevelView.ts`；此后发出的同步包只有两个——视觉修复包（22:33，修复之前，不含 sprint-stepper/levels）与本次分类修正包（只含 sweep.mjs）。**没有任何一个同步包包含过 `sprint-stepper.ts` 或 `levels.ts`**。除非用户通过其他渠道手动拷过这两个文件，否则 Windows 测试工程的源码仍是 v1.1.4 旧版，`npm.cmd run build` 只能从旧源码编译出旧 dist。

**本调查无法直接查 Windows 文件**，以上“Windows 源码仍旧”是基于复现证据 + 同步历史的推断。用户可在 Windows 端一分钟验证：`assets/scripts/core/sprint-stepper.ts` 是否含 `circleAABB`、`assets/scripts/core/levels.ts` 的 L10 弹簧是否为 `angle: 89`。若两处皆无，即证实。

## 5. 最小修复建议（只提出，不实施）

1. **同步源码（最小集）**：将 Linux 测试工程当前的 `assets/scripts/core/sprint-stepper.ts`、`assets/scripts/core/levels.ts`（以及同属碰撞修复的 `assets/scripts/game/GameFlow.ts`、`assets/scripts/components/LevelView.ts`，若 Windows 上仍是视觉修复版）打包同步到 Windows 测试工程，覆盖同路径文件，覆盖后逐文件核对 SHA-256。
2. **重建 dist**：在 Windows 测试工程执行 `npm.cmd run build`，确认退出码为 0，并核查 `tools/verify/dist/scripts/core/sprint-stepper.js` 含 `circleAABB`、`dist/scripts/core/levels.js` 含 `angle: 89`。
3. **重跑验证**：执行 `npm.cmd test`，预期恢复 103/0；L2 斜角 21 组（1 无接触 + 20 贴顶滑过）、L6 斜角 14 组（0 + 14）。
4. **不做的事**：不放宽断言、不删测试、不改关卡、不改物理逻辑、不动正式工程。

## 6. 调查过程声明

- **正式工程零访问**：全程未访问 `~/workspace/cocos/yang-liao-ge-jiang-v2/`（包括只读、列目录、读取、哈希、复制、探查，一律没有）。复现用的 /tmp 副本只从测试工程复制，且删除了指向正式工程 `node_modules` 的符号链接，未引用正式工程任何文件。
- **测试工程只读**：只读取测试工程文件（SHA、grep、读源码）；复现全部在 /tmp 副本中进行，未修改测试工程任何文件。未提交、未推送、未制作同步包。
- **未实施修复**：本轮只调查，不实施；Windows 端未做任何操作，未声称 Creator 实机验证。

## 7. 与最近通过基线的对比

| 项目 | 最近通过基线（Linux，新鲜 dist，2026-12-09 分类修正后） | Windows 本轮（旧 dist） | 差异定位 |
|---|---|---|---|
| npm test | 103/0 | 99/4 | 仅 4 项，全部是 L2/L6 酷酷羊斜角/水平测试 |
| L2 斜角获胜组 | 21 组（1 无接触 + 20 贴顶滑过） | 46 组（1 无接触 + 0 贴顶滑过 + 45 不干净） | 多出的 25 组全部是旧碰撞盲区穿箱 |
| L6 斜角获胜组 | 14 组（0 + 14） | 41 组（0 + 0 + 41） | 多出的 27 组全部是旧碰撞盲区穿箱 |
| L2 水平 | 10 档全输、无破箱 | 5 档赢（0.6–1.0），穿过未破的 2 血箱 | `pushedCrates` 永久忽略 bug |
| L6 水平 | 10 档全输、无破箱 | 3 档赢（0.8–1.0），穿过未破的 2 血箱 | 同上 |
| 其余 99 项 | 全部通过 | 全部通过 | 无差异 |
