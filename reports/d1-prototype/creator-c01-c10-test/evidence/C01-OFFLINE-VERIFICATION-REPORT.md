# C01 数值纠错后独立可复算验证（离线脚本+日志）

结论先行：交付自包含离线验证脚本
`C01-OFFLINE-VERIFICATION.py`（SHA256
`2197d48bc1905c502feaab5a9921323c71a0fde4cd9cac72edbafee621f068b5`）
与原始精度日志 `C01-OFFLINE-VERIFICATION.log`（SHA256
`f2c89cec8ca419b596af995362a471d5d720dbdd25a72e71d8e0be43a66ea68e`）。
脚本不依赖任何未提交文件，复制到空目录独立复跑退出码 0、
日志与交付日志逐字节一致（cmp IDENTICAL）。18/18 检查按预期
判定。验证中抓到并修正一个真浮点缺陷（第 3 节）。本轮未改
游戏源码、未更新 ZIP、未运行 Creator；源码与 ZIP 哈希未变
（CollisionSettlementScene.ts `4da58235…`，ZIP `3c7f0705…`）。
CLAMP_GAP=0.020m、内部目标 0.015m 不变；scriptGeomMaxIntrusion
不是 Bullet 真实穿透；C01 UNVERIFIED；C07 最高 DATA-ONLY；
C11/C12 与正式工程未触碰。离线仿真不是 Creator/Bullet 实测。

## 1. 脚本内容（可独立复算）

运行：`python3 C01-OFFLINE-VERIFICATION.py`（约 10 秒，含
59049 条延迟序列穷举）。全部公式、初始状态、参数、延迟序列
写在脚本内：dt=1/60、speed=2、Dmax=2、pen=x+0.75-boxX、
L*=boxX-0.735、phi 分段（正速 alpha_hi、负速 alpha_lo）、
dx=phi(w)+e、releaseOk(t=0..4)、capW(h=1..3 窗口最大值
M0=max(a,b,u)/M1=max(b,u)/M2=u，二分 200 次)、ub 单调、
rawCap 先行饱和检查、pipelineOk3 诊断。每步输出 k、x、boxX、
L*、距离、pen（12 位小数）、hist、releaseOk、capW、ub、
rawCap、u、延迟 d、实际生效 w、dx、boxDeltaX、e、pen_next
（12 位小数）、pipeOk、保证来源 cover。每步断言
pen_next<=0.015+1e-12 且 cover 非空（时间轴覆盖自动检查，
无约束步末记 uncovered 并判 FAIL）；maxPen 含初始状态。
判定三分：PASS 前提成立且断言全过；FAIL 断言违反或控制器
FAIL 锁存（含不可行历史的预期检出，明确标注）；UNVERIFIED
前提违反（延迟>2 或 boxDeltaX<Bmin），不宣称保证。

## 2. 结果（日志逐项）

五案例（7d76a3fb 轨迹复算，w 取窗口最大值最不利，案例5
延迟 d=0,1,2,2,2）：Case1/3/5 maxPen（含初始）
=0.014999000000（内部余量 1e-6 内，见第 3 节；无余量理想值
恰 0.015），Case2=-0.150000000000，Case4=-0.050000000000，
全 PASS、无 uncovered。
边界：B1 延迟 d∈{0,1,2} 任意切换 10 步穷举 59049 条，
worst pen_next=0.014999000000 PASS；B2 连续释放后立即失效
PASS；B3 许可反复失效/恢复 PASS（maxPen=-0.001667666667）；
B4 历史正速(2,-1)+当前负速 PASS；B5 保守参数
alpha_lo=0.85/alpha_hi=1.05/e=e_max=0.0005 PASS；B6 箱每步
反向 Bmin=-0.01 PASS；B7 alpha_lo=0.85 后退 PASS；B8 capW
恰在可行边界 pen=0.015、hist=(0,0)、capW=0 PASS；
B9 历史已不可行 pen=0.015、hist=(2,2) 正确检出 FAIL 锁存
（止损 u=-2 无保证，maxPen=0.081666666667 如实记录）；
B10a 延迟=3、B10b boxDeltaX<Bmin 均判 UNVERIFIED 不冒充
PASS；B11 额外 margin=1e-6 PASS（maxPen=0.014998000000）。

## 3. 浮点精度（真缺陷与修正）

等号贴线在有理数下恰 pen=0.015，但 float 实现脆弱，脚本
开发中实测三类问题：①二分可行性容差 1e-12 会泄漏
pen=0.015000000001（超内部目标 1e-12）且下一步误报不可行；
②无余量时 pen 贴 eff 边界，下一步可行性判定因累积舍入
（约 1e-12 量级）误报 FAIL/uncovered；③保守参数下
pen 贴线时 h=1 约束 lhs=pen+phi(M0)+e_max 同样贴线。
修正（只严不宽，目标不变）：capW 求解目标内收数值余量
solver_margin=1e-6（eff=0.014999），二分严格 lhs<=eff；
不可行判定用迟滞 FEAS_EPS=1e-7（lhs 在 (eff,eff+eps] 时
只允许全速后退，不误报 FAIL）；余量 10 倍于 eps，pen 实际
<=0.014999000000，距 0.015 有 1e-6。二分 200 次区间宽
2.489e-60，内点例 capW=1.699940000000、绑定约束
maxLhs=0.014999000000、capW+1e-5 时 0.014999166667 超 eff，
求解误差不构成风险。结论：实施时必须在 0.015 内部留
>=1e-6 数值余量（Creator float32 位置分辨率约 6e-8，
1e-6 覆盖之），比较容差不得放宽 0.015/0.020；无余量等号
实现不可靠。B8 证明边界本身数学可行（capW=0），但靠等号
运行不 robust。

## 4. 结论等级

A. 前提内已由脚本复算：五案例+边界 B1-B8/B11 在模型前提
（d∈[0,2]、alpha 界、e<=e_max、boxDeltaX>=Bmin、无覆盖、
入口成立）下 pen<=0.015-1e-6、无 uncovered；B9 不可行
历史可检出 FAIL；B10 前提违反判 UNVERIFIED。
B. 依赖 Creator 3.8.6 + Bullet 实测标定：Dmax/延迟模式、
alpha 界、e_max、Bmin 逐步 boxDeltaX、速度覆盖来源、
reset 入口、float32 实际余量、单调下持续接触有效性。
脚本参数是假定值，不是实测参数。
C. 无法保证只能 FAIL/UNVERIFIED：无入口进入、窗口外重复/
覆盖、延迟无上界、参数无界、入口已破+延迟、跳步、饱和。

待 ChatGPT 独立复核（可直接运行脚本复算），未经明确授权
不进入代码实施。
