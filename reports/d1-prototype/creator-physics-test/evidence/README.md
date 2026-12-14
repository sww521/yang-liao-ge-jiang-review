# Creator 物理验证证据

## 第三轮（2026-12-14，Windows Cocos Creator 3.8.6 + Bullet）
- 原始日志：`creator-run-2026-12-14-fixed.log`（完整保留，未删减改写；基准提交 e023e03026d602bf02ba9979dd5856433be7a70f）
- A—E 五组全部 PASS；Collider 尺寸回读 13 项全部 match=true；固定步进 simSteps=1890、droppedTime=0、一致性 OK。
- 截图：未提供，未归档（不伪造）。

## 第二轮历史（2026-12-14）
- 原始日志：`creator-run-2026-12-14.log`；A FAIL、B—E 在错误 Collider 尺寸（默认1×1×1）下 PASS，该 PASS 不作有效证据，已被第三轮全量重跑取代。
- 根因报告：`A-MOTOR-ROOT-CAUSE.md`；第三轮摘要：`ROUND-3-ACCEPTANCE.md`。
禁止用 Node 结果冒充 Creator/Bullet 证据。
