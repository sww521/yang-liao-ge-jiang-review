# 02 测试矩阵
L1 队列 39 轮：A/B×(静止基线/基础运动/撞墙/syncON/syncOFF)×3 + B Recorder(full/light/off)×3。每格预期行为：静止=still（零位移可 PASS）、运动/撞墙/174=move、Recorder 对照=轨迹一致性。编号 L1-P模块-001，runId L1- 前缀。判定 PASS/FAIL/UNVERIFIED，采样缺失/跳步/FrameMap 不符=UNVERIFIED，穿墙隧道=FAIL。阈值：甲类预登记（穿墙=0、注销残留=0、空中 Burst 拒绝沿用方案），乙/丙数值未冻结（四阶段顺序）。
