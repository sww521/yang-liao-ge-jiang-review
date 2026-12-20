# 06-Judge判定规则与E2正负例矩阵（YLJ-L2-ENTRY-001）
- 日期2026-12-20。性质：只文档方案设计，未改代码/夹具/正式工程YLJ-001，未启动Creator，未实施C′，未宣布胜出/通过。基线：报告67最终HEAD `27ec303621b4ed920f750ba0f4fcf566030981b9`。
- 第一层继承（不改判）：M7-001/002/003 PASS（报告64/66），P9/P5脚本步/Recorder跨组/J9 PASS；M1 A/B UNVERIFIED（数值在冻结线内、Judge未接入）；174 BLOCKED；P5求解子步、Recorder单轮 UNVERIFIED。冻结：M1 A≤0.01m、B≤0.20m、边沿|e|≤2步、守卫0.10/vmax+1.0、容差0.02。阈值冻结≠测试通过。
- Gemini：带完整背景实际调用，3.8/3.6/3.5不可用降级gemini-3.5-flash-lite。采纳：M1 Judge接入为正式比较前置、Burst×Brace仲裁冲突列M5/M6组合格、Recorder seq+校验闭环。未采纳：影子双跑自动降级（扩范围、阈值未预登记）、把174/P5降观察格表述（本非比较格，保留BLOCKED/UNVERIFIED原状态）。Gemini只参谋。
Judge走真实主流程（JSONL→解析→judgeCell），不只测辅助函数。已知PASS/FAIL/UNVERIFIED三类样本全分类正确（优先真实日志截取标注）。
每机制至少：正常/边界/超限/缺字段/重复/乱序/错身份/跨run/数据链损坏九类。重点：M1等号不FAIL超线FAIL缺releaseStep UNVERIFIED；边沿|e|=2过>2 FAIL缺边沿UNVERIFIED带符号保留；容差=0.02不拒>0.02 FAIL；守卫等阈不拦严格超拦；M4逐源闭合；Burst拒绝记原因；ledgerComplete缺字段拒；失败封存不被迟到结束覆盖（ARCH§26/27）。
统计：逐架构逐方向，不合并方向；异常不删不Winsorize；无效轮预登记剔除留痕，n不足UNVERIFIED；重跑新runId旧轮封存；看过正式数据改阈值该格作废重跑。
