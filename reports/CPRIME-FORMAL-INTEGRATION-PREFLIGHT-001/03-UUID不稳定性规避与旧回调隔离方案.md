# UUID不稳定性规避与旧回调隔离方案（REVISE-002）

任务 YLJ-CPRIME-FORMAL-INTEGRATION-PREFLIGHT-REVISE-002｜基线 3c29bc20a1bafb579af20adcd0e9e8b7f91adcc5｜只修订文档：未读、未改正式工程，未写接入代码。新增设计均为 PROPOSED。E3/E4 PASS 限隔离范围，受控注入不等于真实迟到回调。

## 历史事实（保留不改判）
报告 133：collider.uuid 重启后变化，UUID 跨运行稳定性 FAIL。报告 139 E3 首测 FAIL（包缺陷）、原 39 轮 B FAIL 15、99-A3 INVALID 6 等历史判定一律保留，本修订不覆盖、不缩小失败范围。

## 规避数据结构
- 持久/逻辑层只存 sceneId+sceneVersion+platformId；uuid 与 colliderId 禁止落盘作跨运行身份。
- 运行时两层映射，随代次重建、卸载须清空（现状差距见 02 第 5/6 步）：源头 registered: Map<colliderId,{platformId,readVel}>（适配层 :35）；接收端 colliderMap: Map<colliderId,{platformId,idSource}>（SupportContactAdapter.ts:84，构造时校验 colliderId 不得映射多平台 :96）。
- 多 Collider/多平台歧义：supportValid=false 清零，禁止猜测。
- 场景加载后从当前 Collider 重建映射；旧 colliderId 可在新代次复用并映射新 platformId（报告 137 R1 E2 实证），但旧代次事件仍须拒绝。

## 唯一校验顺序（报告 134 §1.8/§1.10，隔离代码已按此实现）
active → 三字段齐全（缺失 identity-missing 拒绝、不补齐）→ sceneId → sceneVersion → registryVersion 完全匹配（旧/未来/部分匹配均拒）→ 查 registered → 读平台速度 → 组装原始身份事件（禁接收端盖章）→ 接收端再验三字段 → 查 colliderMap → 未注册拒绝 → 数据校验 → 最后改状态。
身份拒绝：不产生接触记录、不清支撑、零查询零读速零映射零状态变更；日志记 callbackIdentity+currentIdentity+四标志（registeredQueried/platformVelRead/colliderMapQueried/platformIdMapped，拒绝例任一 true 即 FAIL）+前后快照。
边界：手工抄入新身份值的注入靠值相等不可识别，防伪靠闭包捕获源头；受控注入只证明受控入口身份保护，不等于真实排队迟到回调已验证。真实迟到回调只能由真实场景卸载重载测试逼近（02/06），且仍须如实标注观测方式。
