# NEGATIVE-TEST-REPORT
脚本 scripts/negative_tests.py + scripts/final_gate.py,日志 logs/negative-tests.log,数据 logs/negative-tests.json
12项( GLB不存在/哈希不匹配/Blend不存在/Mesh缺失/权重NaN/Infinity/负值/骨索引越界/图片缺失/图片哈希不匹配/报告引用不存在图片/渲染无法读模型)全部非零退出FAIL,见日志逐项退出码。
恢复正常输入正向测试 exit0 PASS gate。注:权重/骨索引负面以门禁注入校验实现,真实GLB权重审计异常0。
