# GAP-M5-01 正常Recover收敛出口设计报告
任务：YLJ-CPRIME-GAP-M5-01-DESIGN-001；基线HEAD `4955f648766a44a18b032e62ec49ece2eb3a3c93`。只调查设计：未改源码/冻结参数/正式工程，未启动Creator，未新增正式轮次。结论口径：**设计可行，待独立复审及用户批准实施**；不宣称GAP-M5-01已通过。
冻结：burstMaxSteps=5、recoverMaxSteps=10、velocityEpsilon=0.1、recoverConvergeSteps=3、guardStrength=4（PrepDriver.ts TEST_ONLY_ACTION_CFG）。

## 1 根因：99-A1为何超时（日志实证）
99-A1 CPrime-01（raw/123-*）：step1-30 move=(1,0)预加速，step30 Burst时velReal.x=3.180，Burst目标lockedDir×9（MotionCPrime.ts:458-460），step35进Recover时velReal.x=4.467、supportVel=(0,0)、relativeVel=4.467m/s。Recover目标=supportVel（:461-462），gain=4、cap=15（:15-16），相对速度step35-44为4.467→4.209→3.951→3.694→3.442→3.206→2.987→2.782→2.592→2.415，恒>0.1计数恒0，step44超时反馈、step45退出。根因是预加速+Burst把入Recover相对速度抬到4.467，10步窗口内衰减量（约46%）远不足以到0.1；非支撑失效（supportValid全程true、supportVel=(0,0)真实静止平台）。
## 2 可达性实证（既有E3，非本专项）
99-A3 CPrime（raw/126-*，报告126）：move全程(0,0)、facing=(1,0)，step60静止起Burst（CPrime无Burst冲量、仅gain力），step65进Recover时relativeVel=1.140，step65-74：1.140→0.958→0.788→0.630→0.483→0.345→0.217→0.098（计数1）→0.006（计数2）→约0.00003（计数3），step74 converged反馈接受、step75 recover-exit-converged退出Move。三轮一致。证明：静止起爆发是真实可达的正常收敛条件；但该场景目的是冷却门控，按既定口径不自动关闭GAP-M5-01，须专项场景+判据单独裁决。
## 3 夹具能力
质量5、重力-9.8、固定步1/60、maxSubSteps=1（CocosBulletCPrimeAdapter.ts:39,79,124）；初始pos(0,1.05,0) vel=0（:202）；支撑经真实接触回调+SupportContactAdapter pre-step快照，supportOk四项判断（MotionCPrime.ts:450-452）；唯一applyForce写入、APPLY-FORCE逐步账本；外部冲量口applyImpulse(J=m·dv)存在但本设计不用。可合法改变：仅测试输入序列（move/burst/facing/cooldownReady）与队列/runId。不可改变：核心算法、冻结参数、物理参数、支撑采集。
## 4 专项场景设计（第一优先：只改合法输入）
场景GAP-M5-01-NORMAL：CPrime，move全程(0,0)，facing=(1,0)，cooldownReady=true，step30 burst=true（摇杆无效回退facing锁向，须日志dirSource=facing留证；若实现要求摇杆方向，则step30单步move=(1,0)、其余归零——实施前以ActionManager.tryBurst源码核对二选一并预登记，不得临场改）。预期：step30-34 Burst、step35 Recover（relativeVel预期约1.0-1.3，类比A3的1.140，设计预期非实测）、step35-41衰减>0.1计数0、约step42-44连续3步≤0.1计数1→2→3、converged反馈接受、下一步退出Move、计数清理。240步/轮×3轮，runId独立命名空间GAP-M5-01-*。
反向检查（独立1轮）：GAP-M5-01-REVERSE，move=(1,0) step1-30、burst step30、move=(-1,0) step31-59（即99-A1输入），预期Recover相对速度恒>0.1、计数恒0、超时出口——证明超阈不计数/计数清零语义（MotionCPrime.ts:471-472），与正常轮分开判定，不混统计。更强的“计数1后超阈清零”需中途扰动（外部冲量），属第三优先、须单独批准，本设计不默认采用；源码清零分支另以E2负例覆盖并在实施报告标注证据等级。
## 5 防作弊
初始静止由RUN-BEGIN initialState证明；无外部冲量（APPLY-IMPULSE应为0条）；支撑真实接触（CONTACT ok、orphan=0、supportValid/supportVel逐步）；relativeVel独立复算；计数逐步复算；feedbackAccepted/step/event与下一步退出；STEP/APPLY-FORCE各240/轮连续；原始日志SHA256+payload校验；不覆盖99-A1/A3/BURSTFIX历史。
## 6 风险
静止平台supportVel=0，收敛靠gain+接触摩擦衰减，A3三轮逐项一致显示可复现性好；风险：dirSource回退路径未在专项验证、Burst入Recover速度对接触摩擦敏感、0.1阈值附近一步之差（A3计数1步为0.098贴线）——判据以连续3步+反馈+下一步退出为准，不预设具体步号，贴线不放宽阈值。移动平台支撑收敛不在本专项范围，仍UNVERIFIED。
## 7 实施范围（待批准）
仅改PrepSceneInput.ts新增场景输入+队列、适配器F键队列切换（夹具层）；不改MotionCPrime/ActionManager/SupportContactAdapter/MotionB/冻结参数/正式工程。4轮（正常3+反向1）×240步，用户亲测只按一次F、日志自动下载。失败不追加、不改判。
