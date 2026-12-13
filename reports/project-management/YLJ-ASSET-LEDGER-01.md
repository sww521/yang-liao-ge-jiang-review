# 工程资产与版本管理总账 YLJ-ASSET-LEDGER-01
版本 V1.0 基准（2026-12-13）保留原文要点 + ASSET-INVENTORY-01 登记（D1-PROTOTYPE-07）；当前状态见文末 D1-PROTOTYPE-12 节

## V1.0 基准（不静默覆盖）
YLJ-001 正式工程严格保护；YLJ-002 v1.1.4 封存；YLJ-003 旧沙盒冻结；YLJ-004 D1隔离原型当前唯一主线；YLJ-005 Review审查仓库。迁移先复制、再验证、后审批；D1未Creator验收不迁正式；Review Commit不称游戏源码Commit。

## 登记
|编号|工程|仓库/路径|Commit|验收|权限|
|---|---|---|---|---|---|
|YLJ-001|正式游戏工程|https://github.com/sww521/yang-liao-ge-jiang|待补充，需用户明确授权后盘点|待补充，需用户明确授权后盘点|严格保护，未进入未读取|
|YLJ-002|v1.1.4测试包|D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test（已知）；资源 level1-first-stubborn.scene/fluffy-sheep-runtime.prefab/fluffy-sheep-v2.glb（已知）|待补充，需用户明确授权后盘点|历史6 PASS 0 FAIL 14 UNVERIFIED；GLB SHA摘要96e75c...a316d完整值待授权核实|封存，未进入未读取未算SHA|
|YLJ-003|旧沙盒|路径待补充，需用户明确授权后盘点；已知参数friction=2.2 maxSpeed=18（旧冻结非D1默认）|待补充，需用户明确授权后盘点|历史实验参考|冻结，未进入未读取|
|YLJ-004|D1隔离原型|~/workspace/yang-liao-ge-jiang-d1-prototype/；审查副本 reports/d1-prototype/|e7c51b15ed12e74691df994d6105dc26e492d23f（D1-PROTOTYPE-11 修订完成提交，Review提交非游戏源码Commit；f2b0be06为11轮父提交兼10轮完成提交，05079e6c及更早为历史）|Node 90 PASS 0 FAIL；Creator/Bullet未验证|仅批准范围修改|
|YLJ-005|Review仓库|https://github.com/sww521/yang-liao-ge-jiang-review|e7c51b15ed12e74691df994d6105dc26e492d23f（D1-PROTOTYPE-11 修订完成提交，Review审查提交非游戏源码Commit；f2b0be06为11轮父提交兼10轮完成提交，05079e6c及更早为历史）|文档证据审查|按审查权限|

## 历史记录：YLJ-004 盘点（已授权目录，07轮当时实测，SHA为当时值非当前值）
Node v24.22.1；命令 `node d1-test.mjs` → pass=90 fail=0 EXIT=0（Node逻辑，非Creator验收）。
目录树与SHA256见下表（07轮盘点时点历史值）；当前值见 ASSET-INVENTORY-EVIDENCE-01.md 的 09 轮原始完整输出。
逻辑实现：d1-core.ts状态机/账本/抵抗判定；适配入口：creator-adapter/D1CreatorAdapter.ts未接真实物理事件；真实物理未实现：Bullet/Motor/sweepCapsule/多点触控均UNVERIFIED。
|./BRACE-PHYSICS-DESIGN.md|12495|2ac8efabca34075a5e7b181dde818a4b7c89f9dca047f62f4480ff4a44f5b8b4|
|./README.md|4259|3b915c90fb8977ff73ce0b92e5676989bf5658969a63cc45488eb79c23eae0d6|
|./TECHNICAL-STATUS.md|2754|b523116e07d1d16be8261ee28d6ec53afae8b6f82de682d609db0832cba6e7ef|
|./WINDOWS-CHECKLIST.md|2299|dadaa8a98bc74a712928fd25f313f733a725b2ca4ea79b69507a068b016ecca1|
|./creator-adapter/D1CreatorAdapter.ts|9892|d4cc45c6d6d951684ca5e68551f945d2f50d0c9993e1360e4787b49a3346abac|
|./d1-core.ts|15895|f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010|
|./d1-test.mjs|15240|4c87e9a6632b54b901e8d78f657fc4f8d0803542748edb748da2932256159d5d|
|./evidence/node-test-evidence.txt|3059|1c480733e0042645187cfbf122b8fd258ca80409c5be8d128a410f530467a200|

## 历史记录：D1-PROTOTYPE-08 更新（保留V1.0基准，不静默覆盖；其中 cc2d81a0 为当时基准、现为历史）
- 当时基准提交 `cc2d81a0e49b56ef78922e324d3dacae9caefe52`（历史）；dc9c1679为更早历史。
- 当时阶段 D1隔离原型开发阶段；技术设计版本 D1-PROTOTYPE-07。
- YLJ-004 分别登记：A Muse原始工作目录 `~/workspace/yang-liao-ge-jiang-d1-prototype/`；B Review同步副本 `reports/d1-prototype/`。两处分别盘点见 `ASSET-INVENTORY-EVIDENCE-01.md`（路径/时间/目录树/大小/SHA256/Node版本/测试原始输出末行/退出码/逐文件一致性，分别独立计算）。
- Node 90 PASS 0 FAIL 仅Node逻辑测试；Creator 3.8.6/Bullet/Motor/真实羊运动未验证。
- 敌人A/B/C与Dynamic木箱方案保持候选待裁决，不宣布最终方案。
- YLJ-001/002/003严格保护：未进入、未读取、未计算SHA；缺失字段待补充，需用户明确授权后盘点。
## 历史记录：D1-PROTOTYPE-09 状态（当时状态，非当前状态）（保留V1.0历史基准，不静默覆盖）
- 当时 Review 提交（09轮修订父提交、历史）：`f839f3adcd2e17361fa733f6e3dd1dab8bb76dfc`；`cc2d81a0`、`dc9c1679` 及更早均为历史记录。
- 当前阶段：D1隔离原型开发阶段；技术设计版本：D1-PROTOTYPE-07；文档修订：当时 D1-PROTOTYPE-09（历史）。
- Node逻辑测试：90 PASS、0 FAIL（提交记录；09轮盘点脚本内 A/B 两处分别真实重跑，完整原始输出见 ASSET-INVENTORY-EVIDENCE-01.md）。
- Creator 3.8.6、Bullet、Motor、真实羊角色运动：未验证。
- YLJ-004 分别登记：A Muse原始工作目录 `~/workspace/yang-liao-ge-jiang-d1-prototype/`；B Review同步副本 `reports/d1-prototype/`；盘点脚本 `reports/project-management/inventory-d1.sh` SHA256 `0bc6cf0412033d84f7e612ad38ae824aa5687d80796631068c4a592e813a44f9`，两处分别独立盘点逐文件 SHA256 比对 ALL_MATCH。
- 敌人A/B/C与Dynamic木箱方案保持候选待裁决，不宣布最终方案。
- YLJ-001/002/003严格保护：未进入、未读取、未计算SHA；缺失字段待补充，需用户明确授权后盘点。

## 历史记录：D1-PROTOTYPE-10 状态（当时状态，非当前状态）（保留V1.0历史基准，不静默覆盖）
- 当时修订父提交（历史）：`05079e6cb959c5fc7100dc33ff9f3e619059b4b3`；10 轮修订完成提交为 `f2b0be06812ef8f16bd6234011e01b3f85da0e45`（见文末 11 节登记）。`f839f3ad` 及更早均为历史记录。
- 当前阶段：D1隔离原型开发阶段；技术设计版本：D1-PROTOTYPE-07；文档修订：D1-PROTOTYPE-10。
- Node逻辑测试：90 PASS、0 FAIL（提交记录；10轮盘点脚本内 A/B 两处分别真实重跑，完整原始输出见 ASSET-INVENTORY-EVIDENCE-01.md）。
- Creator 3.8.6、Bullet、Motor、真实羊角色运动：未验证；正式工程整合未批准。
- 盘点脚本 `reports/project-management/inventory-d1.sh` SHA256 `85896b2da111b1e8b6ad76074b7368078bff4238ad61e621a5d4bf03052a2733`；退出码规则：A/B 任一 Node 测试失败、文件列表不一致、任一 SHA 不一致均非零退出，仅全部成功返回 0；失败路径临时隔离验证已执行（见证据文件）。
- 机关脚本外力 / Kinematic 真实碰撞 / 环境触发器脚本冲击已拆分澄清；敌人、Kinematic 平台、Dynamic 木箱最终方案均待裁决。
- YLJ-001/002/003严格保护：未进入、未读取、未计算SHA；缺失字段待补充，需用户明确授权后盘点。

## 历史记录：D1-PROTOTYPE-11 状态（当时状态，非当前状态）（保留V1.0历史基准，不静默覆盖）
- D1-PROTOTYPE-10 修订完成提交：`f2b0be06812ef8f16bd6234011e01b3f85da0e45`（Review 审查仓库提交，不是游戏源码 Commit）；YLJ-004 与 YLJ-005 已同步登记为该提交，不再把 `05079e6c` 当作最新已提交成果。`05079e6c` 为 10 轮父提交，`f839f3ad` 及更早保留历史身份。
- 自引用区分：「本轮（11）修订完成提交」须推送后生成、本账不预写其 SHA；「后续审查仓库最新 HEAD」以仓库实际 HEAD 为准，与上述 10 轮完成提交不是同一概念，后续登记时再更新。
- 当前阶段：D1隔离原型开发阶段；技术设计版本：D1-PROTOTYPE-07；文档修订：D1-PROTOTYPE-10（本轮小修为 D1-PROTOTYPE-11）。
- Node逻辑测试：90 PASS、0 FAIL（提交记录，非 Creator/Bullet 验收）；Creator 3.8.6、Bullet、Motor、真实羊角色运动：未验证；正式工程整合未批准。
- 盘点脚本五种场景独立临时隔离验证（仅 A 失败/仅 B 失败/文件列表不一致/SHA 不一致/正常）完整输出见 ASSET-INVENTORY-EVIDENCE-01.md 的 11 节；真实工作目录与 Review 副本未被破坏。
- Kinematic 平台/活塞真实 Collider 接触分类已统一：Bullet 求解时序未验证、不得默认求解前拦截；敌人、Kinematic 平台、Dynamic 木箱最终方案均待裁决。
- YLJ-001/002/003严格保护：未进入、未读取、未计算SHA；缺失字段待补充，需用户明确授权后盘点。

## D1-PROTOTYPE-12 当前状态（保留V1.0历史基准，不静默覆盖）
- D1-PROTOTYPE-11 修订完成提交：`e7c51b15ed12e74691df994d6105dc26e492d23f`（Review 审查仓库提交，不是游戏源码 Commit）；YLJ-004 与 YLJ-005 已同步登记。`f2b0be06` 为 11 轮父提交、10 轮完成提交；`05079e6c` 及更早保留历史身份。
- 当前阶段：D1隔离原型开发阶段；技术设计版本：D1-PROTOTYPE-07；文档修订：D1-PROTOTYPE-11（本轮小修为 D1-PROTOTYPE-12，12 修订完成提交须推送后生成、不预写 SHA）。
- Node逻辑测试：90 PASS、0 FAIL（仅逻辑测试提交记录，非 Creator/Bullet 验收）；Creator 3.8.6、Bullet、Motor、真实羊角色运动：未验证；正式工程整合未批准。
- YLJ-001/002/003严格保护：未进入、未读取、未计算SHA；缺失字段待补充，需用户明确授权后盘点。
