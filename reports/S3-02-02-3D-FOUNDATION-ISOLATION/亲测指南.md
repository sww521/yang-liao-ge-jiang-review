# 09 Creator E3复现指南（证据待亲测）
基线HEAD f5cd0fd8fa1684c47305e3ea1c62bfe448fc2516（S3-02-01）；S3-01已通过。证据不跨级：E2≠E3≠E4≠E5。参数全TEST-ONLY未冻结。
当前E3未运行、未验证。亲测：1解压测试包到新文件夹；2 Creator 3.8.6打开里面project文件夹；3打开assets/scenes/FoundationIsolation.scene；4点编辑器预览（不要浏览器预览）；5画面应STANDBY静止、看见毛绒羊（或方块占位=模型加载失败，如实发日志）；6点画面切英文输入法，按G自动检查（约11秒：站稳→向前撞墙→退右→撞动态箱→停→Reset），期间别碰键；7日志自动下载foundation-log-*.txt原样发回，并说清羊是否显示、idle是否动、方向是否跟手。手动：WASD移动、R重置、B导日志、空格只记接口日志不跳。DONE PASS/FAIL都发日志，不清理重测冒充。
