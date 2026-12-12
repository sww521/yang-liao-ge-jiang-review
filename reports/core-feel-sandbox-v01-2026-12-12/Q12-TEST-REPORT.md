# Q12专项测试取证（基准4a5fd9e4）
源码不变量：Sandbox.ts burst?0:topContact一行差异[静态核查]，core未改，滑行参数未变。
自动化：node模拟逻辑测试A2/B1/C1 PASS exit0（逻辑模拟，非Creator）。
A组爆发不返还/B组普通顶8递减/C组交替边沿：源码推演+模拟通过；Creator真实预览未验证。
反向风险：边沿状态真机时序、按钮冲突误判、持续接触重复结算。
