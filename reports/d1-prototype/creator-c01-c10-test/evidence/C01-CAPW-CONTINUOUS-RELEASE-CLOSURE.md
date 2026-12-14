# C01 capW、pipelineOk3 与连续释放最终闭合审查（纯分析）

结论先行：①capW 的 `M_t(u)=max(A_t,u)` 依赖"未来指令不超过当前候选 u"，
连续释放时该假设被下一步上升打破，故 capW 的保证区间必须缩短为
"到下一次释放步为止"，下一次释放由当步重算的 releaseOk 无缝接管
（第 2 节证明接管无缺口）。②capW 是生成指令的主要安全约束（h=1..3），
pipelineOk3 是与 capW 同式核验的独立诊断检查，二者不重复收费
（第 3 节）。③h=4 约束在每步重发 capW 的前提下冗余，剔除出 capW
（第 4 节）。④正常单调段索引逐项修正：capW(s-2) 的 h=1/2/3 分别
约束 pen_{s-1}/pen_s/pen_{s+1}，中间状态不再冒充最终结论（第 1 节）。
本轮未改源码、未更新 ZIP、未运行 Creator、未改冻结参数。
CLAMP_GAP=0.020m、内部目标 0.015m 不变；scriptGeomMaxIntrusion 不是
Bullet 真实穿透；C01 UNVERIFIED；C07 最高 DATA-ONLY；C11/C12 与正式
工程未触碰。代码与 ZIP 哈希未变（CollisionSettlementScene.ts
`4da58235…`，ZIP `3c7f0705…`）。

记号同前轮：dt=1/60，speed=2，pen_k=x_k+0.75-boxX_k，
L*_k=boxX_k-0.735（pen=0.015 处），u_k 本步指令，w_k=u_{k-d_k}，
d_k∈[0,Dmax=2] 任意变化，dx_k<=phi(w_k)+e_max，
phi(w)=alpha_hi·w·dt（w>=0）/alpha_lo·w·dt（w<0），单调递增，
boxDeltaX_k>=Bmin 故 L*_{k+1}>=L*_k+Bmin。参数 alpha 界/e_max/Bmin/
Dmax=2 均为候选假设，未经 Creator 标定；仿真参数是假定值。

## 1. 正常单调段索引证明（修正版）

单调段：链 …>=u_{s-4}>=u_{s-3}>=u_{s-2}>=u_{s-1}>=u_s>=…，
每步 releaseOk 不成立（或成立但未上升），ub=prevU。
capW 在步 s-2 发出时，候选 u=u_{s-2}，历史 (a,b)=(u_{s-4},u_{s-3})，
约束的是其后三个步末状态，逐项如下：

| capW(s-2) 约束 | 实际步 | 窗口 W | 窗口最大值 | 位移上界 | 限界变化 | 结论 |
|---|---|---|---|---|---|---|
| h=1 | s-2 | (u_{s-4},u_{s-3},u_{s-2}) | u_{s-4} | dx<=phi(u_{s-4})+e_max | L*_{s-1}>=L*_{s-2}+Bmin | pen_{s-1}<=0.015（中间状态） |
| h=2 | s-1 | (u_{s-3},u_{s-2},u_{s-1}) | u_{s-3} | dx<=phi(u_{s-3})+e_max | L*_s>=L*_{s-2}+2Bmin | pen_s<=0.015 |
| h=3 | s | (u_{s-2},u_{s-1},u_s) | u_{s-2} | dx<=phi(u_{s-2})+e_max | L*_{s+1}>=L*_{s-2}+3Bmin | pen_{s+1}<=0.015 |

推导：h 约束为 x_{s-2}+Σ_{t=0}^{h-1}(phi(M_t)+e_max)<=L*_{s-2}+h·Bmin，
M=(u_{s-4},u_{s-3},u_{s-2})（单调时 max(a,b,u)=a、max(b,u)=b）。
实际 x_{s-2+h}=x_{s-2}+Σdx，逐步 dx 上界与 M_t 逐项对应，
L*_{s-2+h}>=L*_{s-2}+h·Bmin，相减即 pen_{s-2+h}<=0.015。
下标核对：指令 u_i 只出现在步 i,i+1,i+2 的窗口；capW(s-2) 的
h=3 项 phi(u_{s-2}) 对应步 s 对 u_{s-2} 的第三次（最后一次）可能
积分，不多不少。前轮报告第 3 节第 1 项把 h=3 的结论 pen_{s+1}
与中间步混述，本节逐项分开，中间状态 pen_{s-1} 只作归纳台阶。
归纳闭合：每步 capW 重新承诺其后 3 步，任一步末 pen 同时被
三代 capW 覆盖，取最早一代即得上界；链单调保证 M_t 逐代不增。

## 2. capW 与连续释放的假设冲突及接管证明

冲突属实：capW(k) 的 M_1=max(b,u_k)、M_2=u_k 假设
u_{k+1},u_{k+2}<=u_k。若步 k+1 再次 releaseOk 成立并上升
u_{k+1}>u_k，则步 k+1 窗口最大值=max(b,u_k,u_{k+1})>M_1，
capW(k) 的 h=2、h=3 约束不再约束实际位移。处理：明确缩短
capW(k) 保证区间为步 k..r-1（r 为 k 之后第一个上升释放步，
无释放则到 k+2），并证明 releaseOk(r) 无缝接管：

- 入口 pen_r 安全：r=k+1 时由 capW(k) h=1（窗口 (a,b,u_k)，
  与未来无关）；r=k+2 时 u_{k+1}<=u_k（未上升），capW(k) h=2
  的 M_1 有效；r=k+3 时同理 h=3 有效；r>=k+4 时中间各步 capW
  已逐代接管（第 1 节归纳），pen_r 由 capW(r-3) h=3 保证。
- releaseOk(r) 覆盖：∀t=0..4，x_r+t(phi(speed)+e_max)<=L*_r+t·Bmin，
  实际每步 w<=speed、dx<=phi(speed)+e_max、L* 每步至少移 Bmin，
  故 pen_{r+1}..pen_{r+4}<=0.015，不依赖 capW(k) 的失效部分。
- 释放后 capW 恢复：步 r 起新候选 u_r，capW(r) 按新历史
  (u_{r-2},u_{r-1}) 收费；其后若再上升，同理以 r' 为新接管点。
  每个步末至少被一个有效承诺覆盖，无空档、无重复收费。

五种序列（理想版 alpha=1、e=0、Bmin=0，dt=1/60，phi(2)=0.0333；
releaseOk 需 L*-x>=4·0.0333=0.1333；数值经离线脚本复算，
maxPen 含初始状态）：

1. k 释放、k+1 不释放（等值延续）：x_0=-0.90、箱静止、hist=(0,0)。
   k=0：L*-x=0.1650，releaseOk 成立，capW=2，u_0=2；
   k=1：x=-0.8667，L*-x=0.1317<0.1333，releaseOk 失效，
   ub=u_0=2，capW=2，u_1=2（单调等值，未上升）。
   pen_1 由 releaseOk(0) t=1 与 capW(0) h=1 双覆盖；
   pen_2 起由 capW(1)（hist=(0,2)，M=(2,2,u_1)）接管。
   全程 maxPen=-0.0500（贴行段，见第 6 节）。
2. k、k+1 连续释放：箱每步 +0.04。k=0..9 releaseOk 逐歩重算
   均成立（距离 0.1650→0.1267 期间箱移使距离回升），u 连续=2，
   hist 恒 (2,2)，旧指令在窗口内重复积分 w=2（d 任意）。
   每步 pen_{k+1} 由当步 releaseOk t=1 直接保证；
   capW(k) 的 h=2/h=3 假设（未来<=u_k=2）此时恰成立（u 已顶格），
   无冲突；冲突只在 u_k<speed 且下一步上升时出现，由接管证明覆盖。
   maxPen（含初始 pen_0=-0.1500）=-0.0517。
3. k 释放、k+1 许可失效且 capW 压速：序列 2 的 k=10 箱停，
   releaseOk 失效（距离 0.1267），u_10=2（ub=prev）；
   k=11：x=-0.5667、box=0.24、距离 0.0933，hist=(2,2)，
   capW 由 h=3 解得 u_11=0.300（M=(2,2,0.3)，
   累计 0.0333+0.0333+0.0050=0.0717<=0.0933，h=3 恰绑定），
   单调恢复。pen_12 由 capW(11) h=1、pen_13 由 h=2、
   pen_14 由 h=3 保证；releaseOk(9) 的覆盖到 pen_13 为止，
   重叠无空档。
4. k 许可失效、k+1 重新满足：x_0=-0.90、箱静止 3 步后每步 +0.05。
   k=3：releaseOk 失效，u_3=2（ub=prev）；k=4：箱移至 0.05，
   距离回升至 0.1667，releaseOk 重新成立，u_4=2。
   pen_4 由 capW(3) h=1（hist=(2,2)，M_0=2）保证入口，
   pen_5..pen_8 由 releaseOk(4) 覆盖。maxPen=-0.0167。
5. 多次连续释放后旧指令重复积分：序列 2 中 hist=(2,2) 恒定，
   任一 d∈{0,1,2} 的 w 均为 2，同一指令 u_i 在步 i,i+1,i+2
   可被积分三次；releaseOk 每步按 phi(speed) 逐歩收费，
   重复积分不超收费。许可失效步（k=10）起 capW 按
   M=(2,2,u) 收费，旧指令的剩余两次积分（步 k、k+1 窗口含 2）
   被 h=1、h=2 逐项计入，不漏。

## 3. capW 与 pipelineOk3 的职责（唯一伪代码）

1. capW 是生成指令的主要安全约束：u 必须 <=capW（且 <=ub）。
2. pipelineOk3 是独立诊断检查：以候选 u 复算 h=1..3 累计约束。
   数学上与 capW 约束同式，u<=capW 时必然通过；其价值在检出
   实现错误、历史状态与记录不一致、数值异常——失败即说明
   前提或实现已破，不得继续宣称保证。
3. 不重复计算：两者评估同一组累计和，取"与"不取"和"；
   位移只收费一次（capW），pipelineOk3 不再叠加约束。
4. 任一失败进 FAIL：capW 无解（u=-speed 时 h 约束仍破）、
   rawCap<-speed、pipelineOk3 破、入口 pen>0.015、
   boxDeltaX<Bmin、dx 超 phi(窗口最大值)+e_max。
   FAIL 锁存（latch），后续即使 pen 回到安全也不解除判定。
5. FAIL 后 u=-speed 只是止损：历史已承诺的重复积分救不回，
   无数学安全保证；日志必须标 stopLossOnly，不得标安全速度。
6. 历史本身不可行时如实报告：记录 hist、x、L*、M_t 累计、
   首个违规 h 与超出量，verdict=FAIL；禁止 clamp 后把
   -speed 当作 capW 解、禁止删除该步采样。

```text
state: hist=(a,b)=(u_{k-2},u_{k-1})（出生 (0,0) 并声明）, failLatch=false
each step k:
  读 x_k, boxX_k; L*=boxX_k-0.735; pen_k=x_k+0.75-boxX_k
  if pen_k>0.015: failLatch=true; record entryViolation
  # capW: 满足 h=1..3 的最大 u; 左端单调不减, 二分或分段解
  M(u)=[max(a,b,u), max(b,u), u]
  capW = max{ u in [-speed,speed] : ∀h=1..3,
              x_k+Σ_{t<h}(phi(M_t(u))+e_max) <= L*+h*Bmin }
         若 u=-speed 仍破 -> capW=INFEASIBLE
  releaseOk = ∀t=0..4: x_k+t*(phi(speed)+e_max) <= L*+t*Bmin  # 每步重算, 不缓存
  ub = speed if releaseOk else b          # b=u_{k-1}, 单调上限
  rawCap = min(capW, ub)                  # 先算原始值, 禁止先 clamp
  if capW==INFEASIBLE or rawCap<-speed:
      failLatch=true; record saturation(hist,x_k,L*,首违规h,超出量)
      u_k=-speed                          # 止损, 无保证
  else:
      u_k=clamp(rawCap,-speed,speed)      # 仅上界截断
      if not pipelineOk3(k,u_k):          # h=1..3 同式复算
          failLatch=true; record pipelineBroken; u_k=-speed
  发出 u_k; hist=(b,u_k); 记录 k,x_k,boxX_k,pen_k,hist,capW,
      releaseOk,ub,rawCap,u_k,failLatch
  步末核验: dx_k<=phi(max(a,b,u_k))+e_max 且 boxDeltaX_k>=Bmin,
      否则 failLatch=true, record pipelineBroken/boxVelMismatch
verdict: failLatch -> FAIL; 否则脚本判据全过也只标 UNVERIFIED
      （Bullet 真实穿透 UNAVAILABLE, 不判 PASS）
```

## 4. capW 完整可行性（Dmax=2）

历史 (a,b)=(u_{k-2},u_{k-1})，候选 u，未来单调承诺下
M_0=max(a,b,u)、M_1=max(b,u)、M_2=u、M_3=u
（M_3 对应步 k+3 窗口 (u_{k+1},u_{k+2},u_{k+3})，各 <=u）。
全部不等式（h=1..4）：

```text
h=1: x+phi(M_0)+e_max                         <= L*+Bmin
h=2: x+phi(M_0)+phi(M_1)+2e_max               <= L*+2Bmin
h=3: x+phi(M_0)+phi(M_1)+phi(M_2)+3e_max      <= L*+3Bmin
h=4: x+phi(M_0)+phi(M_1)+phi(M_2)+phi(M_3)+4e_max <= L*+4Bmin
```

必要性：h=1 防 a 在步 k 最后一次积分即破（a 大、距离近时绑定）；
h=2 防 b 在步 k、k+1 重复积分（hist=(0,2) 反例，首违规 k+1）；
h=3 防 u 在步 k、k+1、k+2 三次积分（释放 u=2 后单调等值延续）；
h=4 防 u_{k+1}=u 在步 k+3 再积分——但每步重发 capW 时，
pen_{k+4} 已由 capW(k+1) 的 h=3 约束
（M'=(max(b,u,u_{k+1}),max(u,u_{k+1}),u_{k+1})）覆盖，
且连续释放时 M_3=u 假设本身失效、须 releaseOk 接管，
故 h=4 冗余且假设更强，剔除出 capW；仅当控制器可能跳步
（不每步重算）时才需 h=4，且仍须未来单调承诺。
简化：单调段 a>=b>=u 时 M=(a,b,u)，退化为原 cap 求和式；
释放段 u>=b 时 M_1=M_2=u，h=3 为主要绑定约束；
u<0 时 phi(u)=alpha_lo·u·dt<0，M_2 项为负、帮助回收，
但 M_0/M_1 若被历史正指令占据，负 u 救不了 h=1/h=2，
无解即饱和 FAIL。回收能力前提：phi(-speed)+e_max-Bmin<0，
即 alpha_lo·speed·dt>e_max-Bmin，否则全速后退仍净前进、
无保证。箱体反向 Bmin<0：公式不变，RHS 每步收紧 |Bmin|，
releaseOk 与 capW 自动变严；Bmin 无下界则无保证。
箱体位移与速度回读不一致：证明只用实际 boxDeltaX（经 L* 进入），
boxVx 不入公式；boxDeltaX>=Bmin 时不一致不影响保证，
只记 boxVelMismatch 诊断；boxDeltaX<Bmin 时前提破、FAIL 锁存。
左端关于 u 单调不减（phi、max 均单调），可行集为区间
[-speed,capW] 或空集，二分求解确定性收敛；等号设计无余量，
数值实现须用 <= 比较并记录原始浮点值，不得事后放宽。

## 5. 最终状态机证明（状态转移表）

前提：参数界成立、d_k∈[0,2]、无速度覆盖、每步执行第 3 节伪代码、
入口 pen<=0.015、releaseOk 每步重算不缓存。

| 状态 | 历史/指令特征 | 安全保证来源 |
|---|---|---|
| 1 正常单调段 | 链单调不增，ub=prev | capW 归纳（第 1 节） |
| 2 首次释放（步 k） | releaseOk(k) 成立，u_k 可上升 | releaseOk 覆盖 pen_{k+1}..pen_{k+4}；pen_k 入口由前代 capW |
| 3 释放后第一步 k+1 | 窗口 (u_{k-1},u_k,u_{k+1})，u_{k+1}<=u_k 或再释放 | 未再释放：capW(k) h=2 + capW(k+1)；再释放：releaseOk(k+1) 接管（第 2 节） |
| 4 释放后第二步 k+2 | 窗口 (u_k,u_{k+1},u_{k+2}) | capW(k) h=3 或 releaseOk(k) t=3；capW(k+2) 种子承诺建立 |
| 5 释放后第三步 k+3 | 窗口最大值 u_{k+1} | releaseOk(k) t=4；同时 capW(k+1) h=3 覆盖 pen_{k+4} |
| 6 历史窗口恢复单调 | 步 k+4 起窗口全为释放后指令且单调 | 回到状态 1 归纳 |
| 7 再次释放 | 重新满足 releaseOk（当步 x、L*） | 同状态 2，与间隔无关；间隔<4 步覆盖重叠无空档 |
| 8 连续释放 | 每步 releaseOk 成立，u 可连续上升/顶格 | 每步 releaseOk t=1 直接保证 pen_{k+1}；capW 保证区间逐歩缩短并被接管 |
| 9 释放失效 | releaseOk 不成立，ub=prev 恢复单调 | 上一步 releaseOk 覆盖残余步 + capW 按窗口最大值收费（M_0=M_1=峰值） |
| 10 重新获得许可 | 箱远离使 releaseOk 再成立 | 入口 pen 由 capW 保证，之后同状态 2/7 |

未证明（明确标记）：无入口条件的自由段进入、窗口外重复积分/
任意速度覆盖、Dmax 无上界、参数界不成立、控制器跳步。
只能检出 FAIL/UNVERIFIED，不以仿真代替。

## 6. 仿真（最大值含初始状态；仿真不代替证明）

离线对抗搜索（每步 w∈窗口三指令、alpha∈{alpha_lo,alpha_hi}、
e∈{0,e_max}、boxDeltaX∈选项集全分支，状态去重，控制器为
第 3 节伪代码）：

| 案例 | 参数 | 覆盖 | 结果 |
|---|---|---|---|
| 理想版箱静止/移动 | alpha=1,e=0,Bmin=0,boxDeltaX∈{0,0.04},x_0=-3 | 80 步全分支，258418 状态 | maxPen=0.014999（含 pen_0=-2.25），无违规 |
| 箱反向 | Bmin=-0.01,boxDeltaX∈{-0.01,0,0.04},x_0=-3 | 59 步，360104 状态后截断 | maxPen=0.014999，无违规；截断后未覆盖，不称完整证明 |
| 保守版 | alpha∈[0.85,1.05],e_max=0.0005,Bmin=0,x_0=-1.2 | 15 步状态爆炸截断 | maxPen=0.015000（贴线等号）；截断搜索含 1e-6 舍入量级的 capW 无解假象，系状态去重舍入与等号设计叠加，未作违规结论，须以证明为准 |
| 负速+正扰动 | alpha_lo=0.85,alpha_hi=1,e_max=0.0005,箱静止,x_0=-1.2 | 17 步截断 | maxPen=0.014999，无违规；截断未全覆盖 |
| 五种释放序列 | 理想版，确定性轨迹（第 2 节） | 连续释放/失效/重获/旧指令重复 | maxPen 分别 -0.0500/-0.0517/-0.0167（含初始） |
| 非单调历史 | hist=(0,2),x=L*-0.05,理想版 | capW 无解检出 | pipelineOk3/capW 判 FAIL（前轮反例 maxPen=0.0317） |

未覆盖：保守版贴行段全程对抗（状态爆炸）、Dmax>2、参数界外、
速度覆盖、Creator/Bullet 真实管线。贴线等号（maxPen 恰 0.015）
意味着真实 Bullet 中任何未建模微扰都可能使内部目标超限，
届时须如实 FAIL/UNVERIFIED，不得放宽 CLAMP_GAP=0.020m、
不得漏采样、不得事后覆盖最大值、不得删失败条件。

## 7. 结论分级

1. **数学已证明**（前提：第 5 节全部）：capW(h=1..3)+单调+
   releaseOk(4步,每步重算)+pipelineOk3 诊断+rawCap 先行检查+
   FAIL 锁存，对任意变化延迟 d_k∈[0,2]（含窗口内重复/跳过）、
   连续释放/失效/重获全部切换，保证每步 pen<=0.015；
   capW 保证区间缩短与 releaseOk 接管无缺口（第 2 节）。
2. **依赖 Creator 3.8.6 + Bullet 实测**：Dmax 上界与延迟变化、
   alpha_lo/alpha_hi、e_max、Bmin 逐步 boxDeltaX、速度覆盖来源、
   reset 入口语义、单调下持续接触有效性、贴线等号的数值余量。
3. **目前无法保证**：无入口进入、窗口外重复/任意覆盖、
   延迟无上界、参数无界、入口已破且延迟>=1、控制器跳步。
   只能检出 FAIL/UNVERIFIED。

最终建议：capW(h=1..3)+pipelineOk3+单调+releaseOk+FAIL 锁存
为唯一候选，适用边界即全部前提。Bullet 真实穿透仍
UNAVAILABLE/UNVERIFIED，须独立探针；C01 UNVERIFIED；
C07 最高 DATA-ONLY。本报告纯分析，待 ChatGPT 独立复核，
不自行实施。
