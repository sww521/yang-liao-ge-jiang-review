# UUID不稳定性规避与旧回调隔离方案

任务 YLJ-CPRIME-FORMAL-INTEGRATION-PREFLIGHT-001｜基线 9c4ab00c545344c2028fc8eb922a94ba05b8490c｜只方案，未改/未读正式工程，未写接入代码。新增设计均为 PROPOSED，未经批准不冻结。E4 PASS 限隔离范围，不等于正式接入 PASS。

## 历史事实
报告133：collider.uuid重启后变化，UUID跨运行稳定性FAIL，保留不改判。

## 规避数据结构
- 持久/逻辑层只存sceneId+sceneVersion+platformId，禁止落盘uuid作身份（Gemini提醒采纳）。
- 运行时两层映射：源头registered: Map<colliderId,{platformId,readVel}>；接收端colliderMap: Map<colliderId,platformId>，均随代次重建、卸载清空。
- 多Collider/多平台歧义：清零supportValid=false禁止猜测。

## 校验顺序（唯一，报告134 REVISE-004）
active→三字段齐全（缺失identity-missing拒绝不补齐）→sceneId→sceneVersion→registryVersion完全匹配（旧/未来/部分匹配均拒）→查registered→读平台速度→组装原始身份事件（禁接收端盖章）→接收端再验→查colliderMap→未注册拒绝→数据校验→最后改状态。身份拒绝不产生记录、不清支撑。日志记callbackIdentity+currentIdentity+四标志（registeredQueried/velocityRead/colliderMapQueried/platformIdMappings，拒绝例任一true即FAIL）。
手工抄新值的注入靠值相等不可识别，防伪靠闭包捕获，属真实回调链边界，如实标注。
