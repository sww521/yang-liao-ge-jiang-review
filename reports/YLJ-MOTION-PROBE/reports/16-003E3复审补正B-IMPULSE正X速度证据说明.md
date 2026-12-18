# YLJ-MOTION-PROBE-003 E3 复审补正：B-IMPULSE 正X速度证据

- 日期：2026-12-18
- 复审基线：`1ca7193cd881d231ad0dfb2d1fb7ed3b6476e8f0`（源码 `83a2eac6f917eb078aeb1f0cd5c9071338b1bbfb`）
- 冻结方案：`272bc65863bee2fe803c6cb07efe2af54cfb266a`
- 状态：补正完成，停等 ChatGPT 复审；未启动真实 E3，未改正式工程，未选运动架构，`confirmedFixedSteps=UNVERIFIED` 不变。

## 1. 阻塞与补正

原阻塞：B-IMPULSE 用最终 X 位移 `|Δx|<0.01` 作冲量生效证据，位移大即可放行，不能证明冲量在正X方向生效。

补正后：冲量生效只认最初几条 `CAUSAL-SAMPLE` 的真实速度读回。

- 新增 `ProbeCore.impulseVelocityEvidence(samples)`：取 step≤5 的最初 5 条样本（与既有逐字保留行同一窗口）；逐条查 `velOk`、vel 三分量为有限数；任一可靠样本 `vel.x > 0.1 m/s` 即正X响应成立。0.1 是证据噪声下限（理论 Δv=3 的约 3%），不是冻结物理参数/判定阈值变更，冲量 15N·s、重力、17 格矩阵、第二阶段轮数均未改。
- 无可靠正X证据（无样本、无正X、全部不可读/非有限）→ B-IMPULSE 判 `UNVERIFIED`，不判 FAIL、不放行。
- 最终 X 位移只记录为 `impulseEvidence.finalDeltaX` 并标注 `finalDeltaXRole='auxiliary-only'`，单独永不证明冲量生效；旧 `|Δx|<0.01` 门控已删除（静态检查钉死不得回归）。
- `CAUSAL-SAMPLE` 原始行保留并新增 `velOk` 字段；速度读回失败或非有限时 `vel=null, velOk=false`，禁止伪造 0。`CAUSAL-END`/summary 新增 `impulseEvidence`（checkedCount/readableCount/unreadableCount/maxVelX/firstPositiveStep/firstSamples 逐字最初样本/finalDeltaX），可追溯最初几条。
- `velEnd` 读回失败记 `velEnd=null, velEndOk=false`，`velEndY=NaN` 进判定得 UNVERIFIED，不再以 0 冒充。B-IMPULSE 速度可读性按其早期样本证据判定，不再被任一样本不可读的全局标志一刀切；个别不可读但有一条可靠正X仍成立，计数留在记录中供复审。其他格保持原全局标志口径。

## 2. 测试证据（先红后绿）

- 新增测试先在旧代码跑红（`impulseVelocityEvidence` 不存在，导入失败），补正后绿。
- E2 **79/79 PASS**（原 77 全保留 + 新增 2）：①core 三类——正X响应成立、无正X不成立、速度不可读/NaN/Infinity 不成立，另含第 6 条迟到正X不算早期证据、个别不可读+一条可靠正X成立、空样本不成立；②主探针接线（mock 真实 `finishCausal`）——最终 Δx=9 且早期正X判 PASS、Δx=9 但早期无正X判 UNVERIFIED、早期全不可读判 UNVERIFIED。原始日志 `reports/E2-LOG.txt`。
- 静态 **42/42 PASS**（原 41 + 新增 B-IMPULSE 证据检查含旧位移门控回归负例）。原始日志 `reports/STATIC-CHECK-LOG.txt`。
- mock 只证接线与判定逻辑，不冒充 Creator/Bullet E3。

## 3. Gemini 参与

用户当次点名，实际调用 custom.gemini，**gemini-3.8-flash 直接回复、未降级**。采纳：正X阈值 0.1 m/s、个别不可读但一条可靠正X成立且计数留痕、读回失败结构化记录禁止置 0。不采纳：只取前 3 条——取前 5 条与既有样本保留窗口一致，容忍 AUTO 回调调度延迟，迟到样本仍不计。

## 4. 修改文件

- `assets/scripts/ProbeCore.ts`：新增 `impulseVelocityEvidence`。
- `assets/scripts/ProbeMain.ts`：样本 `velOk/vel=null`、B-IMPULSE 证据门控、summary `impulseEvidence`、`velEndOk`。
- `tests/test-probe.mjs`、`tests/static-check.mjs`：新增测试与静态检查。
- `reports/E2-LOG.txt`、`reports/STATIC-CHECK-LOG.txt`、`SHA256SUMS.txt`、本说明。

未改：冲量/重力/物理参数、冻结阈值、17 格矩阵、第二阶段轮数、正式工程、YLJ-001/YLJ-006/B1/B2a；未启动 B2b、未启动真实 E3、未覆盖历史证据。

## 5. UNVERIFIED

- B-IMPULSE 在 Creator 3.8.6 + Bullet 中最初样本是否真出现正X速度：未实测，待复审通过后用户按 C 干净重跑 17 格及第二阶段时验证。
- AUTO 回调次数仍非确认固定子步，`confirmedFixedSteps=UNVERIFIED`。
- 地面 mask 写 2 读 1 的内部原因、旧入口意外触发源：仍 UNVERIFIED（沿用 15 号说明）。
- 运动架构未定案。

## 6. 交付十问

1. 目标：只补 B-IMPULSE 正X速度证据这一阻塞。2. 依据：复审裁决 + 冻结方案。3. 变量：只改证据判定，不改实验变量。4. 阈值：冻结阈值未动，0.1 为证据噪声下限并已声明。5. 证据：E2 79/79、静态 42/42 原始日志入仓，先红后绿。6. 反例：无正X/不可读/迟到正X/位移大无正X均有测试。7. 边界：无正X只判 UNVERIFIED 不扩大结论。8. 风险：早期样本窗口与 AUTO 调度时序待 E3 实测。9. 回滚：旧位移门控删除有静态钉死，源码 diff 可查。10. 下一步：停等 ChatGPT 复审，通过后用户按 C 干净重跑 17 格，不自行启动。
