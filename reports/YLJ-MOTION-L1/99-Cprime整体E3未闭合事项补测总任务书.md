# 报告99 C′整体E3未闭合事项补测总任务书（YLJ-CPRIME-E3-RETEST-PLAN-001）

- 日期：2026-12-20；性质：**只编制方案与预登记，不授权改代码/夹具/参数、不制作测试包、不启动Creator、不执行补测。**
- 唯一基线：`240af5a334594439749c1b7654e668bc3d69ce2d`（报告98修正版）。
- 依据原件：根`AGENTS.md`、`CURRENT-STATUS.md`、11号纲领（手感链路/爆发与犟住体验分工，研究建议非冻结参数）、架构审查`reports/YLJ-MOTION-ARCH-REVIEW-002/01-Cprime运动架构审查报告.md`（M矩阵、M9三层、M10口径）、报告79预登记表、报告81—98及raw日志。数值与报告98一致；无法核实处标缺失，不猜测。
- 已冻结/已裁决保护：120/120、M10 CLOSED、M7-platform B×3+CPrime×3共6/6有效正式归档，不重跑、不推翻；M1—M4/M8硬判据PASS不重跑全矩阵；历史异常不删、不替换、不平滑。
- 产品自问（11号）：本方案只为验证爆发/犟住/机关承载是否可控、跟手、不失控，直接关系玩家是否喜欢操作这只羊；不增玩法内容，玩家可玩内容无新增。

## 0. 通用预登记（七项共用）

- 环境：Creator 3.8.6+Bullet隔离夹具；fixedTimeStep=1/60、gravity=-9.8、capsule r0.35/cyl0.6/mass5、targetSpeed4.0/jumpVy5.6/maxFall-18、摩擦0.5/恢复0.1（报告79测试候选，非冻结）；B/C′参数沿报告79表原样，配置差异（B impulseMask未启用、C′ applyForce不写水平速度、gain/cap/target档不同）逐轮记录属架构差异。
- runId规则（C类待批）：`R99-<任务><格>-<B|CPrime>-r<n>-<yyyymmddHHmmss>-<队列序号>`，全局唯一，RUN-BEGIN记录基线HEAD/包SHA/配置快照/初始状态；失败轮保留原runId，不得重跑替换，新增轮用新序号并标注`supersedes=none`。
- 每轮记录：RUN-BEGIN/END、逐物理步STEP（step连续无缺重）、pos/velReal/inputVec/intent/target/output/err/Δtarget/ΔaccelCmd、grounded、接触事件、ledger状态；自动下载日志（标配），文件名按任务分开不覆盖，末行payload SHA256+Blob读回，归档后独立重算SHA、分片重构逐字节核对。
- 判定分级：A=已冻结判据（报告53五项六数值、伪速度容差0.02、normal.y>0、validPlatform既有门）；B=报告79预登记（硬FAIL：穿墙/NaN/卡死/ledger incomplete/Guard续贡献/空中Burst施加；收益仅采集）；C=本方案新建议，**待ChatGPT+用户批准后才生效**，不得事后改线迁就结果。
- 有效轮：完整RUN-BEGIN/END+STEP连续+记录齐全+无硬FAIL+账本完整（B类）；性能量（位移/滑移/轨迹/延迟）无批准阈值时只采集，结论标UNVERIFIED，不造PASS/胜负。
- 停止：任一硬FAIL、STEP缺失、runId重复、配置与预登记不符、日志导出失败、发现人工补位移/速度/接触，立即停队列、保留现场、一次性列问题交复审；不自行修复后继续。
- 公平性：B/C′同场景/初始状态/输入脚本/步长/环境/轮数；顺序交替或固定顺序须预登记并记录；同一轮数据不拆分拼接重复计数。

## A. M5爆发异常（已实测，异常未销账）

- 历史：burst-rev C′位移12.77m vs B3.71m，Burst intent持续180步无Recover、target=-9、终速-7.24（报告81/82）。
- 代码路径核查（只读）：驱动`CPrimeE3Main.ts:38` burst-rev为move step<60:[1,0]、step≥60:[-1,0]，burstAt=60；`:285-288` grounded时无条件设vx=9并`requestIntent('Burst',{grounded,cooldownReady:true})`；`MotionCPrime.ts:134-143` requestIntent只做门控（Recover禁、Brace须先松、空中禁、cooldown），**无Burst自动退出/Recover转换调用**；`:356-357` target=inputVec归一×targetSpeed[Burst]=9，故move=-1时target=-9，控制器持续向-9加速。定性候选：爆发方向语义（设速+9与target-9反向）+退出条件缺失，属状态机/目标方向缺陷候选，**最终定性待ChatGPT裁决**，不得直接改算法。
- 空中门控/冷却：代码有`air-burst-forbidden`/`cooldown`/`recover-no-burst`/`brace-must-release-first`返回，但E3无独立格证据；650ms冷却为D1基线，夹具以cooldownReady布尔传入，未测真实计时。
- 前置门：先裁决退出语义（预期持续时间/衰减条件/Recover接管/目标方向口径）并批准最小修复范围，才可制作补测包；未裁决不跑。
- 矩阵（C类待批）：A1 burst-rev同条件复测 B/C′各3轮（240步，输入同历史）；A2空中门控格 B/C′各3轮（跳跃升空后step定点请求Burst，记录拒绝原因、vx/vy无突变）；A3冷却格 B/C′各3轮（首次Burst后650ms内二次请求应拒绝、到期后允许，记录请求步/拒绝原因）。共18轮。
- 记录：intent边沿步、target/err/output逐歩、速度过零步、Recover进入步、位移/终速、Δtarget/ΔaccelCmd峰值。
- 判定：B类硬FAIL沿用（空中Burst被施加即FAIL）；C类建议：Burst须在批准的步数上限内退出至Recover/Move且target方向与爆发方向一致，超时不退出即停并判FAIL候选；位移差只采集，不以12.77/3.71作阈值。

## B. M6犟住异常（已实测，不利未销账）

- 历史：b顺/c逆 C′位移约0.34m>B约0.14m；d侧向C′约0.20m、x漂移约-0.06m Guard耦合；M6c B r1离群0.0415保留（报告81—83，auto复现）。
- 代码路径核查：驱动`:40-47` b/c/d brace step30—210、impulseAt=120 dv=3方向顺[1,0]/逆[-1,0]/侧[0,1]，move恒[0,0]；`:291-294` brace起始`setGuard({x:-1,y:0},4)`方向恒定不随冲量方向，松开clearGuard+requestIntent Move；C′ Brace gain12/cap45/targetSpeed1.5但input=0时target=0。Guard横向贡献与冲量方向关系、抑制弱于B的原因待裁决：预期物理响应与控制缺陷未区分。
- 前置门：先裁决Guard方向语义（抵抗方向应由摇杆/冲量决定还是恒定）与犟住权重口径，批准后才补测。
- 矩阵：M6b/M6c/M6d B/C′各3轮（240步同历史输入）=18轮；M6c B离群同格额外3轮查非确定性（新runId，不覆盖r1）。共21轮。
- 记录：Guard register/clear/fade事件与权重采样、externalNet、output分量、峰值位移/恢复步、横向漂移、松开后Guard续贡献步数。
- 判定：B类硬FAIL含Guard续贡献；位移抑制量无批准阈值只采集，C类建议以同格B/C′分布+Guard贡献分解作裁决材料，不事后造线；离群复现与否如实报告，不删轮。

## C. M7-cont持续机关轨迹差异（已实测，差异未裁决）

- 历史：manual终点x约-0.35，auto B约6.58—6.61、C′约2.37—2.40（报告82/83/98）；M7-platform六轮已通过不重测。
- 代码路径：驱动`:48` contFrom60/contTo180/contDir[1,0]/contAcc4，move默认；`:282-284` cont1源register/cancel；manual逐歩`PhysicsSystem.step(1/60)`、auto由引擎步进，输入/机关相位与渲染帧耦合差异为候选根因，未定性。
- 矩阵：manual/auto × B/C′各3轮=12轮（240步，同初始状态/输入/机关相位起点，机关相位以物理步号定义并记录）。
- 记录：终点/轨迹逐歩、机关相位、接触状态、输入采样步号、cont源register/cancel步、每渲染帧物理步数。
- 判定：可比性C类建议：同模式内3轮散布与跨模式终点差分别报告；差异不直接判C′失败、不作噪声删除；根因（输入/夹具/驱动顺序/算法）由证据裁决。

## D. M9a物理步进稳定性（未测）

- 矩阵：渲染30/60/120 × M1-move/M8-jump × B/C′ ×3轮=36轮；固定物理步1/60，输入按物理步号回放（同一步序同输入），只变渲染帧率。
- 记录：每帧渲染时间、物理步编号/每帧步数、pos/vel/状态边沿、累加器余量（若可读）。
- 判定：B类硬FAIL沿用；C类建议：丢步/重复步以step连续性与总步数核对，位移散布只报告分布，阈值待批；改帧率能力若夹具不支持，标UNVERIFIED并列缺失能力，不模拟冒充。

## E. M9b输入采样稳定性（未测）

- 设计：墙钟时间注入（按下/持续/松开/连续输入），变渲染30/60/120，B/C′同注入条件；建议每条件每架构3轮、每轮至少20个注入事件（C类待批）。
- 记录：输入产生墙钟、入队墙钟、实际采样墙钟、对应physicsStep、事件顺序号；派生采样延迟与步号散布。
- 判定：只报告散布/延迟分布与判定分布，不宣称操作一致；现有夹具若只能固定步回放，明确缺墙钟注入能力，标UNVERIFIED，不用模拟数据冒充。M9c真实触摸属E4，不在本方案。

## F. 平台接触解除清零（无自然exit实测）

- 矩阵：平台驶离自然脱离 B/C′各3轮=6轮（360步，平台恒速1m/s后驶出或角色脱离，禁止手动清变量/伪造exit）。
- 记录：CONTACT enter/stay/exit、contactNormal、supportedReal、supportVel逐歩、exit后清零步数、下一次落地接触状态。
- 判定：A类normal.y>0与supportVel真实接触门控沿用；C类建议：exit后规定步内（步数待批）supportVel=0且supportedReal=false、无残留注入，下一次接触不污染；跨轮残留exit（报告96/97夹具缺陷）单独记录不混入本格统计。

## G. 真实持久化独立重启读回（UNVERIFIED）

- 设计：证据写入→关闭原进程/页面→独立新进程/新会话读回→核对字节数/SHA256/分片顺序/重构/关键字段；故意篡改或缺失一分片验证校验拒绝。建议1次完整流程+1次篡改负例（C类待批）。
- 判定：同进程Blob读回不算独立读回；环境不支持真正重启读回则标UNVERIFIED并提出替代环境（如独立Node进程读归档文件+SHA清单），不冒充通过。

## 轮次汇总与执行顺序

|任务|轮次|前置依赖|
|---|---|---|
|A M5|18|退出语义裁决+修复授权|
|B M6|21|Guard语义裁决+修复授权|
|C M7-cont|12|相位对齐口径批准|
|D M9a|36|改帧率能力确认|
|E M9b|18（3帧率×2架构×3）|墙钟注入能力确认|
|F接触清零|6|自然exit场景批准|
|G持久化|2流程|独立读回环境确认|
|合计|111轮+2流程|分批授权，不一次全跑|

顺序建议：先裁决A/B语义→C相位→F/G证据链→D/E帧率；每批独立复审后才下一批。用户参与：每批Creator亲测一次队列（STANDBY只按指定键、等E3-DONE、回传自动下载日志），预计每批1次操作；异常立即停不重试。

## 公平性/追溯/判据来源表

- 公平性：同场景/初始/输入/步长/环境/轮数；架构差异（impulseMask、applyForce、gain/cap/target、Guard仅C′）逐项列明；B无Guard时以同口径位移/恢复对照，不伪造Guard数据。
- 追溯：M5←报告81/82；M6←81/82/83；M7-cont←82/83；M9a/b←79/98未测；F←94/96/97；G←81—97；新增轮次只追加不覆盖。
- 判据来源：A冻结（报告53、normal.y>0、validPlatform）；B报告79硬FAIL/仅采集；C本方案全部新步数上限、清零步数、散布阈值、轮次与runId规则，待批。
- 收益比较提案（待批，不用于历史数据）：未来正式比较须预登记主指标、最小有意义差值Δmin与冲突裁决规则，预实验与正式数据隔离；本方案不提出具体Δmin数值（无依据不编造）。

## 风险与未验证

改帧率/墙钟注入/独立重启读回的夹具能力未证实；A/B语义裁决前补测无意义；E4/E5/M9c未开展；C′整体E3未验证、胜B未裁决。代码/算法/参数/夹具/矩阵/原始日志本轮零修改。

## Gemini参与记录

带完整背景实际调用：auto链连接中断（RemoteDisconnected），改钉gemini-3.5-flash-lite成功。采纳：硬FAIL一票否决与性能采集隔离、异常即时熔断锁现场、持久化冷启动独立重启读回、瞬态事件逐歩抓取（已含于通用预登记与F/G）。未采纳：补测前剥离vx=9/target=-9（属待裁决语义，方案阶段不改测试条件）、为M7-cont新设超时/失控数值阈值（无依据，列C类待批）。Gemini只作参谋不作审批依据。

## 停点

方案待ChatGPT独立复审；实际补测、代码修复、测试包制作均未授权。复审通过后由用户决定是否授权实施。
