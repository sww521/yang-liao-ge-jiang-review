# 报告127 BURST-TARGET-FIX-001 B分支Burst目标锁向修正与3轮复测包

任务：YLJ-CPRIME-M5M6-BURST-TARGET-FIX-001；基线 `1945c622e8480e0f8dadb7595d9f30116833b722`，用户2026-12-21明确授权修正。只改隔离PREP适配层，未改MotionB/MotionCPrime/ActionManager/SupportContactAdapter、冻结语义/参数/正式输入序列，未触正式工程。本机未启动Creator，3轮正式复测轮次仍0，待用户亲测按一次F回传自动下载日志 `CPRIME-BURSTFIX001-log.txt` 后逐轮判定。原39轮PASS18/FAIL15/INVALID6、RETEST-009九轮PASS6/FAIL3与原A1-B三轮FAIL保留不覆盖、不改判。

## 修正内容
- 算法修正仅 `project/assets/scripts/adapter/PrepDriver.ts` B分支：Burst期间传入MotionB.stepForce的有效移动方向改用ActionManager的lockedDir（`burstEffectiveMove`），忽略反向摇杆；Recover期间继续effectiveMove=(0,0)（RETEST-009已通过口径不变）；普通Move保持原输入。原始input.move完整保留在STEP日志，entry新增`rawMove`/`burstEffectiveMove`/`lockedDir`三字段与最终`bTarget`分开记录，逐步可复算。
- 队列打包（非算法）：`PrepSceneInput.ts`新增`buildBurstFixQueue()/BURSTFIX_QUEUE`（99-A1 B×3、每轮240步、runId独立命名空间`M5M6-BF001-99-A1-B-01..03`、kind=burstfix001）；`CocosBulletCPrimeAdapter.ts` F键队列切换为该3轮、STANDBY文案与自动下载日志名同步；打开指南同步3轮版。不重测A3、不重跑39轮、不追加轮次。
- 核心文件SHA256与基线一致：ActionManager `b3343950…`、MotionCPrime `587de400…`、SupportContactAdapter `46aa4239…`、MotionB `422c0b4f…`（完整值见E2原始输出核对记录）。

## E2证据（非Creator实测）
PREP E2 59/59、静态62/62，exit=0；回归272/45/62/37/19/77全绿。原始输出`reports/YLJ-CPRIME-E3-PREP-001/raw/127-burstfix001-e2-raw.txt`共396行。新增/更新断言：step30-34 lockedDir=(1,0)、burstEffectiveMove=(1,0)、effectiveMove=(1,0)、bTarget.x>0，且step31-34原始input/rawMove仍为(-1,0)未篡改；Burst冲量恰一次且在step30；Recover effectiveMove归零/目标相对支撑/feedback单发接受/下一步退出清理断言保持通过；3轮队列分布与runId隔离。

## 复测验收口径（日志回来后逐轮判定）
1. step30进入Burst，lockedDir=(1,0)，bTarget=(4,0)（支撑速度为零时）。
2. step31-34原始摇杆=(-1,0)，lockedDir与burstEffectiveMove仍=(1,0)，bTarget保持正向、不得为(-4,0)。
3. step30 Burst冲量恰好一次（APPLY-IMPULSE kind=b-burst）。
4. step35进入Recover；Recover期effectiveMove=(0,0)，支撑四项判断、相对速度与feedback规则保持RETEST-009口径；step44合法timeout反馈接受、step45退出Move并清理（或正常收敛出口如实记录）。
5. 每轮240步连续，APPLY-FORCE逐步账本无重复、无漏步；三轮全部满足才判本次A1-B定向复测PASS。Burst修正若导致Recover回归判FAIL。

## 测试包
ZIP `yang-liao-ge-jiang-CPRIME-E3-PREP-001.zip`：59521字节，SHA256 `bf0095f70177f364602bdea4923711124ec0e76c15bdeb88f5c6428cc9ffc9d0`，29条目，顶层文件夹`YLJ-CPRIME-E3-PREP-001/`。亲测步骤：删旧工程文件夹→新文件夹解压→Creator 3.8.6导入project→双击CPrimePrep.scene→确认Bullet→编辑器预览（不要浏览器预览）→看到STANDBY只按一次F（不要按G、不要重复按）→等3轮跑完自动下载日志发回。

## 边界
不裁决C′胜B，不关闭真实650ms、GAP-M5-01、UUID跨运行、持久化独立读回、整体E3、E4/E5；120/120与M10 CLOSED保留；玩家可玩内容无新增。本包完成不等于3轮已实测通过。
