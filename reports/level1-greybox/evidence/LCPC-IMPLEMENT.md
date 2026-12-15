# LCPC 生命周期正向对照实施说明（PLAN-03）

状态：已实施，未 Creator 实测，等待 ChatGPT 代码审核；审核通过前不实测。
RUN-END 继续 UNVERIFIED。

## 新增文件（仅新增，未修改 GreyboxMain.ts 与现有场景）
- assets/scripts/LifecycleProbeTarget.ts(+.meta imported=false)
- assets/scripts/LifecycleProbeController.ts(+.meta imported=false)
- assets/scenes/LifecycleProbe.scene(+.meta)：Main Camera + 控制器节点，11 对象
- evidence/LCPC-IMPLEMENT.md、LCPC-TEST-GUIDE.md

## 实现要点
- 初始化时序：未激活+未入层级建节点→addComponent→initContext 全量注入校验→
  控制器最后置共享 ctx.probeArmed=true→挂入层级→最后激活；预期 onLoad 后 onEnable。
- 入口标记每回调第一行无条件输出（带 armed/contextReady），存储仅 armed 时写。
- 独立键 YLJ006_LCPC_RUN_<runId>_<EVENT>，7 事件键；runId 全量严格存在性检查
  （getItem!==null 即冲突，空字符串亦冲突，读取异常重生成，10 次超限中止）。
- 段语义 ATTEMPT→立即读回→RESULT，五态+write_ok_readback_unavailable，
  独立 try/catch；读回固定顺序，Preview 运行中完成判定。
- A 只 target.enabled=false；B node.destroy()，等待 0.5s（仍有效延长 1s），
  销毁后 enabled 记 unavailable_destroyed。
- TEST_COMPLETE 后控制器将共享 ctx.probeArmed=false（A/B 统一，
  B 不依赖已销毁组件）。
- 阴性口径：no_attempt_evidence=未观测到回调入口及存储尝试证据。

## 本地验证（E2，mock cc，仅逻辑）
node test-lcpc.js ALL PASS exit=0：转译、mock A/B 全流程、严格存在性、
状态推导、静态断言。不证明 Creator 引擎生命周期行为，E3 待实测。

## 回滚
删除上述新增文件重打包；LCPC 键保留不清理。
