# GAP-M5-01 输入矩阵
任务：YLJ-CPRIME-GAP-M5-01-DESIGN-001；基线HEAD `4955f648766a44a18b032e62ec49ece2eb3a3c93`。只调查设计：未改源码/冻结参数/正式工程，未启动Creator，未新增正式轮次。结论口径：**设计可行，待独立复审及用户批准实施**；不宣称GAP-M5-01已通过。
冻结：burstMaxSteps=5、recoverMaxSteps=10、velocityEpsilon=0.1、recoverConvergeSteps=3、guardStrength=4（PrepDriver.ts TEST_ONLY_ACTION_CFG）。

|步|正常轮输入|预期状态|relativeVel预期(设计)|计数|
|---|---|---|---|---|
|1-29|move(0,0) facing(1,0)|Move静止接地|约0|0|
|30|burst=true|Burst lockedDir(1,0)|约0|0|
|31-34|move(0,0)|Burst|递增至约0.9|0|
|35|move(0,0)|Recover开始|约1.0-1.3|0|
|36-41|move(0,0)|Recover衰减|>0.1|0|
|约42-44|move(0,0)|Recover|连续≤0.1|1→2→3|
|计数3步|—|converged反馈接受|≤0.1|3|
|下一步|move(0,0)|Move recover-exit-converged|—|清理0|
|至240|move(0,0)|Move|约0|0|
反向轮：move(1,0)步1-30、burst步30、move(-1,0)步31-59、其后(0,0)；预期Recover步35-44 relativeVel>0.1计数恒0、步44 timeout反馈、步45退出。日志要求：RUN-BEGIN/STEP/APPLY-FORCE/CONTACT/RUN-END齐全，feedback字段、support四项、dirSource逐步可查。
