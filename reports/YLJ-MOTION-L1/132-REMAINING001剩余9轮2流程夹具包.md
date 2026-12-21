# 报告132 REMAINING-VALIDATION-001 剩余9轮+2流程夹具包
任务YLJ-CPrime-REMAINING-VALIDATION-001，用户已批准，基线3598f3e28f2b144bf0b89d2a32cd813f7375d05b。
## 实施（只改隔离PREP夹具）
- PrepSceneInput.ts：新增RemainingScenario/remainingInput/buildRemainingQueue/REMAINING_QUEUE/COOLDOWN650_EVENTS（20事件预登记表）/Cooldown650Tracker。9轮CPrime每轮240步，runId RV001-RV-COOLDOWN650-CPrime-01..03、RV001-RV-MOVING-RECOVER-CPrime-01..03、RV001-RV-CONTACT-CLEAR-CPrime-01..03。
- 真实650ms：适配器以performance.now()单调计时，按事件offset等待，cooldownReady由tracker真实计算注入（<650拒绝、>=650放行，600拒绝/700放行留余量，判定以日志actualElapsedMs/elapsedSinceAcceptMs为准）；每事件emit COOLDOWN-EVENT（scheduled/actual/cooldownReady/accepted）。接受方向交替防离台，探针步均在Move态。E2模拟时钟只验逻辑不冒充真实计时。
- 移动平台Recover：平台恒速1m/s驱动（位置速度一致sync），step30静止起爆发，验Recover相对支撑速度收敛（supportVel≈1、relativeVel连续3步<=0.1、feedback接受、下一步退出）；支撑失效不伪造。
- 接触清零：平台恒速1m/s随行，step60真实跳跃冲量离台，验Contact exit后supportValid=false、supportVel=(0,0)、无幽灵残留注入。
- UUID/持久化2流程：F跑完9轮后sys.localStorage写入{identities(collider.uuid既有定义)、marker、writtenAt}并emit FLOW-WRITE（同进程读回不算独立验证）；用户停预览重启后按H只读emit FLOW-READ（payload完整读回=持久化证据；identities逐项一致=UUID稳定，运行时uuid可能变化如实判定）并自动下载CPRIME-REMAINING-READ-log.txt。主日志CPRIME-REMAINING001-log.txt自动下载。
- Platform2移至x=20防移动平台轮次误接触歧义支撑（身份注册不变）。
- 未改MotionCPrime/ActionManager/SupportContactAdapter/MotionB/冻结参数（5/10/0.1/3/4）/正式工程；B停新增。核心SHA256与基线一致：ActionManager b3343950…/MotionCPrime 587de400…/SupportContactAdapter 46aa4239…/MotionB 422c0b4f…。
## 证据（E2模拟，非Creator实测）
PREP E2 73/73、静态68/68、回归272/45/62/37/19/77全绿exit=0，原始输出raw/132-remaining001-e2-raw.txt共407行。
Gemini带完整背景实际调用（3.8不可用降级3.6-flash）：采纳实际elapsed判定留余量、UUID与持久化分开判定（运行时uuid可能变化不改身份定义）、接触清零以exit后快照为准；未采纳改用自定义persistentID（违反既有身份定义）、物理步累计时间替代真实计时（任务要求真实单调计时）。
## 包
ZIP 62294字节，SHA256 b8e2d7dfb50e78210625f943d93a4018d2e4ea31cf82785dc1d97ff9a6edb369，29条目顶层文件夹。ZIP已浏览器上传覆盖入仓reports/yang-liao-ge-jiang-CPRIME-E3-PREP-001.zip（入仓Commit cb70ecc7358dacb8911b3f74ee8625699f25eb45），远端blob 4b7278751f7679d5aa02165dccaf64f65301b115与本地git hash-object一致、逐字节一致；文本段c9b52a5af36a367cb92818f7de24bf869afe6996。
## 边界与亲测
9轮正式轮次仍0，未启动Creator，未触正式工程；历史判定保留；不宣称集成准入/胜B/E4/E5，玩家可玩无新增。亲测：删旧工程新文件夹解压→Creator导入project→CPrimePrep.scene→确认Bullet→编辑器预览STANDBY只按一次F（约半分钟）→自动下载主日志→停预览重启预览→只按一次H→自动下载读回日志→两日志原样发回逐轮判定。任一FAIL停该项归因不追加。
