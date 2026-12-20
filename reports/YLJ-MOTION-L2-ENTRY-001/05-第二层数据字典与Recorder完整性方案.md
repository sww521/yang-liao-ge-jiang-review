# 05-第二层数据字典与Recorder完整性方案（YLJ-L2-ENTRY-001）
- 日期2026-12-20。性质：只文档方案设计，未改代码/夹具/正式工程YLJ-001，未启动Creator，未实施C′，未宣布胜出/通过。基线：报告67最终HEAD `27ec303621b4ed920f750ba0f4fcf566030981b9`。
- 第一层继承（不改判）：M7-001/002/003 PASS（报告64/66），P9/P5脚本步/Recorder跨组/J9 PASS；M1 A/B UNVERIFIED（数值在冻结线内、Judge未接入）；174 BLOCKED；P5求解子步、Recorder单轮 UNVERIFIED。冻结：M1 A≤0.01m、B≤0.20m、边沿|e|≤2步、守卫0.10/vmax+1.0、容差0.02。阈值冻结≠测试通过。
- Gemini：带完整背景实际调用，3.8/3.6/3.5不可用降级gemini-3.5-flash-lite。采纳：M1 Judge接入为正式比较前置、Burst×Brace仲裁冲突列M5/M6组合格、Recorder seq+校验闭环。未采纳：影子双跑自动降级（扩范围、阈值未预登记）、把174/P5降观察格表述（本非比较格，保留BLOCKED/UNVERIFIED原状态）。Gemini只参谋。
字段表（每字段登记类型/单位/来源/采样时点/renderFrame或physicsStep/runId/架构/真实读回或推算/缺失处理/主判或观察）：header（runId,arch,configVersion,阈值快照,初始位姿）、StepRow（step,pos,vel,input,grounded,contacts,box/platform）、S0/S1/S2、S3+overwriteSeq、writerId、合力/dt/质量来源、事件（eventSeq,step,frame,otherUuid,kind）、来源账本（sourceId,登记/刷新/衰减/注销/supersededBy）、guard事件、FrameMap.steps、summary。
完整性：唯一runId、连续seq、BEGIN/END、记录总数、SHA-256哈希链、summary五字段强制核对（报告57口径）、分片归档重构逐字节、Judge复算、导出失败恢复。负例：缺字段/乱序/重复/删除/篡改/seq跳号/哈希断裂/错runId均UNVERIFIED不得PASS。哈希链只证归档链完整，不证源头绝无伪造。观察者效应：full/light/off三组对照（矩阵01§9.2），轻量采样器开销以全关组界定，不假定为零；跨组PASS≠单轮PASS。
