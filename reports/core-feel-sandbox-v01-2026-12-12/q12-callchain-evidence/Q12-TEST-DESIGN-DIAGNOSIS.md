# Q12测试方案方向审查
## 真实验收目标与层级
1爆发耗气 core.ts:52 spendFull Node断言;2爆发不返气 Sandbox.ts:235 tryTopHit Sandbox集成;3不占边沿 ContactSettler core:168;4首次8 core:47;5持续0 core:170;6再结算 core:169;7冲量位移 Sandbox:238 Creator实测确认手感。
## FI分类
FI01/02证明爆发污染业务行为保留;FI03/04/05证明收益公式与边沿保留;FI06模块身份自检合并;FI07加载失败与业务无关废弃;FI08位移行为保留但路径脆弱;FI09断言完整性自证过度门禁废弃改真实收益断言;FI10基准保护自引用废弃。
## FI08/09返工根因
事实:FI08脚本依赖cc替身与装饰器转换,仓库路径无法直跑真实Sandbox.ts;FI09门禁查断言存在属元测试,删断言检测与业务无关。推断:要求把测试框架可信度当业务证据,层级混淆。建议:FI08用Sandbox集成夹具,FI09只留收益断言。
## 最小方案
Node:core收益/边沿/耗气断言;Sandbox集成:tryTopHit爆发不返气+位移;Creator:真实触摸链。无新框架。
## 建议
保留FI01-05/08行为部分;废弃FI07/09门禁/10;FI06合并。Creator条件:业务修复已源码复审,缺真实触摸实测,非缺门禁。
## 逐项证据引用
FI01 fi01-full.log qi8污染;FI02 targetGain crate1;FI03 fi03.log exit1;FI04 fi04.log;FI05 fi05.log;FI06 fi06.log SHA不符;FI07 fi07.log Camera缺失;FI08 fi08-pass/fail/restore.log box.x5.2/10.2;FI09 fi09-pass/mut.log qi15.5;FI10 fi10-pass/fail.log SHA。
事实:FI09/10证明门禁自身非业务;推断:元测试膨胀;建议废弃。
