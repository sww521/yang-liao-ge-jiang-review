# 03-A-B-Cprime公平性与混杂变量处理表（YLJ-L2-ENTRY-001）
- 日期2026-12-20。性质：只文档方案设计，未改代码/夹具/正式工程YLJ-001，未启动Creator，未实施C′，未宣布胜出/通过。基线：报告67最终HEAD `27ec303621b4ed920f750ba0f4fcf566030981b9`。
- 第一层继承（不改判）：M7-001/002/003 PASS（报告64/66），P9/P5脚本步/Recorder跨组/J9 PASS；M1 A/B UNVERIFIED（数值在冻结线内、Judge未接入）；174 BLOCKED；P5求解子步、Recorder单轮 UNVERIFIED。冻结：M1 A≤0.01m、B≤0.20m、边沿|e|≤2步、守卫0.10/vmax+1.0、容差0.02。阈值冻结≠测试通过。
- Gemini：带完整背景实际调用，3.8/3.6/3.5不可用降级gemini-3.5-flash-lite。采纳：M1 Judge接入为正式比较前置、Burst×Brace仲裁冲突列M5/M6组合格、Recorder seq+校验闭环。未采纳：影子双跑自动降级（扩范围、阈值未预登记）、把174/P5降观察格表述（本非比较格，保留BLOCKED/UNVERIFIED原状态）。Gemini只参谋。
|混杂|处理|比较等级|
|---|---|---|
|1采样相位 A渲染帧 vs B/C′物理步|记nextPhysicsStep+renderFrame/overwriteSeq对齐（矩阵01§6.2）；漂移属A真实行为计分布|满幅可共同判，M8分栏|
|2注入方式 Δv事件 vs 登记衰减|报告分语义/注入/物理三栏|存活量各自判，不单值比胜负（A测分布）|
|3 vy写入权|M2/M7注明通道，水平/竖直分离|落地跳变共同判，vy曲线观察|
|4持续力 accel·dt vs applyForce|注记注入差异，记合力/dt/质量来源|抑制量各自判|
|5 A无死区|不给A加幅值、不给B/C′归一化；10%记录格|模拟量观察格，不计胜负|
|6 grounded共用后果不对称|同射线，误报影响分架构注记|边沿共同判，误报格UNVERIFIED|
不公平不得偷改行为消除；无法公平者降观察/UNVERIFIED。评价用结果量不用中间target。
