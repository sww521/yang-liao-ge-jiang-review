# 动画时间轴审计
audit_glb.py逐通道检查:有限数值、NaN/Inf、严格递增 time[i]>time[i-1](重复/乱序分别报)、输入输出数量一致、输出NaN/Inf。权重/骨骼索引/时间戳/输出四类异常分开计数。
最终GLB实测: 通道 48, timestamp_issue_count=0, output_issue_count=0, weight=0, joint=0。故障注入13-16全部检出(见NEGATIVE-TEST-REPORT)。数值通过不代表视觉变形质量通过;帧8褶皱残余保留。
