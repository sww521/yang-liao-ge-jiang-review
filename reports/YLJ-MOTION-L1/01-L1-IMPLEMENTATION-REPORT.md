# 01 第一层实施报告
实施（隔离夹具内）：L1Core 纯逻辑（采样完整性/判定/轨迹对照/统计/174 分类/L1_CELLS P1-P9）；Recorder 结构化 samples/frameSamples/collisionEvents/structuredEvents 并入 JSONL；FixtureMain L 键 L1 队列（A/B 静止/运动/撞墙、174 sync 开/关负对照各 3 轮、Recorder full/light/off 各 3 轮，共 39 轮）、S0/S1/S2 物理步采样+S3 渲染帧采样、writerId、合力/dt/质量来源、理论Δv 与未分离合残差分开命名、碰撞 eventSeq+uuid 优先身份、sync 单变量（重置后调用，api-missing 标记）；判定工具 tools/l1-judge.mjs 从原始 JSONL 复算。
E2：test-l1 19/19、旧 test-fixture 62/62、static 15/15（日志见 03 索引）。E2≠E3。
未实施：C′、第二层、乙类数值标定、丙类数值、自动模拟验证。E3 全部 UNVERIFIED 待亲测。
更好玩自问：本轮是验证地基，不直接改善玩法，如实标注工程整理。
