# C11/C12 预期 vs 实际对照表（实际待 Creator 实跑填写）

组规划（探针专用）：GROUND=1、SHEEP=2、BOX=4、SENSE=8。
预期掩码：ground=6、sheep=9、box=5、sense=2。
检测规则：(GroupA & MaskB) && (GroupB & MaskA)。

| 项 | 预期 | 实际（实跑后填） | 判定 |
|---|---|---|---|
| useCollisionMatrix 状态 | 记录实际值；尝试关后回读 | UNVERIFIED | - |
| 各元素 getGroup/getMask 回读 | 与预期一致 match=true | UNVERIFIED | - |
| C11 羊—木箱实体 collision-enter | 0，羊穿过木箱 sheepEndX>0.8 | UNVERIFIED | - |
| C11 羊—地面 collision-enter | ≥1 | UNVERIFIED | - |
| C11 木箱—地面 collision-enter | ≥1 | UNVERIFIED | - |
| C11 羊—感应子节点 trigger-enter | ≥1 | UNVERIFIED | - |
| C11 木箱位移 | <0.05（无实体推动） | UNVERIFIED | - |
| C12 同节点实体/Trigger group/mask | 独立（4/5 与 8/2） | UNVERIFIED | - |
| C12 羊—dual 实体 enter / trigger enter | 0 / ≥1（若独立） | UNVERIFIED | - |
| 子节点替代结构 | 感应子节点随父同步、事件可靠 | UNVERIFIED | - |

说明：C12 若同节点共享 group/mask，则 C12 判 FAIL（同节点结构不可行），
替代方案为实体节点+Trigger 子节点分离（C11 结构），不扩大修改范围。
日志须含 simStep、事件序号、节点 ID、group/mask、useCollisionMatrix、
Trigger 事件、刚体类型——脚本已全部输出 [C11C12] 前缀行。
