# C11/C12 预期 vs 实际对照表（本修订版实际待审查后实跑填写）

组规划（探针专用）：GROUND=1、SHEEP=2、BOX=4、SENSE=8。
预期掩码：ground=6、sheep=9、box=5、sense=2。
检测规则：(GroupA & MaskB) && (GroupB & MaskA)。

历史（2026-12-14 上一轮实跑，原始日志在 Review 仓库 evidence/）：
C11 行为项全过但旧判定门（已移除 API）汇总 BLOCKED，不改写为 PASS；
C12 同节点双 Collider 共享 group/mask 判 FAIL，该结构正式淘汰。
本修订版删除已移除 API 读取/赋值/判定门，C12 改实体节点+Trigger
子节点分离结构；须审查后重跑取得新日志。当前全部 UNVERIFIED。

| 项 | 预期 | 实际（重跑后填） | 判定 |
|---|---|---|---|
| 各元素 getGroup/getMask 回读 | 与预期一致 match=true | UNVERIFIED | - |
| C11 羊—木箱实体 collision-enter | 0，羊穿过木箱 sheepEndX>0.8 | UNVERIFIED | - |
| C11 羊—地面 collision-enter | ≥1 | UNVERIFIED | - |
| C11 木箱—地面 collision-enter | ≥1 | UNVERIFIED | - |
| C11 羊—感应子节点 trigger-enter | ≥1 | UNVERIFIED | - |
| C11 木箱位移 | 有符号 boxDeltaX=finalX-boxStartX，\|boxDeltaX-1.0\|<0.05（反向-1.0m判FAIL，日志记有符号值） | UNVERIFIED | - |
| C11 父子同步探针 | 第30步父箱+1.0m；子位移≈1.0、syncDeviation≤0.02、偏移≤0.02、移动前trigger=0、移动后trigger≥1且羊x>-0.5、attachedRigidBody归属已记录 | UNVERIFIED | - |
| C12 实体/子节点 group/mask | c12-box-entity=4/5、c12-box-sense(child)=8/2 精确回读 | UNVERIFIED | - |
| C12 羊—实体 enter / trigger enter | 0 / ≥1，羊穿过 x>0.8 | UNVERIFIED | - |
| C12 木箱—地面接触 | 首次enter在C11≥1（记firstEnterStep）；C11+C12 stay合计≥1且exit=0；C12新enter仅记录不要求；C12全300步y全程0.400±0.02且结束\|vy\|≤0.1 | UNVERIFIED | - |
| C12 木箱位移 / 子-父偏移 | <0.05 / ≤0.02，attachedRigidBody归属已记录 | UNVERIFIED | - |

日志须含 simStep、事件序号、节点 ID、group/mask、Trigger 事件、
刚体类型——脚本已全部输出 [C11C12] 前缀行。

## 严格判定（本修订版）
C11：四元素精确 1/6、2/9、4/5、8/2、物理现象全满足且父子同步探针
通过才 PASS，否则 FAIL。
C12：实体节点+Trigger 子节点结构，精确 4/5 与 8/2、物理现象全满足
才 PASS，否则 FAIL。地面接触按首次enter（C11）/持续stay+无exit/
C12新enter仅记录/全程静止高度采样四证据判定（旧判定只数C12 enter
已于2026-12-14复测证实为判定缺陷，C11 PASS、C12误判FAIL，原始日志
保留不改写）。未在 Creator 实跑一律 UNVERIFIED。
