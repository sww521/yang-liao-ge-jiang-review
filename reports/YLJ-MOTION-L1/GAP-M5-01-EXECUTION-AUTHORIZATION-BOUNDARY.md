# GAP-M5-01 执行授权边界
任务：YLJ-CPRIME-GAP-M5-01-DESIGN-001；基线HEAD `4955f648766a44a18b032e62ec49ece2eb3a3c93`。只调查设计：未改源码/冻结参数/正式工程，未启动Creator，未新增正式轮次。结论口径：**设计可行，待独立复审及用户批准实施**；不宣称GAP-M5-01已通过。
冻结：burstMaxSteps=5、recoverMaxSteps=10、velocityEpsilon=0.1、recoverConvergeSteps=3、guardStrength=4（PrepDriver.ts TEST_ONLY_ACTION_CFG）。

待用户批准后：改PrepSceneInput.ts（新场景+4轮队列）与适配器F键队列/日志名、打开指南；E2+静态检查后打包ZIP入仓核对；用户Creator 3.8.6亲测只按一次F（4轮×240步）回传日志；逐轮判定归档推仓停等复审。禁止：改核心四模块/冻结参数/输入临场变更/追加轮次/正式工程/宣称胜B或整体E3结项。停止条件：Bullet无法确认、日志缺失哈希不符、支撑证据异常、dirSource与预登记不符。
