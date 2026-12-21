# 报告133 REMAINING-VALIDATION-001 9轮+2流程日志判定

- 任务：YLJ-CPrime-REMAINING-VALIDATION-001；基线 HEAD e1acdc20838283f8df0b157ef97fa806bbff645e（报告132包）。
- 用户亲测：F 跑9轮自动下载主日志，停预览重启后 H 读回自动下载读回日志，两日志原样回传判定。
- 结论：**9轮 PASS9/FAIL0/INVALID0/UNVERIFIED0；2流程：持久化独立读回 PASS，UUID跨运行稳定性 FAIL。** 不宣称C′集成准入已批准、胜B、E4/E5；停等ChatGPT复审裁决UUID失败影响与集成准入。

## 日志完整性
- 主日志 6314575 字节，SHA256 `c20601a70efe61997f23edfc1e130ecf1b9c12d55544235932ab54a3a0f72480`，payload SHA256 与 EXPORT-SHA256 一致（f344352e…）。
- 读回日志 1414 字节，SHA256 `b5d66c84f4719cf14aeb36e45e8460190cae5df2f7a19c70b7766476c79a5632`，payload 与 EXPORT-SHA256 一致（b332904f…）。
- STEP/APPLY-FORCE 各2160（9×240，重复0漏0）；RUN-BEGIN/RUN-END 各9；PREP-DONE aborted=false；CONTACT 1704条全部 ok（enter12/stay1686/exit6），平台 orphan 0；CONTACT-UNREGISTERED 303条均为 Ground（未注册地面，如实保留）。
- 原始主日志按行切7片归档 `raw/133-REMAINING001-9rounds-log.part1..7.txt`，拼接与原始逐字节一致；读回日志归档 `raw/133-REMAINING-READ-log.txt`。

## 逐轮判定
| 轮次 | 判定 | 依据 |
|---|---|---|
| RV-COOLDOWN650 CPrime-01..03 | PASS×3 | 每轮20事件 performance.now 真实单调计时，expect与accepted全一致；拒绝最大elapsedSinceAccept 615.1/609.2/615.8ms（<650拒绝），放行事件实际elapsed约701.9–707.4ms与1400.8–1408.5ms（≥650放行）；三次Burst/Recover converged正常 |
| RV-MOVING-RECOVER CPrime-01..03 | PASS×3 | 平台/supportVel≈1.0m/s，step35入Recover相对速度0.911077，step41/42/43连续3步0.059605/0.000016/0.000034计数1→2→3，step43 feedback接受，step44 converged退出；世界速度收敛到≈1.0而非零，证明相对支撑收敛 |
| RV-CONTACT-CLEAR CPrime-01..03 | PASS×3 | step60跳跃冲量dv5.6真实离台，step62起supportValid=false、supportVel清零、reason=no-real-contact，无幽灵支撑；step127后真实再接触平台才恢复有效支撑 |

三组三轮关键数值逐项一致。

## 2流程判定
- 持久化独立读回 PASS：FLOW-WRITE 写入 sys.localStorage（marker RV001-PERSIST-20248），停预览重启后 H 读回 found=true，payload完整一致，非同进程读回冒充。
- UUID跨运行稳定性 FAIL：写入 identities 为 platform-1/2 collider.uuid `1a9fs/fg1NXLWj6jpqLvYq`/`3as6d2FqRD0bVZfVzbYTbW`，重启后 currentIdentities 变为 `9bHRtVQiNCoJ3LCUPMb1I7`/`caz7LXEZpPLJR1sbsmkZwc`，日志 uuidStable=false。既有身份定义（collider.uuid）为运行时生成、跨运行不稳定，如实判FAIL，不改身份定义、不追加轮次。是否阻断集成准入、是否需改身份契约（如场景逻辑ID）停等ChatGPT裁决与用户批准。

## 边界
未改代码、未追加轮次、未触正式工程；历史判定不变；真实650ms/移动平台Recover/接触清零/持久化本轮证据成立待复审确认，UUID跨运行FAIL保留，E4/E5仍UNVERIFIED，玩家可玩内容无新增。
