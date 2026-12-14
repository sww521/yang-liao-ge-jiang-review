# C01 单调限速：释放边界与变化延迟证明补全（纯分析）

结论先行：①原释放条件 `x_k+(Dmax+1)speed·dt<=L*_k` 不充分——保守模型下须覆盖
**Dmax+2 步**最坏位移（第 1 节推导），理想模型也要从 3 步改 4 步（Dmax=2）。
②原 pipelineOk（历史指令逐条求和）在变化延迟下**低估**未来最大位移：历史
(u_{k-2},u_{k-1})=(0,2)、u_k=0 时旧检查通过、最坏两步却破冻结阈值（第 2 节反例）；
须改用窗口最大值版 pipelineOk2。单调段内两者等价，这正是单调约束不可取消的原因。
③单调段切换五种情况中，A/C/D 在修正释放条件后可证，B（自由段进入）须加
入口条件、E（窗口外重复/覆盖）不可证只能检出（第 3 节）。
本轮未改代码、未更新 ZIP、未运行 Creator、未改冻结参数。
CLAMP_GAP=0.02m、内部目标 0.015m 不变；脚本几何侵入不是 Bullet 真实穿透；
C07 保持 DATA-ONLY；C11/C12 与正式工程未触碰。
代码与 ZIP 哈希未变（CollisionSettlementScene.ts `4da58235…`，ZIP `3c7f0705…`）。

记号同前轮：dt=1/60，speed=2，pen=x+0.75-boxX，L*=boxX-0.735（pen=0.015 处），
u_k 本步指令，w_k=u_{k-d_k} 实际积分速度，d_k∈[0,Dmax] 任意变化，
dx_k=alpha_k·w_k·dt+e_k，0<alpha_lo<=alpha_k<=alpha_hi，e_k<=e_max，
boxDeltaX_k>=Bmin。phi(w)=alpha_hi·w·dt（w>=0）/alpha_lo·w·dt（w<0），
dx_k<=phi(w_k)+e_max，phi 单调递增。全部参数（alpha 界、e_max、Bmin、Dmax=2）
均为候选假设，未经 Creator 标定；仿真参数是假定值，不是实测参数。

## 1. 保守模型释放条件推导（覆盖 Dmax+2 步）

释放定义：步 k 允许 u_k>u_{k-1}（单调上限临时解除一次），u_k<=speed，
且步 k+1 起立即恢复单调 u_{k+1}<=u_k、u_{k+2}<=u_{k+1}、…；
cap 组与 rawCap 饱和检查在释放步照常执行（释放只免单调上限，不免 cap）。
释放前历史任意（但每条 <=speed），释放后遗留历史与新指令的最坏情形：
每一步的窗口最大值都可能等于 speed——步 k..k+Dmax 可重复积分 u_k=speed
（d 依次 0,1,…,Dmax），步 k+Dmax+1 窗口为 (u_{k+1},…,u_{k+Dmax+1})，
其中 u_{k+1} 可等于 u_k=speed（单调只要求不增），d=Dmax 仍可积分 speed。
故最坏连续 speed 积分步数为 **Dmax+2**，不是 Dmax+1。
逐步最坏位移与限界变化（t=1..Dmax+2）：

| 步 | 最坏 w | 最坏 dx | 限界 L* 至少移动 | pen 上界增量 |
|---|---|---|---|---|
| k+t-1 | speed | phi(speed)+e_max=alpha_hi·speed·dt+e_max | Bmin | phi(speed)+e_max-Bmin |

释放条件（对每个 t=0..Dmax+2 都须成立，t=0 即当前 pen<=0.015）：

```text
releaseOk(k):  ∀t∈[0,Dmax+2]:  x_k + t·(alpha_hi·speed·dt + e_max) <= L*_k + t·Bmin
```

alpha_hi·speed·dt+e_max>Bmin 时 t=Dmax+2 最严；否则 t=0 最严，故须逐 t 检查、
不能只查末项。数值例（假定 alpha_hi=1.05、e_max=0.0005、Bmin=0、Dmax=2）：
phi(speed)=0.0350，每步最坏 0.0355，4 步共 0.1420，
释放要求 L*_k-x_k>=0.1420m；旧理想条件只要求 3·2·dt=0.1000m，
少算一步 speed 位移加全部保守余量。边界轨迹（x_k=L*-0.1420、box 静止、
w=speed 连积分 4 步、alpha=alpha_hi、e=e_max）：
pen 依次 -0.1270（初始）→-0.0915→-0.0560→-0.0205→0.0150，
全程最大值（含初始）0.0150，恰守内部目标；若按旧条件在 L*-x=0.1000 时释放，
同序列 pen 第 3 步即达 0.0215 破冻结阈值——旧条件确实不充分。
释放覆盖步数小结：释放步 k 起 Dmax+2 步由释放条件直接保证；
步 k+Dmax+2 起由单调段归纳接管（第 3 节 C/D，归纳所需的四代单调链
u_{k+Dmax-2}>=…>=u_{k+Dmax+1} 此时已全部是释放后指令）。

## 2. pipelineOk 复核：原版低估，修正版 pipelineOk2

问题：历史 (u_{k-2},u_{k-1})=(2,1)、u_k=0 时未来能否连续选较早的 2？
不能：u_{k-2} 只在步 k 的窗口内，步 k+1 窗口 (u_{k-1},u_k,u_{k+1}) 已不含它。
但换序即破：历史 (0,2)、u_k=0 时 u_{k-1}=2 在步 k（d=1）与步 k+1（d=2）
各积分一次，同一指令重复两次。原 pipelineOk 按 distinct 历史求和
phi(0)+phi(2)，低估最坏累计 phi(2)+phi(2)。

反例（理想版 alpha=1、e=0、Bmin=0、box 静止，x_k=L*-0.05=-0.785）：
原检查 j=2：x_k+phi(u_{k-2})+phi(u_{k-1})=L*-0.05+0.0333<=L* 通过；
最坏序列 d_k=1（w=2）、d_{k+1}=2（w=2 重复）、d_{k+2}=0（w=0）：
pen 依次 -0.0350（初始）→-0.0017→**0.0317 破冻结阈值（首违规 k+1）**→0.0317。
全程最大值（含初始）0.0317。原 pipelineOk 不充分，结论成立。

区分五类量：已发生位移已含在 x_k 中、不得再加；仍可积分的历史指令
u_{k-Dmax}..u_{k-1} 各自剩余寿命为其下标+Dmax-k+1 步、可在寿命内任意步
重复积分（最多重复剩余寿命次数）、也可被跳过；新指令 u_k 寿命 Dmax+1 步。
未来第 t 步（t=0,1,…）窗口最大值
M_t=max(u_{k-Dmax+t},…,u_{k-1},u_k,…,u_{k+t})，
检查时未来指令按最坏取 speed、或按将执行的单调上限取界，二选一须声明。
修正版（未来指令以 speed 为界的最坏版）：

```text
pipelineOk2(k):  ∀h=1..Dmax+2:
    x_k + Σ_{t=0}^{h-1} (phi(M_t) + e_max) <= L*_k + h·Bmin
  其中 M_t = max( max_{i=k-Dmax+t..k-1} u_i , u_k , speed·[t>=1] )
```

h 只需到 Dmax+2：其后窗口全为未来指令、由未来各步的 cap/单调重新承诺。
单调段内 u_{k-Dmax}>=…>=u_k，M_t=u_{k-Dmax+t}，pipelineOk2 退化为原求和版——
原版只在单调不变式下充分，脱离单调（自由段、释放瞬间、入口）必须用 pipelineOk2。
同理 cap_j 的求和形式也只在单调段内有效；非单调时 cap 须按 M_t 形式解
（phi(max(M_t^{hist},u_k)) 逐 h 约束），否则 cap 本身低估重复积分。
本方案以"单调+释放条件"保证 cap 求和形式的前提，pipelineOk2 作独立核验与检出。

## 3. 单调段切换证明（五种情况）

前提（全部）：参数界成立、d_k∈[0,Dmax]、无速度覆盖、cap 组每步执行、
rawCap 先行饱和检查、入口 pen_0<=0.015。核心归纳（单调链覆盖四代时）：
步 k 窗口最大值=u_{k-Dmax}；u_{k-Dmax} 发出时 cap_{Dmax} 保证
x_{k-Dmax}+Σ_{i=0}^{Dmax}phi(u_{k-Dmax-Dmax+i})+(Dmax+1)e_max
<=L*_{k-Dmax}+(Dmax+1)Bmin（Dmax=2 即前轮四代式）；
中间各步 dx<=phi(该步窗口最大值)+e_max，窗口最大值依次为更早的单调指令，
限界每步至少移 Bmin，相减得 x_k+phi(u_{k-Dmax})+e_max<=L*_k+Bmin，
即 pen_{k+1}<=0.015。负速度时 phi 用 alpha_lo：w<0 的 dx 上界
alpha_lo·w·dt+e_max 仍由 phi 单调性覆盖；正向扰动 e_max 已逐项计入；
释放时速度上升只发生在释放步、由释放条件整段覆盖，不进归纳。

- A 单调段内部：上述归纳，成立。最坏延迟序列 d_k=Dmax 恒定或任意变化均被
  窗口最大值界覆盖，控制器只需自记指令历史，不需知道 d_k。
- B 自由段进入单调段：**无条件进入不可证**（第 2 节反例正是非单调历史
  (0,2,0) 的后果）。限制：进入步 s 须满足与释放相同的入口条件
  releaseOk(s)（覆盖 Dmax+2 步），或单调从出生起执行（u_{-1} 基线=speed、
  历史空、x_0=-3 远离限界，入口条件自动成立）。不满足入口条件时禁止宣称保证，
  只能 pipelineOk2 检出并记 FAIL/UNVERIFIED。
- C 单调段释放：释放步 k 满足 releaseOk(k)（Dmax+2 步版）且 cap 照常执行时，
  步 k..k+Dmax+1 由释放条件逐 t 保证 pen<=0.015（最坏 w=speed 连积分、
  alpha=alpha_hi、e=e_max、boxDeltaX=Bmin，已在第 1 节逐项列明）；
  步 k+Dmax+2 起四代单调链全为释放后指令，归纳接管。成立。
- D 释放后再次进入/再次释放：再次释放须重新满足 releaseOk（以当步 x、L* 计），
  两次释放之间单调链不断；每次释放的 Dmax+2 步覆盖与归纳接管同 C。
  若箱体加速远离使 releaseOk 长期成立，可连续多步上升——每步都重新核验
  releaseOk，等价于自由段但每步有界，仍安全；一旦 releaseOk 不成立，
  当步起恢复单调上限 u_k<=u_{k-1}，历史为非增或刚释放的单峰，
  窗口最大值仍可界（峰值 speed 的剩余寿命被上一步 releaseOk 覆盖）。
  成立，但实现必须每步重算 releaseOk，不得缓存释放许可。
- E 释放/任意时刻旧指令窗口外重复或速度覆盖：**不可证**。窗口外重复 speed
  任意次、或 w 被任意覆盖时，任何速度层方案都无保证；只能靠逐步
  dx/boxDeltaX 日志检出（实际 dx 超 phi(窗口最大值)+e_max 即记
  pipelineBroken/FAIL），结论降 UNVERIFIED。不得用仿真代替此证明缺口。

## 4. 保守约束独立复核

dx_k<=phi(w_k)+e_max 的前提：alpha_k∈[alpha_lo,alpha_hi] 且 alpha_lo>0、
e_k<=e_max、w_k 确为窗口内某条指令。phi 分段：w>=0 用 alpha_hi（位移最大），
w<0 用 alpha_lo（后退最少、dx 最大），phi 在 0 处连续、整体单调递增，
故 w<=M 蕴含 phi(w)<=phi(M)，窗口最大值界成立。
负速度+正向扰动组合：dx<=alpha_lo·w·dt+e_max，e_max 与后退量相加不抵消，
cap 解 phi(u_k)<=R 时 R<0 用 alpha_lo 作除数（前轮公式），
回收能力要求 alpha_lo 有正下界且 e_max<alpha_lo·speed·dt，否则即使
u=-speed 也可能净前进，饱和检出 FAIL、无保证。
箱体位移下界 Bmin 须逐步以 boxDeltaX 实测核验（boxVx 仅旁证，
不一致记 boxVelMismatch 并以 boxDeltaX 为准降级）；
Bmin 若为负（箱可反向），释放条件与 cap 中 t·Bmin 项自动收紧，
但 Bmin 无下界时无保证。历史单调性由控制器自身执行并记录，
覆盖发生即前提失效、按 E 检出。入口条件见 B。

## 5. 完整伪代码

```text
state: hist = [u_{k-Dmax}..u_{k-1}]（出生为空、按 0 填充并声明）, prevU = speed
each step k:
  L = boxX_k - 0.735
  caps[j] (j=0..Dmax):  # 单调前提下求和形式；非单调历史时改 M_t 形式
      R = L + (j+1)*Bmin - x_k - Σ_{i=1..j} phi(u_{k-i}) - (j+1)*e_max
      caps[j] = R / ((alpha_hi if R>=0 else alpha_lo) * dt)
  rawCap = min(caps)                       # 先算原始值，禁止先 clamp
  saturated = rawCap < -speed
  pipeOk = pipelineOk2(k)                  # 窗口最大值版，含 u_k 候选前先查历史版
  releaseOk = ∀t=0..Dmax+2: x_k + t*(alpha_hi*speed*dt+e_max) <= L + t*Bmin
  if saturated or not pipeOk: record FAIL; u_k = -speed   # 止损，不宣称保证
  else:
      ub = speed if releaseOk else prevU   # 释放只免单调上限，cap 仍生效
      u_k = clamp(min(speed, rawCap, ub), -speed, speed)
  issue u_k; hist.push(u_k); prevU = u_k
  log: k,x_k,boxX_k,hist,caps,rawCap,saturated,pipeOk,releaseOk,u_k
  next step verify: dx_k <= phi(max window)+e_max, boxDeltaX_k >= Bmin
      else record pipelineBroken / boxVelMismatch, verdict FAIL/UNVERIFIED
```

## 6. 仿真（最大值含初始状态；仿真不代替证明）

对抗搜索（每步 d∈{0,1,2}、alpha∈{alpha_lo,alpha_hi}、e∈{0,e_max}、
boxDeltaX=Bmin 全分支，状态去重）：

| 案例 | 参数 | 结果 |
|---|---|---|
| 理想版单调+释放 | alpha=1,e=0,Bmin=0,x_0=-3,300 步 | maxPen=0.0150（含 pen_0=-2.25），无违规 |
| 保守版单调+释放 | alpha∈[0.85,1.05],e_max=0.0005,Bmin=0,x_0=-3 | 贴行段 maxPen=0.0150（k=64 首达），状态空间在 k=65 超 70 万截断，未违规；截断后未继续，不宣称全程仿真覆盖 |
| pipeline 反例 | 历史(0,2),u_k=0,x_k=L*-0.05,理想版 | 首违规 k+1，maxPen=0.0317（含初始） |
| 释放边界 | alpha_hi=1.05,e_max=0.0005,x_k=L*-0.1420,w=speed×4 | maxPen=0.0150（含初始 -0.1270） |
| 旧释放条件反例 | x_k=L*-0.1000,w=speed×4,同保守参数 | pen 第 3 步 0.0215 破冻结，maxPen=0.0355 |

逐步轨迹：pipeline 反例与释放边界见第 1、2 节；变化延迟原上限组反例
（k=68 首违规、maxPen=0.0500）见前轮报告，未重复。

## 7. 结论分级

1. **理想/保守数学模型已证明**（前提：第 3 节全部）：单调段内部、满足
   Dmax+2 步释放条件的释放与再释放、满足入口条件的进入，对任意变化延迟
   d_k∈[0,Dmax]（含窗口内重复/跳过）保证每步 pen<=0.015；
   pipelineOk2 是变化延迟下正确的管线核验，原求和版仅单调段内等价。
2. **依赖 Creator 3.8.6 + Bullet 实测**：d_k 是否变化及其上界 Dmax、
   alpha_lo/alpha_hi、e_max、Bmin（逐步 boxDeltaX）、回读与 reset 语义、
   单调约束下持续接触是否仍成立。参数标定前结论只到模型层。
3. **目前无法保证**：无入口条件的自由段进入、窗口外重复/速度覆盖（E）、
   延迟无上界、alpha_lo=0 或 e_max 过大需回收、Bmin 无下界、入口已破且延迟>=1。
   只能检出 FAIL/UNVERIFIED，不得放宽 CLAMP_GAP、漏采样、覆盖最大值或删失败条件。

最终建议不变：保守版广义上限组 + 单调不增 + Dmax+2 步释放条件 +
pipelineOk2 + rawCap 先行饱和检查，作为唯一候选；适用边界即上述全部前提。
Bullet 真实穿透仍 UNAVAILABLE/UNVERIFIED，须独立探针；C01 UNVERIFIED；
C07 最高 DATA-ONLY。本报告为纯分析，待 ChatGPT 独立复核，不自行进入实施。
