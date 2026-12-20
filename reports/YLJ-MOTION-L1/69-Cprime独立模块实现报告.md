# 报告69：C′独立模块实现与纯逻辑测试（YLJ-CPRIME-IMPLEMENT-001）

> 纯逻辑实现，未接入夹具、未启动 Creator、不宣称 C′ E2/E3 通过。数值档位待标定不冻结。

## 交付
- 源码：`reports/YLJ-CPRIME-IMPLEMENT-001/src/MotionCPrime.ts`（无 Cocos/Bullet 依赖）
- 测试：`reports/YLJ-CPRIME-IMPLEMENT-001/tests/test-cprime.mjs`，原始输出 `reports/YLJ-CPRIME-IMPLEMENT-001/raw/test-cprime-raw.txt`
- 结果：**41 PASS / 0 FAIL**（node v24.22.1，exit 0）；性能冒烟 100 源×1000 步 110ms（纯逻辑，不代表真机性能）
- 既有回归未受影响：test-l1 510/510、test-fixture 78/78、static 58/58、guard-isolation 14/14

## 实现要点（对应 ARCH-REVIEW-002 现行规则）
- 五概念分离：意图状态 Move/Burst/Brace/Recover、唯一 target、Guard 伪源登记、外部源登记表、唯一输出（writerId=cprime-controller）
- 正交合成：target 由意图给出，外部维度只调制 err∥ 权威（下限 authorityFloor），不改 target、不清状态
- 门控继承冻结语义：禁空中爆发、Recover 禁爆发、Brace 须松开才爆发、Burst/Brace 互斥、冷却由调用方传入
- 源生命周期：active→fading→completed / expired(TTL+有限顺延预算) / cancelled(零权重) / superseded(supersededBy 真实替换、旧源立即停贡献)
- 确定性合成：类型优先级 guard>impulse>continuous → 创建步 → sourceId 字典序；单源 cap 登记钳制、组 cap 部分截断、近反向相消残余截断
- 账本：逐步 seq/runId/configVersion/target/output/contributions/externalNet；`validateLedger` 字段级核验（缺字段不跳过、seq 连续、逐步唯一、逐源终态、supersededBy 存在、summary 一致、贡献可复算）
- 失败封存：重复步/外部直写/非有限输入即 sealed，账本保留不清零，后续 step 拒绝

## Gemini 参与（用户当次点名，带完整背景）
- 实际调用 custom.gemini，3.8 不可用降级 **gemini-3.6-flash**
- 采纳：账本负例清单（封存不清零、superseded 假替换、零权重注销、相消残余、writer 越权）、确定性排序流水线、组上限部分截断
- 未采纳：其 Recover 最高优先级打断一切、Burst 覆盖 Brace——与冻结门控（Recover 禁爆发、Brace 须松开、Burst/Brace 互斥）冲突，按冻结规则实现

## 未验证/待办
- BEN-1~4 收益判定四项待办原样保留（报告68），未冻结 Δmin
- gain/cap/targetSpeed/权威档位均为待标定候选；真实 Bullet 反馈、Creator E3、真机性能均 UNVERIFIED
- 下一步：ChatGPT 独立复审 → 用户决定是否授权 C′ 单独 E2；不自行接入夹具/正式比较
- 玩家可玩内容无新增（地基阶段）
