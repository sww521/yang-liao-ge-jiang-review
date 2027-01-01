# 状态测试方法说明（YLJ-V10-SHEEP-ACTION-E2-STATE-TRANSITION-TEST-CLOSE-001）
## 真实执行生产逻辑（state_test.mjs）
- 读取生产源码 SheepV4Bootstrap.after.ts（与 ZIP 内 SheepV4Bootstrap.ts 内容一致，package_integrity 已证）。
- 仅做两处透明变换：移除 `import ... from 'cc'` 与 `@ccclass` 装饰器，注入 Cocos 最小桩（Node 记录 scale/position/rotation，Component/resources/input/KeyCode 等空桩）；生产方法体原文经 Node 类型剥离执行，不重写动作公式。
- 实际调用生产 onKey/codeAnim/onDisable/resetActionTransform，断言变换终值与状态字段：fly 结束复位、onDisable 清理、压扁中途切 fly、charging 切三模式绝对赋值、连续触发 5 次、squash 循环有界，共 9 项。
- 限制：桩 Node 不是 Cocos 引擎节点，证明的是生产逻辑的变换赋值与状态流转，不证明 Creator 渲染/物理（E3 仍待实测）。
## 静态结构检查（check_action.mjs 三项）
- 中断/切换/连触发三项已删除自写 frame() 模拟，改为源码结构验证（fly 结束调用复位、reset 方法体三项基准、onDisable 清理+复位、绝对赋值无累积），并标注执行证据在 state_test.mjs。
- 其余几何/参数模拟（压扁峰值、拉伸、真实顶点不穿地）仍为数学模拟，参数解析自真实源码。
## 故障注入（state_fault_tests.sh）
五项注入生产副本后真实执行 state_test：删 fly 复位、复位缩放 0.9、复位轴心 0.4、删 onDisable 复位、绝对赋值改累积；逐项检出且对应断言 FAIL，恢复原源码正向重新通过。日志 state-fault-tests.log + state-fault-logs/。

## 四分支完整变换覆盖（STATE-BRANCH-COVERAGE-CLOSE-001）
- charging/squash/breath/fly 各独立实例，先污染 scale/position/rotation 为 9,8,7，再经生产入口（onKey/charging 标志）触发 codeAnim(0.001)，逐分量九项按该帧生产公式核预期（breath 按呼吸公式 t=1.0，不要求静止基准），共 36 分量断言 + 状态字段/actT 清零断言；状态测试总断言 49。
- 新增五项分支故障注入 sf6-sf10（删 squash 位置/旋转、charging 旋转、fly 旋转、breath 位置），与原五项共 10 项逐项对应分支断言检出。
- 门禁硬校验 state_pass=49、branch_component_pass=36、故障 10/10，缺失或计数不符即失败。
- Gemini 独立复审（gemini-3.5-flash，原文 gemini-review-branch-coverage.log）结论可提交；AI 审查不等于实测通过，E3 仍待 Creator 实测。
- 技能账本：code-quality-gate（验收/反方注入）、myths-tdd-workflow（先污染断言后验证）、myths-systematic-debugging（sf6/sf7 注入定位纠偏）、myths-verification-before-completion（全量重跑）、proof_of_work（计数硬校验）；16 项画面经验本轮为测试证据任务不适用（无资产/场景/渲染改动），未使用渲染类技能。
