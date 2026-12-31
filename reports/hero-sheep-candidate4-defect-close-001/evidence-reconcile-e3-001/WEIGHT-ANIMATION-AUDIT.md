# WEIGHT-ANIMATION-AUDIT
脚本 scripts/audit_glb.py 日志 logs/audit-glb.log 数据 logs/glb-audit.json
- 骨骼16: root, spine, chest, neck, head, ear.L, ear.R, legFL, shinFL, legFR, shinFR, tail, legBL, shinBL, legBR, shinBR
- 权重异常顶点数 0(NaN/Infinity/负值/权重和偏离1>1e-3/骨索引越界均查); 未使用骨骼 []
- 动画 SheepRigAction 通道48, 问题数 0(时间递增/NaN/Infinity查); 逐通道骨名/路径/关键帧数/首尾时间见JSON。
- 帧8腿根: 数据完整性通过不代表视觉褶皱清零,褶皱为已知残余。
