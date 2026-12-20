# 报告79：C′ E3 隔离实测准备（YLJ-CPRIME-E3-001 准备阶段）

- 基线：报告78正式通过，最终HEAD `fbff6b0e428b3822d5e7ebf89b5f324a36ce0577`，E2修正阶段结束。
- 性质：仅准备，未启动Creator、未做E3实测、不伪造E3结果。Creator实测须用户电脑亲测。
- 技能：cocos-creator-mobile-game（不手改.scene/.meta序列化、窄改动）；code-quality-gate/code-review按既有流程自检。
- Gemini：带完整背景实际调用，3.8不可用降级3.6-flash。采纳：切架构状态污染防护（每轮新建MotionCPrime/MotionB reset+速度清零）、收益/漂移阈值只采集、最小按键流程；未采纳：关PhysicsSystem.enable（与夹具既有autoSimulation=false手动步进口径冲突）、长按Space（自动队列更适合零基础）。

## 准备物
1. 预登记表 `79-E3参数与判定预登记表.md`：参数全登记为测试候选非冻结；硬FAIL与仅采集指标分离；收益不预设阈值。
2. 隔离工程包：以已亲测验证的L1夹具工程（M7GAP65包）为底座复制，新增
   `assets/scripts/cprime/{MotionCPrime.ts(报告78原件),FixtureCPrimeAdapter.ts,CPrimeE3Main.ts}`，
   FixtureMain仅加一行挂载CPrimeE3Main。场景文件未手改。
3. 驱动 CPrimeE3Main：待机不自动跑；D=手动步进120轮，F=自动模拟120轮，B=导出，X=中止。
   20格(M1-M8子场景)×B/C′配对×3轮；逐物理步JSON记录(input/velReal/velAfter/pos/out/intent/target/externalNet/grounded/box/guard)；
   C′输出accel经applyForce(mass×accel)真实进Bullet，不写水平速度，vy独立；
   每轮RUN-END附validateLedger结果与sealState；日志分片存localStorage并提示Console另存txt。
4. 亲测指南 `79-实测指南-CprimeE3亲测.md`：零基础逐步点击，只用D/F/B/X。

## 本机验证（非E3）
原272项test-cprime PASS、E2 45/45 PASS（本机重跑，exit0）。驱动代码未经Creator编译验证，
场景挂载/物理行为/自动模拟回调关系/真实持久化读回全部UNVERIFIED，以亲测日志为准。
已知限制：M9帧率散布未实现（只采集标UNVERIFIED）；B impulseMask未启用（冲量两组同等直加，已登记）；
平台为恒速1m/s kinematic（非梯形profile）；grounded用y<1.0近似（记录中如实，判定不靠它单独定论）。

## 停点
停等用户亲测回传 E3-manual.txt + E3-auto.txt（或异常截图+日志），再分析判定、推仓、交ChatGPT复审。
未改正式工程/A/B冻结代码，未正式比较，未宣称C′胜过B，玩家可玩内容无新增。
