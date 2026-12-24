# 03 TEST_CONFIG 隔离与负向测试报告
- 测试源码：project/tests/config-isolation-test.mjs（SHA-256 7f574a514519181f87142592f8139e70a7697183bb6e142c71aadd480095743e），Node v24.22.1 类型剥离直接加载真实 ProductionConfig.ts，非复制谓词。
- 红绿过程：实现前运行因模块不存在 exit=1（红）；实现后 13/13 exit=0（绿），原始输出 evidence/config-isolation.txt。
- 负向：N1/N1b 缺生产配置失败；N2 TEST_CONFIG 冒充生产失败；N2b 测试字段套 production 标签失败；N2c source=test 失败；N3/N3b 非法值/缺 version 失败。
- 正向：P1 正确显式注入通过且未配置项保持 null；P2 未配置守卫阻止模块启动；P3/P3b 冻结防篡改；P4 测试入口显式 TEST_CONFIG 通过（仅测试路径）。
- 变异证明：把缺配置抛错改成静默回退 mutant 配置后测试 11/13 exit=1（evidence/mutation-config-fallback.txt），恢复后哈希与原文件一致且全过。负向测试真实检出错误配置。
