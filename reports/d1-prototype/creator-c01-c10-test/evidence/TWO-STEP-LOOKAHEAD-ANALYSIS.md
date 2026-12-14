# C01 两步前瞻算法补充分析（Commit 65a25b54 / ZIP aa0bdb54，只分析未改代码）

结论先行：两步前瞻只在“一步延迟 + 箱速恒定 + 速度未被限幅饱和 + 中间步不越限”等理想假设下恰好落在阈值
`scriptGeomIntrusion = CLAMP_GAP = 0.02m`，**没有安全余量**；任一假设被打破（箱体减速、立即生效且箱速大于羊速、
限幅饱和、初始位置过近）都可能超过 0.02m。不能宣称公式在所有情况下保证不超限。C01 仍 UNVERIFIED，
Bullet 真实穿透仍 UNAVAILABLE，C07 最高 DATA-ONLY。本报告未改任何代码、未生成新 ZIP、未运行 Creator。

## 1. 两步前瞻数学推导（旧速度 / 新速度分别用在哪一步）

记号（`CollisionSettlementScene.ts` runSimStep，C01 分支）：

- `dt = FIXED = 1/60 s`；`speed = C01_SHEEP_SPEED = 2 m/s`；`CLAMP_GAP = 0.02m`（未放宽）。
- `x0 = spPre.x`：本步 pre-step 时羊 Node 世界坐标 x。
- `v_old = sv.x`：本步 pre-step 时回读的羊当前线速度 x（**旧速度**，上一步末速度）。
- `u = driveVx`：本步将要 `setLinearVelocity` 设置的速度 x（**新速度**）。
- `b = boxVx`：本步 pre-step 回读的箱体速度 x。
- `L0 = limitX = boxX - 0.4 - 0.35 + CLAMP_GAP = boxX - 0.73`：羊中心允许到达的最右位置。
  脚本几何侵入 `pen = sheepX + 0.35 - (boxX - 0.4)`，故 `pen <= 0.02` 等价于 `sheepX <= boxX - 0.73 = L`。
  这是 Node 坐标的脚本几何量，不是 Bullet 真实穿透深度。

触发条件（else-if 分支）：

```
x0 + v_old*dt + speed*dt > L0 + b*2*dt
```

即：假设第一步按旧速度 `v_old` 走、第二步按满速 `speed` 走、限界按箱速 `b` 移动两步，
两步后位置会越过移动限界时才进入钳制。

钳制公式：

```
u_raw = (L0 + b*2*dt - (x0 + v_old*dt)) / dt
u     = clamp(u_raw, -speed, +speed)
```

推导：设计假设为**一步延迟模型**——本步（第 1 步）积分位移 = `v_old*dt`（旧速度，本步设置的新速度不影响本步位移），
下一步（第 2 步）积分位移 = `u*dt`（新速度）；箱体两步位移假设恒为 `b*dt + b*dt`，限界两步后为 `L0 + 2*b*dt`。
要求两步后羊恰落在移动限界上：

```
x2 = x0 + v_old*dt + u*dt = L0 + 2*b*dt
=> u = (L0 + 2*b*dt - x0 - v_old*dt) / dt = u_raw
```

此时 `pen2 = 0.02m` 恰等于阈值（等号成立，无余量）。
注意触发条件中第二步用的是满速 `speed` 做预测、钳制公式中第二步用的是待求的 `u`，两者不可混淆；
触发条件等价于 `u_raw < speed`，所以本分支内 `u_raw` 不会超过上界 `+speed`（见第 5 节下界饱和）。

另一分支（已越限拉回）：`x0 > L0 + 1e-4` 时 `setPosition(L0)` 并设 `u = clamp(b, -speed, speed)`，
不属于两步前瞻公式，其行为依赖 setPosition/sync 的语义（见第 2 节 step81 说明）。

## 2. “一步速度延迟”的证据来源：实测事实 vs 设计假设

### 实测事实（日志 931bf86f，creator-run-2026-12-14-c01c07.log，旧公式运行）

- simStep79：羊 x=-0.6831，步末 sheepVx=1.890，driveVx=2.000，scriptGeomIntrusion=-0.0021。
- simStep80：driveVx=1.324（旧预测钳制设定值），羊 x 由 -0.6831 移到 -0.6516，
  位移 0.0315m = 1.89 * (1/60)，与**步初旧速度 1.890** 的积分一致，
  而不是设定值 1.324 的积分（1.324/60=0.0221m）；侵入达 0.0294 > 0.02。步末 sheepVx=1.216 ≈ 1.324 经阻尼衰减后的量级。
- simStep81：已越限分支 setPosition 拉回 limitX=-0.6610，driveVx≈0，步末羊 x=-0.6610、sheepVx≈0.001，
  即拉回后本步没有再按步初速度 1.216 前冲。

### 由此能证明什么、不能证明什么

- 能证明：在 simStep80 这一个样本上，本步位移与旧速度积分一致、与新设定速度积分不一致；
  旧公式“设定速度本步立即决定位移”的假设在该样本上不成立。
- 不能证明：延迟的**机制**。候选解释包括 Cocos RigidBody 包装层缓存速度、syncSceneToPhysics 覆盖、
  Bullet 积分/阻尼顺序等，现有日志没有 set 前后回读（velBeforeSet/velAfterSetReadBack 是本轮修复新加的日志，
  尚未实测），无法区分。代码注释中“setLinearVelocity takes effect with one-step lag”应理解为
  **与单一样本一致的设计假设**，不是已证实的引擎机制。
- step81 拉回分支未前冲，与纯粹一步延迟模型并不完全一致（纯延迟下应再前移约 1.216*dt≈0.0203m），
  提示 setPosition+sync 可能有传送/重置效应；该分支行为同样未被单独验证。
- 样本量为一次越限事件（之后稳定段 driveVx≈0、侵入 0.0200–0.0201，不构成延迟的独立证据）。

因此两步前瞻是“按一步延迟假设设计的候选修复”，其有效性只能由修复后 Creator 复测判定，
复测时新日志的 velBeforeSet/velAfterSetReadBack/sheepXPre 可用来核对每一步实际位移到底跟随哪个速度。

## 3. 三种情况下公式能否保证 scriptGeomIntrusion <= 0.02m

总答：**不能无条件保证**。公式目标是恰好等于 0.02（等号），无余量，任何不利偏差都超限。

### 3.1 速度立即生效

若设定速度本步即决定位移，则第 1 步末 `x1 = x0 + u*dt`（u 未饱和时）
`= L0 + 2*b*dt - v_old*dt`，相对第 1 步末限界 `L1 = L0 + b*dt`：
`x1 - L1 = (b - v_old)*dt`，即 `pen1 = 0.02 + (b - v_old)*dt`。

- 若 `v_old >= b`（典型追赶情形，如 v_old≈1.89、b≈0）：pen1 <= 0.02，安全；代价是羊提前减速、
  可能与箱体拉开距离，接触持续性需复测确认。
- 若 `v_old < b`（箱体比羊快，如羊刚起步 v_old≈0、箱被冲量推至 b≈1）：pen1 可超限，
  超出量 `(b - v_old)*dt`，最大量级约 2/60≈0.033m。此时公式不保证。
- 下一步会重新计算 u，但第 1 步的超限已经发生并被 scriptGeomMaxIntrusion 记录。

### 3.2 延迟一帧（设计假设成立）

- 第 2 步末恰好 `pen2 = 0.02`，前提全部成立时才不超：u 未被下界限幅饱和（第 5 节）、
  箱速两步恒定（3.3）、羊两步位移恰为 v_old*dt 与 u*dt（阻尼若在本步积分前生效则位移更小、偏安全；
  若有其他外力/碰撞位移则不保证）、浮点误差不向不利方向累积（等号设计下 0.0200x 即超限，
  旧日志稳定段曾出现 0.0201）。
- 中间步（第 1 步末）`x1 = x0 + v_old*dt`，公式本身不约束 x1。x1 不越限依赖上一歩未触发钳制这一历史条件：
  上一歩 `x_prev + v_prev*dt + speed*dt <= L_prev + 2*b*dt` 且 v_old <= speed、b 不变时可推出 x1 <= L1；
  若初始位置过近、传送、箱速突变或上一歩走的是拉回分支，该推论不成立，x1 可先超限
  （例：x0 = L0 - 0.01、v_old=2、b=0，则 x1 = L0 + 0.0233，pen1≈0.043，尽管 u=-1.4 未饱和）。

### 3.3 箱体速度变化

公式把箱速 b 线性外推两步（限界移动 2*b*dt），实际限界移动为箱体两步真实位移之和。

- 箱体减速（摩擦/阻尼，实测常态：C07 physicsDelta 约 -0.11 m/s/步）：真实限界移动小于 2*b*dt，
  pen2 = 0.02 + (2*b*dt - 箱体真实两步位移) > 0.02，超出量等于箱体位移短缺。
  例 b=0.89 且每步衰减约 0.1：短缺约 (1.78-1.68)/60≈0.0017m，足以使等号设计超限。
  下一歩虽会重算 u，但在延迟模型下重算只影响第 3 步，第 2 步超限已记录。
- 箱体加速/被再次推动：限界移得更远，pen 偏小、安全，但可能脱离接触（sustained 风险）。
- 箱体反向（b 变负或撞墙回弹）：短缺更大，超限更严重；拉回分支 u=clamp(b) 若 b < -speed，
  u 被限到 -speed，羊退得比限界慢，pen 继续增大。

边界条件汇总：保证成立仅当（延迟恰为一歩）∧（u 未饱和）∧（箱速两步恒定）∧
（中间步 x1 不越限）∧（无额外位移与不利浮点误差）。任一不满足都可能超限；
尤其箱体减速是实测常态而非例外，因此复测仍可能出现小幅超限（如 0.021 量级），
届时应按 FAIL 如实记录，不得放宽 0.02、不得删失败条件。

## 4. “冲量从 3 降低到 1”注释不准确（只报告，未改代码）

`CollisionSettlementScene.ts` 第 22–24 行注释写 “C01 impulse candidate lowered 3->1”，
但旧版本中 `C01_IMPULSE_X` 已经是 1（第 25 行，本轮修复未改此参数），不存在本轮“从 3 降到 1”的变更，
注释会误导审查者以为参数被改过。按本轮“只提交分析报告、不修改代码”的要求，此处只指出问题与建议改法，
不实际修改：建议下轮获批改代码时将注释改为如
“C01 impulse candidate = 1 (dv=1m/s < sheep 2m/s) …”（删去 lowered 3->1 的历史叙述），
参数值保持 1 不变。

## 5. 速度限幅饱和时预测位置无法满足的情况

存在。`u = clamp(u_raw, -speed, speed)`，speed=2：

- 上界饱和在本分支不可能：触发条件等价于 u_raw < speed（第 1 节），故 u_raw 不会超过 +speed。
- 下界饱和可能：当 `u_raw < -speed`，即 `x0 + v_old*dt - speed*dt > L0 + 2*b*dt` 时，
  即使下一步全速后退（u=-2），两步后位置仍越过移动限界，pen2 > 0.02，公式目标无法达成。
  触发场景：羊已非常接近限界且旧速度大、箱速小或为负。例如 x0=L0（尚未触发拉回分支的临界）、
  v_old=2、b=0 时 u_raw=-2 恰在界上、pen2=0.02，但中间步 pen1=0.02+2*dt≈0.053 已超限；
  x0 更靠右则进入拉回分支而非本分支。箱速为负时下界饱和更容易发生。
- 拉回分支的限幅：u=clamp(b,-2,2)；b>2 时羊跟不上箱体（pen 偏小但可能脱离接触），
  b<-2 时羊退速不足（pen 增大超限）。
- 结论：限幅是速度上限的物理约束，饱和时“两步后落在限界上”不可达，代码没有对此做额外处理或日志标记；
  复测日志可由 driveVx 是否等于 -2.000 且 clampApplied=true 识别饱和步。是否需要加饱和诊断标记，
  待 ChatGPT 裁决，本轮不改代码。

## 6. ZIP 清单、SHA-256 与源码一致性

ZIP：`creator-c01-c10-test.zip`，27150 字节，
整体 SHA-256 `3c7f07054319ae405d123af2756f2daa7f0f37b5a052766b030a45d5385617ee`（与一致性说明记录一致）。
ZIP 内 13 个文件（另有目录项），解压后 `sha256sum -c SHA256SUMS.txt` 12 项全 OK（退出码 0）：

| 文件 | SHA-256 |
|---|---|
| README.md | 031a5b023cab6b251f5abcaa96be5d6c07dc73ffeb9c9c18ebc2858755458f0f |
| WINDOWS-OPEN-GUIDE.md | b7d014232b6f00ecd05ea3d24f2e7bb1ca1a4207fb5df7b9aa1d2e9223b53520 |
| SHA256SUMS.txt | 025481151996f58eb8b03066a29118365174fa352cc4f425ac9dc95140720672 |
| assets/scenes/README.md | afc4c2bce0db182c8ef1a2ca033d0c0ad48807e0a62094a476cda7a441100b1b |
| assets/scripts/CollisionSettlementScene.ts | 4da582359555eca2130d78204e30c565516b6905de10a400d413142ccf1ff9b3 |
| assets/scripts/DiagLog.ts | 7bb81e3decf5454b24c88361e06f7271e724404c91d0ec1ed1ce2220556abb76 |
| assets/scripts/SettlementLedger.ts | c2faec15bdf95d92bf87ac77c273ebd3d04a2abc77a2c8a790f18e47af8ed4d2 |
| docs/EXPECTED-VS-ACTUAL.md | 536c329afa30b99e664d4520eb7cb4f2f371b13de624279275b025d22a84ec11 |
| evidence/README.md | f2d91bad5d78a66b5e12bf6105d9c8a3edf2262e8cb3b6cdf41c91e9dddc36c1 |
| evidence/node-test-2026-12-14.log | 0981c25d9c19db5dca9486bcb36e4bc640f242581bc8360282ee159c96d63158 |
| package.json | 8729dc3ce89d8016cb45498871f5578c6f828782ccc182923a8989320d7941d3 |
| settings/README.md | a6b38d017dff2ba6b7c08f37c2f504a83374c7d0987152efcced79172bf164f3 |
| tests/settlement-ledger-test.mjs | fb8a9754e5774bd9eaab939cb7d6c4df427df5319623198d07064e3ecfb88909 |

（SHA256SUMS.txt 本身不在其清单内，上表为本报告实测补算。）

与 Commit 65a25b54 源码的一致性：本机以审查仓库工作副本
`reports/d1-prototype/creator-c01-c10-test/` 为该 Commit 的本地对应物实测比对——
ZIP 解压目录与审查副本逐文件 diff：ZIP 内 13 个文件与审查副本同名文件**内容完全一致**；
审查副本另有 3 个不在 ZIP 内的文件（SOURCE-ZIP-CONSISTENCY.md、
evidence/C01-FAILURE-ANALYSIS.md、evidence/creator-run-2026-12-14-c01c07.log，均为审查/历史证据，预期不在包内）。
故准确表述是“ZIP 内文件与 Commit 65a25b54 对应源码逐文件一致，但 ZIP 不是该目录的完整镜像”；
本机未联网核对 GitHub 上 65a25b54 的远端内容，此结论基于本地审查副本。

## 7. Node 测试没有验证新的 Bullet 运动限位算法

明确：没有。`tests/settlement-ledger-test.mjs` 只 import `SettlementLedger.ts` 的纯逻辑
（账本/冷却/Q12/三点采样数学/固定步规划），不 import `CollisionSettlementScene.ts`，
其中不含 driveVx/CLAMP/限位相关断言（grep 计数 0）。Node pass=47 fail=0 仅为 NODE-TESTED（E2），
证明结算纯逻辑未被本轮修复破坏；两步前瞻、接触三阶段、诊断日志均属 Creator/Bullet 行为，
Node 测试对它们零覆盖。C01 仍 UNVERIFIED（脚本判据全过也只标 UNVERIFIED 不判 PASS，
Bullet 穿透 UNAVAILABLE），C07 最高 DATA-ONLY，均须 Creator 3.8.6 + Bullet 复测后由 ChatGPT 判定。
