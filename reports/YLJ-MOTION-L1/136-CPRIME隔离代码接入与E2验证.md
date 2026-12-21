# 报告136 C′隔离代码接入与 E2 验证（YLJ-CPRIME-ISOLATED-INTEGRATION-001）

- 基线：`0fc1a454f4947309d275b7a6d4b27a32847421a4`（报告134/135 REVISE-004 复审通过）
- 范围：仅 `reports/YLJ-CPRIME-E3-PREP-001/` 隔离工程 + 本报告 + `CURRENT-STATUS.md`
- 证据等级：**E2**（Node 纯逻辑模拟注入）。未启动 Creator、未做微信/真机、未触正式工程
  `D:\桌面文件\yang-liao-ge-jiang-v2`（含只读）。真实 Cocos 回调源头捕获/解绑/迟到事件
  两层顺序仍须另行授权 Creator 验证（E4），模拟注入不替代真实回调链。
- 玩家可玩内容无新增；不宣称 C′ 胜 B、整体运动系统完成。

## 1. 修改文件清单

| 文件 | 目的 |
|---|---|
| `project/assets/scripts/core/CallbackIdentityGate.ts`（新增+`.meta` imported:false） | 源头门纯逻辑：`checkGenerationIdentity`、`CallbackSourceGate`（active/闭包捕获/registered/读速/四标志计数） |
| `project/assets/scripts/core/SupportContactAdapter.ts` | 接收端三字段必填、校验先于 colliderMap、record 记原始身份、diagnostics、deactivate、stateSnapshot |
| `project/assets/scripts/adapter/CocosBulletCPrimeAdapter.ts` | 每 run 一代次：teardown 旧代次→reset→建 driver→beginGeneration 绑捕获身份闭包→active；CONTACT-REJECTED 日志 |
| `tests/test-callback-identity.mjs`（新增） | 报告135 §2.2 A–H 自动化断言（37 项） |
| `tests/test-prep-driver.mjs` | fakePort 接触事件补三字段身份（新必填契约） |
| `tests/static-check-prep.mjs` | Support 与 IMPLEMENT 基线有意分叉登记；新增身份门顺序静态门 7 项 |
| `raw/136-isolated-integration-e2-raw.txt` | 原始输出留档 |

未改：ActionManager、MotionCPrime、PrepDriver、MotionB、PrepSceneInput、场景/Prefab/GLB。
冻结语义不变：Burst k→k+2、Recover/Guard、650ms 后台 OPEN、TEST-ONLY 5/10/0.1/3/4、
UUID 跨运行 FAIL、历史 PASS/FAIL/INVALID。未重跑 99-A1/A2/A3、M6、GAP、报告133 九轮。

## 2. 实际调用顺序（两层）

源头 `CallbackSourceGate.dispatch`：①active 检查（inactive→`adapter-inactive`）
②闭包捕获三字段完整（缺失/空/非字符串→`identity-missing:<field>`）
③与当前代次完全匹配（旧/未来/畸形/部分匹配→`identity-mismatch:<field>`，不等即拒不比大小）
④才 `registered.get` ⑤才 `readVel()` ⑥组装带原始身份事件 ⑦sink。
身份在 `bindHandler` 时冻结进闭包；事件自带身份字段被捕获值覆盖，禁止盖章/降级。

接收端 `SupportContactAdapter.contactEvent`：①active ②`checkGenerationIdentity`
③才 `colliderMap.get` ④映射有效才改 active/allContacts。身份拒绝 record 记原始
sceneId/sceneVersion/registryVersion（缺失记 null）、platformId=null，不产生映射。

生命周期（适配层）：旧代次 `gate.deactivate()`（inactive 硬拦截）→`cap.off` 解绑
（保留 handler 强引用逐个 off）→`support.deactivate()` 清 active/allContacts→清 driver
→resetContacts 物理分离→新 registryVersion（`registry-<单调序号>`）建注册表
→bindHandler 捕获新身份→`gate.activate()` 最后。排队旧回调靠 inactive+旧身份拒绝，
不靠解绑假设。`onDestroy` 同 teardown。

## 3. E2 结果（原始输出 raw/136-*）

- `test-callback-identity.mjs`：**37 PASS / 0 FAIL**，exit 0。A 旧+同 colliderId、
  B 新合法映射 platform-B、C 三字段逐一缺失（源头+接收端）、D 旧 enter、E 旧 exit、
  F inactive、G 伪造新身份（旧闭包恒带旧身份）、H 部分匹配（旧/未来/空/非字符串）；
  每拒绝例四标志（registered 查询/colliderMap 查询/读速/platformId 映射）全 false，
  前后快照（active/allContacts/supportValid/supportVel/platformId/registryVersion/
  physicsStep）不变；旧拒后新 stay 仍成功；卸载→新代次同 colliderId 映射 B。
  四标志计数在真实查询/读速/映射点递增，非测试自填。
- 回归 `test-prep-driver.mjs`：**73 PASS / 0 FAIL**（与报告132 同数，无回归）。
- 静态 `static-check-prep.mjs`：**75 PASS / 0 FAIL**（原 68 + 身份门 7；
  core-identical 收窄为 ActionManager/MotionCPrime，Support 分叉如实登记）。
- 测试包 ZIP（本地）：`hidden_files/cprime-e3-prep-001/yang-liao-ge-jiang-CPRIME-E3-PREP-001.zip`
  61,420 字节，SHA256 `7b38038daffecd7381f1bb76f222d1eff5f8a067302fbd95cef231f39b093d06`。
- TS 语法：三改动文件 transpile SYNTAX-OK（本地 typescript，非 Creator 编译，E1）。

红绿：新测试先行，旧代码因 `CallbackIdentityGate` 不存在 exit 1（红），实施后 37/37（绿）。

## 4. Gemini 参谋

带完整背景实际调用（降级 gemini-3.5-flash-lite）：采纳 handler 强引用保留+off、
inactive 硬拦截兜底、校验失败早退铁律、四标志因果计数；未采纳双缓冲过渡态
（inactive 即收即弃已覆盖，且与报告134 §1.7 顺序一致）、registryVersion 数值比较
（报告134 定不等即拒，未来值亦拒）。

## 5. 未验证与停点

- E4：Creator 3.8.6+Bullet 真实回调捕获/off 解绑/迟到队列未验证，须另行授权。
- E5 玩家体验未验证。正式工程集成未授权。
- 停等 ChatGPT 独立代码与证据审查；审查通过后由用户决定是否授权 Creator 验证。

## 6. REVISE-001 修正（2026-12-21，详见报告137）

ChatGPT 审查三处：接收端拒绝后仍查 registered、platformIdMappings 计数位置、
G 项恒真风险。已集中修正：ContactDelivery 拒绝终点、映射计数移真实映射点、
G 差异证据、源头通过接收端拒绝单独用例、拒绝日志双身份四标志快照。
E2 48/48、回归 73/73、静态 81/81，原始输出 raw/137-*。停等独立复审，E4/E5 未验证。
