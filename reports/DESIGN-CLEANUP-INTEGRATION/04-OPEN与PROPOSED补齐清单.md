# 04 OPEN 与 PROPOSED 补齐清单（第五阶段）

> 基线 `8a069d7cabe046d79fad63ce7cea97e6a50b9b0d`。本清单只补映射，不裁决、不升级状态。OPEN 24 项正文见 `../FIRST-LEVEL-DETAILED-DESIGN/decisions/OPEN-待裁决事项.md`，PROPOSED P-01～P-11 见 `../FIRST-LEVEL-DETAILED-DESIGN/decisions/PROPOSED-设计提案.md`；本轮整合附录逐项回指对应 OPEN 编号。

## OPEN 映射（整合落点）

| OPEN | 主题 | 第五阶段整合落点 | 状态 |
|---|---|---|---|
| OPEN-01 | 晨钟—水闸连接 | 04 整合附录（因果仍未裁决） | OPEN |
| OPEN-02 | W1→W2/P1 计时 | 04 整合附录 | OPEN |
| OPEN-03 | W2→W3 浮台/浮木/水流 | 04 整合附录（停稳/Watchdog/锁止/承载同步） | OPEN |
| OPEN-04 | 箱参数 | 03 整合附录（候选参数） | OPEN |
| OPEN-05 | P0/P1/P2 分级 | 03 正文既有口径（P0 建议普通箱承压 PROPOSED） | OPEN |
| OPEN-06 | 弹簧 | 03 整合附录（初速候选） | OPEN |
| OPEN-07/08 | 鹅感知/群体 | 05 正文既有口径，未在本轮改动 | OPEN |
| OPEN-09/10/11 | 小羊模型/背负/救援 | 06/07 既有口径；09 附录资产差集回指 | OPEN |
| OPEN-12/13/14 | 落水/检查点/Reset·犟气 | 07 整合附录（QiLedger/Q12/防刷/故障注入） | OPEN |
| OPEN-15 | 相机 | 08 整合附录（各版本 OPEN 合并、保留来源） | OPEN |
| OPEN-16/17 | UI 信号/多点触控 | 08 正文既有口径 | OPEN |
| OPEN-18/19/20 | 帧率内存/阴影/目标设备 | 09 整合附录（估算非实测） | OPEN |
| OPEN-21/22 | 微信基础库/分包首包 | 09 整合附录 | OPEN |
| OPEN-23 | Charge/Sprint | 09 附录回指；B2b VALIDATING、未授权正式接入 | OPEN |
| OPEN-24 | 木桥/P1 中断 | 03 整合附录（桥速净空候选） | OPEN |

## 映射缺口（R4 待核，保留原件、待裁决）

据 `../DESIGN-CLEANUP-ROUND2/03-独有有效内容与承接建议.md` R4 补充，以下尚未入 OPEN 表，须先入 OPEN 或裁决放弃，不得默认入首关或默认放弃：

- #3/#10/#20/#32 的 TBD-008/010、Q9/Q11、C-U5 起、§20 第 2/8 问（OPEN 映射缺口）。
- #46 星星、#38 终点旗/星星去留。
- #76 charge→犟住映射与 #22 冲突须裁决。
- 相机 Q1–Q4/D1–D5、音频/分享/擂台等主题（见 ROUND2/03）建议新增 OPEN 或并入 OPEN-15/21，待 ChatGPT 复审确认编号后再登记 decisions/OPEN，本轮不擅自新增编号。

## PROPOSED 映射

P-01～P-11 维持原状态；本轮附录中推荐方案一律标 PROPOSED，未裁决规则一律 OPEN。整合进现行文件不改变原状态。
