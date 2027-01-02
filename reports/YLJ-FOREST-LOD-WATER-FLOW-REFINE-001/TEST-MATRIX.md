# 测试矩阵
| 项 | 方法 | 结果 |
|---|---|---|
| 叶色 GLB 解析 | gate_refine.py 平均色+MASK | PASS（数值见根因报告）|
| FlowMap 数值 | test_flowmap.py 16 项 | 退出码 0（门禁内真实运行）|
| LOD 逻辑 | lod_logic_test.mjs 6 项 | 退出码 0（门禁内真实运行）|
| 瀑布绿线 | 离线同机位 falls-stripes12 | 无绿线（Blender）|
| 小溪水色岸边 | 离线 creek-flow-foam + Effect 代码 | 改善，Creator 待复测 |
| DrawCall | 合并计数 171->15、泡沫 24->1 | 预计约 71，Creator 待复测 |
| 门禁+故障注入 | gate_refine.py | PASS / 注入 FAIL / 恢复 PASS |
| Creator 复测 | 用户 Windows | 待执行 UNVERIFIED |
| E4/E5 | 微信/真机 | UNVERIFIED |
