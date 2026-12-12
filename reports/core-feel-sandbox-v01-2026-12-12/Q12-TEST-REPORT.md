# Q12专项测试取证（基准4a5fd9e4）
源码不变量：Sandbox.ts burst?0:topContact一行差异[静态核查]，core未改，滑行参数未变。
自动化：node模拟逻辑测试A2/B1/C1 PASS exit0（逻辑模拟，非Creator）。
A组爆发不返还/B组普通顶8递减/C组交替边沿：源码推演+模拟通过；Creator真实预览未验证。
反向风险：边沿状态真机时序、按钮冲突误判、持续接触重复结算。

## 第二轮真实源码测试（Node24直接import core.ts）
命令 node /tmp/q12.mjs exit=0 输出：A7 spendFull true 0；B1 topHit crate 8；B2 again 7.5；Q8 crate2 8。真实源码调用，非手写模拟。
A组爆发不返还：Sandbox burst分支静态核查+spendFull实测。C组边沿：源码推演，Creator未验证。

## 第三轮真实调用链（cc替身+真实Sandbox.tryTopHit，测试副本仅删装饰器与类型导入）
A2 burst qi=0 box.x 1.2->5.2位移4 PASS；B1 normal qi=8 box.x->2.7位移1.5 PASS；C1爆发后箱复位再普通顶 qi=8 PASS。Creator未验证。
