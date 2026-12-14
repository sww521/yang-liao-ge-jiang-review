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
