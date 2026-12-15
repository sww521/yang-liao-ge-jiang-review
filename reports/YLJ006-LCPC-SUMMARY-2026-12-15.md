# YLJ006 LCPC 生命周期正向对照四轮汇总

状态：A、B 各两轮全部完成（E3，Creator 3.8.6 Preview 运行态）。四轮报告、日志与汇总已推送，Commit ddade522（共 9 文件）；本行状态修正的推送 Commit 以仓库 HEAD 为准，不在本文自记。
RUN-END 继续 UNVERIFIED。本汇总只证明运行态主动触发路径，
不证明 Preview 停止路径调用回调。
基线：PLAN-03 2081a41d；LCPC 实施及文档修订最终 Commit 557ffc8；
ZIP 50697 字节，SHA256 7a7d639af0e67cb4e5e10fc4ee3b06f8ceb53ecff7922a23ab891d04c1440f4d。
执行环境：Windows Creator 3.8.6，LifecycleProbe 场景，
工程路径 D:\桌面文件\对照包\yang-liao-ge-jiang-level1-greybox。
每轮独立启动 Preview，点击游戏画面后按键触发（A 按 1、B 按 2），
Console 不清除、累积导出，故后轮日志包含前轮全程记录。

## 四轮结果

| 轮次 | runId | BEGIN→COMPLETE (CST) | 关键结果 |
|---|---|---|---|
| A-01 | YLJ006-LCPC-20261215203152-f7c6 | 20:31:52→20:31:53 | onDisable 入口 seq=5 tMs=518，DISABLE write_ok_readback_ok，DESTROY 两键 null，contaminated=false |
| A-02 | YLJ006-LCPC-20261215203412-9708 | 20:34:12→20:34:13 | onDisable 入口 seq=5 tMs=514，DISABLE write_ok_readback_ok，DESTROY 两键 null，contaminated=false |
| B-01 | YLJ006-LCPC-20261215203535-ea42 | 20:35:35→20:35:36 | onDisable seq=5 tMs=517、onDestroy seq=8 tMs=533，order=disable<destroy，两段 write_ok_readback_ok，contaminated=false |
| B-02 | YLJ006-LCPC-20261215203720-e5f9 | 20:37:20→20:37:21 | onDisable seq=5 tMs=521、onDestroy seq=8 tMs=538，order=disable<destroy，两段 write_ok_readback_ok，contaminated=false |

四轮共同点：RUNID_CHECK checkedKeys=7 conflict=false；INJECT_OK armed=true；
初始化顺序 onLoad（seq=2）→ onEnable（seq=3），contextReady=true、armed=true；
BASELINE ok=true；READBACK 与判定均在 Preview 运行中完成；
TEST_COMPLETE 后 DISARMED armed=false。

- A 两轮：主动禁用后 enabledAfter=false，node/comp 仍 valid、active=true；
  实验窗口内未观测到 DESTROY 入口及存储尝试证据（destroy=no_attempt_evidence），
  无污染。no_attempt_evidence 按阴性口径理解，不扩大为回调必然未执行的证明。
- B 两轮：主动销毁后 nodeValidAfter=false、compValid=false、
  enabledAfter=unavailable_destroyed；六个事件键均读回 present；
  解除武装由控制器修改共享 ctx 完成，不依赖已销毁的组件实例。

## 判定
正向对照成立：Preview 正常运行期间，独立控制器主动禁用测试组件时
onDisable 入口可观测、记录链完整（A 两轮一致）；主动销毁独立测试对象时
onDisable 与 onDestroy 入口均可观测（顺序 disable<destroy）、记录链完整
（B 两轮一致）。即回调本身与 ATTEMPT→立即读回→RESULT 存储记录链在
运行态均可正常工作。

## 与 DIAG06 的关系及边界
- DIAG06 M1/M2（同会话 Console 证据）未观察到 CALLBACK_ENTER，
  M3/M4 只能确认生命周期持久化记录缺失；LCPC 证明同一记录机制在
  运行态主动触发时完整可用。两者对照说明缺失发生在停止路径一侧，
  但仍不能区分回调未执行、已执行但写入失败、环境已拆除等解释
  （A 类不可分性不变）。
- 本汇总不证明 Preview 停止、暂停后停止或关闭 Creator 时会调用
  onDisable/onDestroy；运行态主动触发与停止路径不可混为一谈。
- A-01 停止时（20:33:02）两条 [PreviewInEditor] IPC message has been lost
  warning 发生在实验窗口之外，只记录现象，不据此判定停止路径回调行为，
  IPC 丢失不是唯一可能原因。
- RUN-END 继续 UNVERIFIED；下一步（验收口径裁决或后续诊断）留 ChatGPT 裁决，
  未自行实施。

## 证据文件
- reports/YLJ006-LCPC-A01-TEST-2026-12-15.md + A01-LOG（10043 字节，57 行）
- reports/YLJ006-LCPC-A02-TEST-2026-12-15.md + A02-LOG（17732 字节，100 行，累积含 A-01）
- reports/YLJ006-LCPC-B01-TEST-2026-12-15.md + B01-LOG（25579 字节，136 行，累积含 A-01/A-02）
- reports/YLJ006-LCPC-B02-TEST-2026-12-15.md + B02-LOG（33426 字节，172 行，
  SHA256 9bbeecad2e06c4226b620942e3e3fbd40021b457a60b25c31826d3bcbb4dab66，
  累积含 A-01/A-02/B-01）
- 未修改代码、场景、物理或玩法；未清理 localStorage；游戏 ZIP 哈希未变。
