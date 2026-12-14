# creator-collision-test（C11/C12 最小探针）

独立隔离工程，只验证方案 C′ 的两个前提，不覆盖已通过的 A–E 包
（creator-physics-test），不含 C01–C10/C13–C18，不含 Motor 钳制，
不宣称 C′ 已解决。正式工程/v1.1.4/旧沙盒未触碰。

- C11：碰撞分组/掩码四配对——羊实体—木箱实体应无实体碰撞、
  羊—地面正常、木箱—地面正常、羊—木箱 Trigger 感应子节点有事件。
- C12：同节点双 Collider（实体+Trigger）能否独立设置 group/mask；
  不能独立则以 C11 的子节点分离结构为替代证据。

状态：UNVERIFIED。须 Windows Cocos Creator 3.8.6 + Bullet 实跑回传
完整 Console 日志（含 [C11C12] 行）+ 截图后才有 PASS/FAIL。
Node 检查不代替 Creator 实测。操作见 WINDOWS-OPEN-GUIDE.md，
预期对照见 docs/EXPECTED-VS-ACTUAL.md。

## 严格判定条件（ChatGPT 第一轮审查修订）

C11 PASS 必须同时满足：useCollisionMatrix=false；精确回读
ground=1/6、sheep=2/9、box-entity=4/5、box-sense(child)=8/2；
羊-木箱实体无 collision-enter、羊-地面≥1、木箱-地面≥1、
Trigger≥1、羊穿过（x>0.8）、木箱位移<0.05。
useCollisionMatrix 无法关闭 → BLOCKED（不得 PASS）；
其余任一不满足 → FAIL；未实跑 → UNVERIFIED。

C12 PASS 必须同时满足：同节点实体精确 4/5、Trigger 精确 8/2
（独立回读）、羊-实体无碰撞、Trigger≥1、羊穿过、木箱位移<0.05。
任一不满足 → FAIL；未实跑 → UNVERIFIED。
