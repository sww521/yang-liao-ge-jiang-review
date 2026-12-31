# CHANGELOG
- audit_glb.py: 时间戳严格递增(重复/乱序/NaN/Inf分开)、输出异常、权重/骨骼分开、Mesh/骨/通道基线计数、非有限权重JSON安全序列化。
- final_gate.py: 重算哈希、真实重跑审计(不用旧JSON)、解析8报告图片引用、机器JSON+人类日志、任一失败非零。
- negative_tests.py: 16项独立真实执行;09与11不同路径;12真实Blender进程;13-16时间戳故障注入;临时副本注入恢复。
- render_evidence.py: GLB路径参数化,缺失打印版本+FAIL并os._exit(2)。
未改模型/Blend/原证据/正式工程。
