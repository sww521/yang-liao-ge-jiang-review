# 03 TEST_CONFIG 隔离与负向测试报告
- 测试源码：project/tests/config-isolation-test.mjs（SHA-256 7f574a514519181f87142592f8139e70a7697183bb6e142c71aadd480095743e），Node v24.22.1 类型剥离直接加载真实 ProductionConfig.ts，非复制谓词。
- 红绿过程：实现前运行因模块不存在 exit=1（红）；实现后 13/13 exit=0（绿），原始输出 evidence/config-isolation.txt。
- 负向：N1/N1b 缺生产配置失败；N2 TEST_CONFIG 冒充生产失败；N2b 测试字段套 production 标签失败；N2c source=test 失败；N3/N3b 非法值/缺 version 失败。
- 正向：P1 正确显式注入通过且未配置项保持 null；P2 未配置守卫阻止模块启动；P3/P3b 冻结防篡改；P4 测试入口显式 TEST_CONFIG 通过（仅测试路径）。
- 变异证明：把缺配置抛错改成静默回退 mutant 配置后测试 11/13 exit=1（evidence/mutation-config-fallback.txt），恢复后哈希与原文件一致且全过。负向测试真实检出错误配置。

## CONFIG-GUARD-FIX-001 新增测试
测试文件新 SHA-256 ff1dd169fc1a1accfc0b46817eb927350819ae1ed0b1a265ada0b456013bb0e2（旧 7f574a51…）。先加测试跑红：N4 手工构造完整 production 对象绕过守卫 FAIL、18/19 exit=1，证明漏洞真实存在；修复后 19/19 exit=0，原始输出 evidence/config-isolation.txt。
新增：N4 手工构造拒绝；N4b 克隆未登记拒绝；N4c 普通对象拒绝；P5 工厂配置通过来源检查（topHit 未配置时只以 OPEN-14 原因失败、非来源拒绝，不用编造数值强行通过）；P5b 根与 topHit 嵌套及 gains 均冻结；P5c 工厂配置带 topHit 时守卫放行（测试夹具合成值，仅验守卫机制，非生产参数裁决）。
变异证明：禁用 WeakSet 登记检查后 N4 FAIL、18/19 exit=1（evidence/mutation-guard-registry.txt），恢复后哈希一致全过。
