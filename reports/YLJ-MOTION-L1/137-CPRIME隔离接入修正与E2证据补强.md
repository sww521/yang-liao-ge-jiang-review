# 报告137 C′隔离代码接入修正与 E2 证据补强（YLJ-CPRIME-ISOLATED-INTEGRATION-REVISE-001）

- 基线：`87cdfb25517a6a0e22dda049b37f1becab1079ec`（报告136）
- 结论：**E2 范围内三处修正完成，停等 ChatGPT 独立复审**（执行者不自宣整体通过）。
- 范围：仅 `reports/YLJ-CPRIME-E3-PREP-001/` 隔离工程 + 报告136/137 + `CURRENT-STATUS.md`。
  未启动 Creator/微信、未触正式工程 `D:\桌面文件\yang-liao-ge-jiang-v2`（含只读）、
  未改 ActionManager/MotionCPrime/PrepDriver 与冻结语义（Burst k→k+2、Recover/Guard、
  650ms 后台 OPEN、TEST-ONLY 5/10/0.1/3/4、UUID 跨运行 FAIL、历史判定）。
  玩家可玩无新增；不宣称 C′ 胜 B、Creator/真机/玩家通过。

## 1. 三处修正（修改前后对照）

### 问题一：接收端拒绝后仍查 registered
- 前：`deliverContact` 调 `contactEvent` 后不论 `r.ok` 都 `this.registered.get(ev.colliderId)`
  取 platformId 写 CONTACT 日志。
- 后：抽纯逻辑 `core/ContactDelivery.ts`（+`.meta` imported:false，Cocos 与 Node 共用）：
  `deliverContactEvent` 不持有 registered 映射；接受分支 platformId 只取接收端
  `contactEvent` 真实映射返回值；拒绝分支直接返回 CONTACT-REJECTED 日志即终点，
  不查注册表、不读速度、不产生 platformId（身份拒绝时为 null）、不改接触状态。
  适配层 `deliverContact` 已无 `this.registered` 引用（静态门 `r136r1-deliver-no-registered-query`）。
  源头门拒绝（未进交付）在适配层 handler 记同一格式日志，标志位以真实计数差计算、不写死；
  接收端拒绝由 ContactDelivery 记、`delivered=true` 防重复记。

### 问题二：platformIdMappings 计数位置
- 前：`CallbackIdentityGate.dispatch` 在 sink 前递增，未发生真实映射。
- 后：源头层删除该计数（只剩 registeredQueries=实际 `registered.get`、
  platformVelReads=实际 `readVel()`）；`SupportContactAdapter.diagnostics.platformIdMappings`
  在 `colliderMap.get` 命中、platformId 真正用于接触归属点递增；
  `colliderMapQueries` 在真实查询点递增。身份拒绝路径两者均不触碰。
  语义界定：映射计数=取得 platformId 归属（含 anomaly record 归属），
  接触是否接受由 accepted/rejected 单独计，不混义。
  另：gate `accepted` 改为接收端也接受后才计，源头通过≠整链接受；
  gate 向 sink 传 `sourceDiagnosticsBefore`，交付日志四标志以计数差为据。

### 问题三：G 项恒真风险 + 拒绝日志双身份
- G 改差异证据：调用前记 sink 计数、events 长度、四计数、rejected 计数与状态快照；
  旧闭包塞入新身份触发后断言 sink=0、events 长度不变、四标志全 false、
  rejected 恰 +1、状态不变。不再读 events 末条记录判定。
- 拒绝日志统一含 `callbackIdentity`（闭包原始身份）+ `currentIdentity`（当前适配器身份）、
  colliderId、rejectReason、四标志（registeredQueried/platformVelRead/colliderMapQueried/
  platformIdMapped）、stateBefore/stateAfter（active/allContacts/supportValid/supportVel/
  platformId/registryVersion/physicsStep）。日志只作复核线索，判定以计数与快照断言为准。

## 2. 新增单独用例：源头通过、接收端拒绝（R1-*，8 项）
源头 gate 代次 registry-2 合法查询+读速各 1 次，接收端 registry-3 身份不匹配拒绝：
拒绝后 registered 查询/读速计数不再增加、colliderMapQueries 与 platformIdMappings 不增加、
platformId=null、日志双身份 registry-2 vs registry-3、四标志 true/true/false/false、
前后状态不变且原支撑仍有效；随后与接收端同代次合法 stay 成功映射 platform-B，
platformIdMappings 只在真实映射点 +1。

## 3. E2 证据（原始输出 `reports/YLJ-CPRIME-E3-PREP-001/raw/137-revise001-e2-raw.txt`）
- 原始输出 SHA256 `40f8541799d27aabd873fcd143a7d912508d2884607602a9b5ae7424d2beb27c`。
- `test-callback-identity.mjs`：**48 PASS / 0 FAIL**（原 37 改 G 差异证据 + 新增 G 计数 1 + R1 8 + G 标志拆分等；
  覆盖旧代次同 colliderId、新合法映射 B、三字段逐一缺失、旧 enter/exit、inactive、
  伪造新身份、registryVersion 旧/未来/空/非字符串、源头通过接收端拒绝、拒绝后合法成功；
  每拒绝例四标志与前后快照断言，无跳过项）。
- 回归 `test-prep-driver.mjs`：**73 PASS / 0 FAIL**。静态 `static-check-prep.mjs`：**81 PASS / 0 FAIL**
  （原 75 + REVISE-001 静态门 6）。
- 红绿：新测试先行，旧代码因 ContactDelivery 不存在、映射计数在源头层而失败（红）；修正后全绿。
- TS 语法：CallbackIdentityGate/SupportContactAdapter/ContactDelivery/CocosBulletCPrimeAdapter
  transpile SYNTAX-OK（本地 typescript，非 Creator 编译，E1）。
- 测试包 ZIP（本地）：`hidden_files/cprime-e3-prep-001/yang-liao-ge-jiang-CPRIME-E3-PREP-001.zip`
  25 条目、64,056 字节，SHA256 `7b4bcd59f8cae80f0586bed5e9ad908730800ced80361d9f52b988b31dba1379`。

## 4. Gemini 参谋（带完整背景实际调用）
首次 auto 链 270 秒远端断连失败，如实记录；改钉 gemini-3.5-flash-lite 重问成功。
采纳：G 补 rejected 计数因果断言。未采纳：①「计数=落盘而非命中」——映射语义已界定为
取得 platformId 归属，接受与否另有计数，改到接受点会让 anomaly 已归属却报未映射、反而不实；
②快照并发脏读——交付为 JS 单线程同步调用栈内前后快照，无并发插入点。

## 5. 未验证与停点
- E4：Creator 3.8.6+Bullet 真实回调捕获/解绑/迟到队列/两层顺序未验证，须另行授权。
- E5 玩家、微信真机、正式工程集成、生产参数标定均未验证/未授权。
- 停等 ChatGPT 独立复审；通过后由用户决定是否授权 Creator 验证。
