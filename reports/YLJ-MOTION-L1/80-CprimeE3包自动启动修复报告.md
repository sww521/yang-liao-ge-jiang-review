# 报告80 C′ E3包自动启动修复

## 现象
用户2026-12-20亲测报告79 E3包：预览一打开没按D就自动跑，截图已是 `[E3] STEP M1-diag CPrime repeat3`。

## 根因（与之前同因）
`CPrimeE3Main extends Component`，队列入口命名为 `private start(auto: boolean)`。`start` 是 Cocos Creator Component 生命周期方法，引擎组件启用后自动无参调用，auto=undefined 为假值，于是手动队列120轮自动启动，与按键无关。

与2026-12-18探针自动启动120轮完全同因：当时 `ProbeMain.private start()` 同样被生命周期自动调用，修复为改名 `startLegacyBatch()`（见 `reports/YLJ-MOTION-PROBE/reports/17-自动启动120轮根因修复说明.md`）。本轮E3驱动新写时重犯同一错误，未做生命周期名扫描，是执行方失误。

Gemini带完整背景实际调用（gemini-3.8-flash未降级）独立指出同一根因，采纳改名+运行锁方向；现有 `!this.job` 已防跑中D/F串入，保留。

## 修复
- `start(auto)` 改名 `startQueue(auto)`，D/F两处引用同步，注释钉死禁止用 start 作方法名。
- 全包扫描 `assets/scripts/**/*.ts` 生命周期名 start 定义：修复前仅此一处，修复后零处（grep exit=1）。
- 指南补：预览打开只应 STANDBY 不应自动 STEP；按D才手动、按F才自动。
- 矩阵/参数/判定一字未改。

## 新包
`yang-liao-ge-jiang-CPRIME-E3-TEST-PACK.zip` 131963字节，SHA256 `4a05ffd7b344592a8dbb6f63dee9751a44fe6e2f1bd307edcc5772fb6e683333`，顶层文件夹 YLJ-CPRIME-E3，包内源码已核 startQueue。
旧包自动跑的那批数据作废，不计入E3；用新包重测D/F。
Creator实测仍UNVERIFIED，等用户新包亲测。
