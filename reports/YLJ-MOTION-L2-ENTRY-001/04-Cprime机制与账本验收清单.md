# 04-Cprime机制与账本验收清单（YLJ-L2-ENTRY-001）
- 日期2026-12-20。性质：只文档方案设计，未改代码/夹具/正式工程YLJ-001，未启动Creator，未实施C′，未宣布胜出/通过。基线：报告67最终HEAD `27ec303621b4ed920f750ba0f4fcf566030981b9`。
- 第一层继承（不改判）：M7-001/002/003 PASS（报告64/66），P9/P5脚本步/Recorder跨组/J9 PASS；M1 A/B UNVERIFIED（数值在冻结线内、Judge未接入）；174 BLOCKED；P5求解子步、Recorder单轮 UNVERIFIED。冻结：M1 A≤0.01m、B≤0.20m、边沿|e|≤2步、守卫0.10/vmax+1.0、容差0.02。阈值冻结≠测试通过。
- Gemini：带完整背景实际调用，3.8/3.6/3.5不可用降级gemini-3.5-flash-lite。采纳：M1 Judge接入为正式比较前置、Burst×Brace仲裁冲突列M5/M6组合格、Recorder seq+校验闭环。未采纳：影子双跑自动降级（扩范围、阈值未预登记）、把174/P5降观察格表述（本非比较格，保留BLOCKED/UNVERIFIED原状态）。Gemini只参谋。
对照ARCH-REVIEW-002现行§24-31（第十九至二十四轮）：五概念分离（动作状态/target/guard登记/外力来源/唯一输出）、每步唯一target与唯一输出、唯一写入者、sourceId生命周期、单源上下限/事件组累计/有限顺延、多源合成确定性、近反向相消、注销权重淡出、guard伪源调制不作玩家意图、cap只意图维度、Burst/Brace×guard组合、每步账本+登记/注销账本、逐源终态对账、ledgerComplete字段级（缺字段不跳过）、失败封存禁清零、runId/configVersion隔离、supersededBy真实关联、零权重注销序列、同一步发生/注销/刷新/替换顺序。
禁重引入：只看全局数、缺字段跳过、旧源清零无证据、summary数量代完整、配置跨run、失败被覆盖、负例不进主路径。
## 退出条件（可测，预登记后生效）
C′相对B在M3碰撞反馈、M4多源、M5/M6组合、M8稳定性四类主指标中无一类可测收益（收益定义/最小效应量正式比较前预登记冻结），或账本/状态复杂度致E2负例无法闭合，则退回B，不追加机制挽救。收益不得事后定义。
## S口径
覆写型步内写入量S1-S0（注时点，A覆写在渲染帧单列S3）；力驱动禁S1-S0，F/m·dt只称无约束理论推算Δv，残差只称未分离合残差。质量三标记：配置FIXED.mass=5、赋值charRb.mass、运行期读回（无读回则实际质量UNVERIFIED）。contacts双证据（事件+法向速度突变），eventSeq≠求解步，contacts无变化≠无碰撞，身份用collider/node uuid不用name。
