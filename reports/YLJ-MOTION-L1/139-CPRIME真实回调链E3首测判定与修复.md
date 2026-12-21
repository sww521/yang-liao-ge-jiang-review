# 报告139 C′真实回调链E3首测判定与修复（YLJ-CPRIME-CREATOR-BULLET-CALLBACK-E3-001）

- 基线：aaca2d98f690d1635959c5b7c02fdbedb6572cbe（报告138包）；用户2026-12-21亲测回传日志判定。
- **判定：本轮E3 FAIL（测试包缺陷，非机制FAIL）；A/B/C/D均未执行、逐场景UNVERIFIED；Bullet后端UNVERIFIED（无项目设置截图）；E4微信/E5玩家未验证。**

## 日志证据（raw/139-callback-e3-log.txt，1341字节，SHA256 859da3a5965694d383933c8707e65c9761e27a2a3b58df6303cce3d2b231a253）
- payload SHA256 f562d432859c04742263f45d45670e5109d7650ba6881276eac712703321efca 与EXPORT-SHA256一致，日志完整未篡改。
- 仅4行：PREP-STANDBY、CB-BEGIN（creatorVersion 3.8.6、KEY_J、runId CB-E3-1797856991234）、CB-FAILED、CB-END（verdicts={}、aborted=false）。
- CB-FAILED error：`TypeError: Cannot set property active of #<SupportContactAdapter> which has only a getter`。A场景第一步建cbSupport即崩，真实Enter/Stay/Exit零产生。

## 根因（源码核实）
- `SupportContactAdapter.ts` 同时有 `get active()`（:65，返回activeFlag）与 `private active = new Map`（原:79）同名。
- Node E2字段为define语义、遮蔽getter，48/48未暴露；Creator转译为赋值语义，构造时 `this.active=new Map` 对只读getter赋值抛错。E2绿≠Creator可构造，属证据跨级盲区，如实登记。
- 全工程扫描getter/字段同名：仅此一处（CallbackIdentityGate只有getter无同名字段）。

## 修复（只改隔离工程+静态测试）
- `private active`改名`activeContacts`，内部引用全改（deactivate/stateSnapshot/contactEvent enter/stay/exit）；stateSnapshot对外`active`键与`get active()`不变，日志/断言口径不变。
- 静态新增`cb-no-getter-field-collision`：全工程扫描getter名与字段名不得重叠（旧代码此项必红、改后绿，先红后绿已验）。
- 未改MotionCPrime/ActionManager/冻结语义/39轮/历史判定/UUID FAIL；未触正式工程。

## E2自检（raw/139-fix-e2-raw.txt，14839字节，SHA256 189fd272c7541aec92adc23a29d9478e1301b5499613be6bdc90ca2618f7f0eb）
- 身份专项48/48、回归73/73、静态87/87（含新增碰撞扫描），exit全0。

## Gemini（带完整背景，gemini-3.5-flash-lite）
- 采纳：FAIL判定口径、全工程同类碰撞扫描、对外active键不变核对、重测删旧工程防缓存。
- 未采纳：AST解析静态检查（正则扫描已覆盖本工程全部getter/字段且先红后绿，AST属过度工程）；动态探针断言prototype（Creator构造本身即动态探针，重测日志判定）。

## 重测包与操作
- ZIP本地hidden_files/cprime-e3-prep-001/yang-liao-ge-jiang-CPRIME-E3-PREP-001.zip，69564字节，SHA256 996c5edca869b35b1e7d701d355f2ef888778d589a73962f05d9d9b537c199bf，未入仓二进制。
- 用户：停旧预览删旧工程文件夹→新文件夹解压→Creator打开→CPrimePrep.scene→项目设置物理=Bullet截图→编辑器预览→点画面只按一次J（禁F/G/H）→自动下载日志+截图发回逐场景判定。

## 边界
- 本轮FAIL保留不改判；修复后E3仍待重测，不宣称E3通过；玩家可玩无新增。
