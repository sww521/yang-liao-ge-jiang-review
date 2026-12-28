# Reset独立诊断入口及隔离证明
- 正式候选formal-candidate-002无RESET按钮、正式BuildGate关闭键盘测试输入，不打开testKeys。
- 诊断副本做法：把formal-candidate-002整个复制到独立文件夹改名reset-diagnostic-copy，只在副本里用本目录ProductionAssembly.reset-diagnostic.ts.txt替换assets/scripts/d1/ProductionAssembly.ts（改名去掉.txt），用Creator打开副本预览点RESET。
- 差异仅两处：buildUI增加RESET按钮；uiTap命中RESET调用doReset('diagnostic-button')，doReset走同一套ResetGate(adapter).run(system,log)+resetVisual，非假Reset。
- 隔离：诊断文件只在evidence/e3-prep-001-r1/reset-diagnostic/，不进formal-candidate-002/assets，不进正式微信构建；正式候选grep RESET按钮应无结果。
- 核验：回起点、qi恢复30、q12=0、topHit关闭、物理同步成功、速度归零、ready重开、Reset后摇杆可输入。未实测前UNVERIFIED。
