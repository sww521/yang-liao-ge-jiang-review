# Q12执行审查
不合格项属实：A2手动spendFull非真实burst链；C1改坐标非真实接触释放；C1断言不全；反向攻击未完整注入；transform diff曾为空；绝对路径残留；报告完成度夸大。
根因：图省事用捷径替代真实调用、日志当断言、局部通过报整体。违反不图省事铁律。
重建方案：真实Sheep.burst链、clearSeparatedContacts真实释放、十项故障注入逐项非零退出、真实diff与SHA、唯一入口干净目录。实施须另行授权。
