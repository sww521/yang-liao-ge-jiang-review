# 128 BURST-TARGET-FIX-001 3轮复测日志判定报告

任务：YLJ-CPRIME-M5M6-BURST-TARGET-FIX-001；基线报告127最终HEAD `dff0ce9cd25441a7de2d12e35027a673dbb44aa7`。用户2026-12-21亲测回传自动下载日志 `CPRIME-BURSTFIX001-log.txt`，本报告按报告127验收口径逐轮独立复算判定。未改代码、未启动Creator、未追加轮次、未触正式工程；原39轮PASS18/FAIL15/INVALID6、RETEST-009九轮PASS6/FAIL3与原99-A1 B三轮FAIL保留不覆盖、不改判。

## 结论

**3轮：PASS 3 / FAIL 0 / INVALID 0 / UNVERIFIED 0。**

| 轮次 | 判定 | 依据 |
|---|---|---|
| 99-A1 B-01（`M5M6-BF001-99-A1-B-01`） | **PASS** | Burst目标锁向成立、Recover超时合法出口、240步账本完整 |
| 99-A1 B-02（`M5M6-BF001-99-A1-B-02`） | **PASS** | 同上，关键数值与首轮逐项一致 |
| 99-A1 B-03（`M5M6-BF001-99-A1-B-03`） | **PASS** | 同上，关键数值与首轮逐项一致 |

三轮确定性复现，下文以首轮数值代表、判定逐轮相同。本次A1-B定向复测PASS只关闭报告126登记的Burst运动目标锁向差异这一项，不等于整体E3结项或C′/B胜负裁决。

## 日志完整性（独立复算）

- 原始日志1,839,627字节、2,138行，SHA256 `d4761c8cd74633ad6eaef5d37b6eebf18eb89b49119b7a246a7baad0e47fd02e`；payload（EXPORT行前各行以`\n`拼接）SHA256 `79ca708bb1484d1590b0c7c80014d1d04390361e6a4f2963079fb4c504f0a8ad`，与日志内EXPORT-SHA256一致。
- RUN-BEGIN 3、RUN-END 3、RUN-FAILED 0、PREP-DONE（aborted=false、formalMode=true、queueTotal=3）；STEP 720=3×240，每轮physicsStep 1..240连续无缺；APPLY-FORCE 720，每轮240、seq连续、applyForceSummary ok=true、重复0漏0。
- CONTACT 108（enter3/stay102/exit3）全部ok、orphan 0；每轮contact/supportReplay validate complete。CONTACT-UNREGISTERED 576条均为Ground（未注册平台的地面接触记录，非orphan、非异常）；RESET-CONTACT 2条为轮间复位exit。
- B轮ledger恒incomplete（fade-config-fields）：B不适用C′账本（报告124 §4），不额外计失败。日志bulletBackend字段仍为UNVERIFIED标记，Bullet后端以2026-12-21项目设置截图证据为准（报告112），本日志不单独证明后端。

## 99-A1 B（×3）：PASS

- Burst目标锁向PASS（本次修正项）：step30进入Burst，lockedDir=(1,0)、burstEffectiveMove=(1,0)、bTarget=(4,0)，burstResult ok；step31–34原始input.move/rawMove仍为(-1,0)未篡改，lockedDir与burstEffectiveMove仍=(1,0)、effectiveMove=(1,0)、bTarget恒为(4,0)，不再出现报告126的(-4,0)反向目标。
- Burst冲量恰一次：APPLY-IMPULSE每轮1条、kind=b-burst、physicsStep=30、dvTarget≈6.190、mass=5、velAfter.x=9，impulseTotal=1。
- Recover无回归PASS：step35进入Recover，step35–44 effectiveMove=(0,0)、bTarget/recoverTarget=(0,0)（step35–36支撑有效目标=supportVel=(0,0)；step37起支撑无效按无支撑目标=(0,0)、未沿用旧支撑速度）；相对速度由7.158m/s单调衰减至step44的5.096m/s，始终>velocityEpsilon=0.1故计数恒0、无伪造收敛；step44（Recover第10步）recoverTimeout=true、feedbackAccepted=true、feedbackStep=44、事件recover-timeout-feedback；step45下一步退出Move（recover-exit-timeout），计数/起点已清理（recoverConvergeCount=0、recoverStartSeen=null）。终位x=3.043m。
- 状态转移每轮一致：Move→Burst@30（burst-start）、Burst→Recover@35（burst-max-steps）、Recover→Move@45（recover-exit-timeout）。
- 与报告126对照：Burst期bTarget由step31–34的(-4,0)修正为恒(4,0)；Recover相对速度7.110→5.049m/s变为7.158→5.096m/s、终位x由3.025m变为3.043m，系Burst目标修正后的真实轨迹变化，Recover子项口径不变、无回归。原A1-B三轮FAIL（39轮Recover未退出、RETEST-009 Burst目标反向）与本轮PASS并列保留、原因不同，不覆盖历史判定。

## 归档

原始日志按行切2片：`reports/YLJ-MOTION-L1/raw/128-BURSTFIX001-3rounds-log.part1.txt`（927,685字节，SHA256 `62b4ab153f8a76ecd28010221d550fcb8c821e607411ba907a4ac5bd18585e2c`）、`part2.txt`（911,942字节，SHA256 `2d4238bf6e1af65eb160d1c7ca4fd7004dfd832bd4aedcb1e4bd6ad93ec3768f`），拼接1,839,627字节、SHA256与原始一致（复算match=true）。

## 边界与下一步

不宣称C′胜B、整体E3结项、正式工程可接入、E4/E5；真实650ms/uuid跨运行/持久化独立读回/GAP-M5-01/M7-cont/M9a/M9b/接触解除清零仍UNVERIFIED；120/120与M10 CLOSED保留；玩家可玩内容无新增。停等ChatGPT独立复审：①本次A1-B定向复测PASS口径与Burst锁向差异是否关闭；②M5/M6线下一步推进方向（整体对照结论、剩余缺口优先级）。未授权不重跑、不追加轮次、不改冻结输入。
