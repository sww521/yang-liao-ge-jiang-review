# GAP-M5-01 验收断言
任务：YLJ-CPRIME-GAP-M5-01-DESIGN-001；基线HEAD `4955f648766a44a18b032e62ec49ece2eb3a3c93`。只调查设计：未改源码/冻结参数/正式工程，未启动Creator，未新增正式轮次。结论口径：**设计可行，待独立复审及用户批准实施**；不宣称GAP-M5-01已通过。
冻结：burstMaxSteps=5、recoverMaxSteps=10、velocityEpsilon=0.1、recoverConvergeSteps=3、guardStrength=4（PrepDriver.ts TEST_ONLY_ACTION_CFG）。

逐条（证据字段/失败条件）：1真实支撑：supportValid=true且physicsStep匹配且supportVel有限，任一Recover步不满足且仍判收敛=FAIL。2 relativeVel=velReal-supportVel独立复算误差<1e-6。3连续3步|relativeVel|≤0.1且计数1→2→3逐步对应。4超阈清零：反向轮计数恒0；正常轮计数3前任一步>0.1时计数必须为0。5 converged反馈：feedbackAccepted=true、feedbackEvent=recover-converged-feedback、feedbackStep=计数3步。6下一步退出：退出步=feedbackStep+1、reason=recover-exit-converged、状态Move。7无timeout事件。8退出后recoverConvergeCount=0。9 APPLY-IMPULSE=0条、STEP/APPLY-FORCE各240连续无重复漏步、CONTACT orphan=0。10原始日志SHA256与payload一致、分片拼接一致。11三正常轮全满足才PASS；任一FAIL/INVALID如实保留不追加。12反向轮单独判定，不与正常轮合并。
