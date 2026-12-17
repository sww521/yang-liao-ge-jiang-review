# Recorder 数据格式

每轮一个 Recorder：runId=`YLJ-MOTION-<arch>-<test>-<variant>-r<repeat>-<时间戳>`。
- BEGIN：arch/test/variant/repeat、FIXED 固定条件、B/C 参数快照、
  setup、输入序列、外力事件表（参数可追溯，改参须整组重跑）。
- STEP 行（逐物理步）：physicsStep、renderFrame、wallMs、pos、vel、
  input、state、grounded、contacts、boxPos/boxVel/boxType/boxMass、
  platformPos/platformVel。
- FRAME 行（逐渲染帧）：renderFrame、该帧执行的 physicsStep 列表
  （长度即子步数 N）、actualFps（EMA 实测，非目标值）。
- EVENT 行：A-OVERWRITE（渲染帧覆写与下一步号对应）、IMPULSE
  （事件步/帧/处理架构/处理前后速度）、BURST、C-BURST 接受/拒绝。
- END：行数、maxPenetrationMm（几何法）、tunnelEvents、finalPos。
导出：JSONL（BEGIN/EVENT/FRAME/STEP/END）与 CSV（步级数值列）；
E3 时 Console 打印 + localStorage `fixture:<runId>`，按 E 重打上一轮。
冲量存活按方案 03 定义（偏离输入目标 >0.2m/s 的连续物理步数）离线计算，
辅助函数 impulseSurvivalSteps 已含 E2 测试。

R1：FRAME 增 dtMs/substeps/targetFps；STEP 增 relToPlatform/penetrationMm；
TRANSITION 行（C 状态转换五要素）；终端 END 或 ABORTED（中止不伪装 END）。
每轮独立保存（RunStore 内存全保留+localStorage，容量失败显式告警不静默丢），
B 整批导出；指标 summarizeRun（位移/峰值速度/几何穿透/箱位移/FPS 每秒均值
与最低/实际步频/子步分布），不可靠项标 UNVERIFIED。game.frameRate UNVERIFIED。
