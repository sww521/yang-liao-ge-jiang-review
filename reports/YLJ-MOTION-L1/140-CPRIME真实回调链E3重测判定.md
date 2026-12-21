# 报告140 C′真实回调链E3重测判定（YLJ-CPRIME-CREATOR-BULLET-CALLBACK-E3-001）

- 基线：f8ba06af9ffe171f11d81363f46076488681e42f（报告139修复包，ZIP 69564字节 SHA256 996c5edc…）；用户2026-12-21亲测回传日志判定。
- **判定（补证后）：A/B/C/D四场景PASS；Bullet项目设置截图已补，E3整体PASS（限本任务验收范围，停等ChatGPT独立复审确认）。** 初判挂起记录保留见文末补证节。 E4微信/E5玩家未验证；正式集成未授权；玩家可玩无新增。
- 报告139首测FAIL保留不改判。

## 日志完整性（raw/140-callback-e3-retest-log.txt）
- 114083字节，SHA256 8c07e709a353cbf10b99f6757946905729a56ebc4e495d27d718d80608d21483；89行。
- payload（EXPORT行前全部内容去尾换行）SHA256 79c81e59b24370d3ed556b7153a99cbc8c99d72ad3b031f827b6f0b761cff7b2 与EXPORT-SHA256一致，日志完整。
- CB-BEGIN：creatorVersion 3.8.6、entry KEY_J、runId CB-E3-1797857369037；bulletBackend字段自标UNVERIFIED。
- CONTACT共70条（enter5/stay60/exit5），CONTACT-REJECTED 1条，CB-INJECT 4条，CB-END verdicts={A:PASS,B:PASS,C:PASS,D:PASS} aborted=false。以下逐场景独立复算，不只采信verdicts。

## 逐场景复算
### A 当前代次真实接触 PASS
- registry-1，三循环trial1-3，source=real-physics；每循环delta enter1/stay12/exit1/anomaly0，waitedEnterSteps24、waitedExitSteps1。
- colliderId=casTWU2iRJaZVAwpAyb/vn（idSource=collider.uuid），映射platform-1；callbackIdentity与currentIdentity三字段一致；四标志全true。
- 中点supportValid=true/platform-1，exit后active清空、supportValid=false；诊断累计42/42/42/42，rejected0。

### B 代次切换+同collider复用 PASS（受控注入边界内）
- registry-1→registry-2，同一collider uuid复用。
- 旧闭包enter注入：adapter-inactive拒绝，四标志全false，状态不变。
- 旧身份dispatch新gate：identity-mismatch:registryVersion拒绝，四标志全false，状态不变。
- 新代次合法真实接触建立支撑后，旧闭包exit注入：adapter-inactive拒绝，四标志全false，有效支撑未被清除（stateUnchanged=true）。
- 边界：三项均为controlled-injection，日志明示非Bullet真实排队迟到回调；不宣称真实迟到已验证。

### C 源头通过、接收端拒绝 PASS（受控条件）
- 源头registry-3、接收端registry-3-mismatch故意错位；CONTACT-REJECTED双身份齐全，rejectReason=identity-mismatch:registryVersion。
- flags：registeredQueried=true、platformVelRead=true、colliderMapQueried=false、platformIdMapped=false；状态前后不变；诊断gate查询/读速各1、support查询/映射0。
- 边界：mock-mismatched-support受控dispatch，非真实物理事件自然产生。

### D 拒绝后合法恢复 PASS
- 接收端换回同代次registry-3后真实循环enter1/stay12/exit1，映射platform-1，supportValid正常建立与清除；无误杀。

## 未闭合项
1. **Bullet后端UNVERIFIED**：任务书验收标准第2条要求运行时物理引擎确认为Bullet并提供项目设置截图；本轮只有日志、无截图，日志内bulletBackend自标UNVERIFIED。补一张项目设置→物理引擎=Bullet截图即可闭合，无需重跑J。
2. Bullet真实排队迟到回调未验证（B为受控注入），按任务书口径分开记录，不追加。
3. E4微信、E5玩家未验证；正式工程集成未授权。

## Gemini（带完整背景，降级gemini-3.5-flash-lite）
- 采纳：E3判挂起/条件性通过、不宣称最终PASS，须补Bullet证据解除UNVERIFIED。
- 未采纳：其将Bullet误解为服务端后端的表述（Bullet是Creator物理引擎后端，非服务器）；判定结论不受影响。

## 边界
- 未改代码/冻结语义/历史判定/UUID FAIL；未触正式工程；停等用户补Bullet截图+ChatGPT复审。

## 补证闭合（2026-12-21 20:52 用户回传截图）
- 截图归档 `raw/140-bullet-backend-settings.jpg`，797855字节，SHA256 `cc3d47ced597982cb7cbaec54217634cc37c570f5f3733a8b2fea2d5f7a46e3c`，2048×1536 JPEG。
- 目视核实：标题栏 Cocos Creator 3.8.6、工程 ylj-cprime-e3-prep-001、CPrimePrep.scene；项目设置→功能裁剪→3D「物理系统」已勾选，下拉为「基于 Bullet 的物理系统」，手动加载未勾选。Bullet后端由UNVERIFIED解除，日志内 bulletBackend 自标UNVERIFIED字段不改写、以截图为环境证据（同报告112口径）。
- 同屏控制台可见 CONTACT stay/exit、CB-CYCLE scenario D、CB-END verdicts={A:PASS,B:PASS,C:PASS,D:PASS}，与归档日志同一运行链一致。
- **E3整体判定更新：PASS（本任务A-D验收范围内）。** 边界不变：B为旧闭包受控注入、C为受控错位，均非Bullet真实排队迟到回调；E4微信、E5玩家未验证；正式工程集成未授权；玩家可玩无新增。停等ChatGPT独立复审确认，下一步由用户决定。
- Gemini带完整背景实际调用（auto链降级gemini-3.5-flash-lite）：采纳解除挂起、E3更新为PASS且注明受控注入/错位边界的表述。
