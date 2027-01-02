# 测试矩阵
基线 HEAD daf638855e6f45f9fa83e4cc3e0fc2e7830de269（施工前远程核对为当前 HEAD）；隔离目录 reports/YLJ-WATER-VISUAL-PROTOTYPE-001/；正式工程/正式资源/冻结羊/玩法水位物理零修改。证据等级：Blender 离线渲染 E2、Creator 工程静态/类型检查 E2、Creator E3 待用户 Windows 实测 UNVERIFIED、微信 E4/E5 UNVERIFIED。执行者不自宣通过，用户审美裁决、ChatGPT 独立复审。
| # | 项目 | 步骤 | 结果 | 证据等级 |
|---|---|---|---|---|
| 1 | 基线核对 | list_commits 查远程 HEAD | daf63885 与任务书一致 | E2 |
| 2 | 必读 13 文件 | 按基线取回核字节/SHA | 齐全，纪律文件 309B 原文如此 | E2 |
| 3 | 焦散三档 | 同机位渲染 none/single/double | 图齐，强度已降档 | E2 |
| 4 | 湿润开关 | 同机位 wet off/on | 图齐 | E2 |
| 5 | 海面四对照 | baseline/caustics/wet/combo | 图齐 | E2 |
| 6 | 入水四状态 | Creator 脚本状态机+Blender 四帧 | 脚本逻辑在，E3 待测 | E2/E3 UNVERIFIED |
| 7 | 对象池封顶 | 代码审查 12/48/8 上限 | 硬封顶在代码中 | E2 |
| 8 | TS 类型检查 | tsc 5.6 + cc 桩 | exit 0 | E2 |
| 9 | 羊冻结哈希 | 前后 SHA256 | 9c5ee0ca…e13 一致 | E2 |
| 10 | 门禁脚本 | scripts/gate.py | 见 logs/gate.log | E2 |
| 11 | 故障注入 | 删一渲染图副本跑门禁 | 应 exit 非 0，见 logs/ | E2 |
| 12 | Creator E3 | 用户 Windows 打开运行按键 | UNVERIFIED 待实测 | E3 未验 |
| 13 | 微信真机 | 开发者工具/真机 | UNVERIFIED | E4 未验 |
| 14 | 连续触发长跑 | E3 日志 poolPeak | UNVERIFIED | E3 未验 |
