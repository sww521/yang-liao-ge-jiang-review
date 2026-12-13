# 羊了个犟 D1 隔离原型（技术设计 D1-PROTOTYPE-07；文档修订 D1-PROTOTYPE-11）

## 当前状态（D1-PROTOTYPE-11 文档修订；D1-PROTOTYPE-10 及更早为历史记录）
- 当前阶段：D1 隔离原型开发阶段；当前技术设计版本：D1-PROTOTYPE-07。
- D1-PROTOTYPE-11 父提交：`f2b0be06812ef8f16bd6234011e01b3f85da0e45`（D1-PROTOTYPE-10 修订完成提交，Review 审查仓库提交，不是游戏源码 Commit）；11 修订完成提交 `e7c51b15ed12e74691df994d6105dc26e492d23f`。正式工程整合未批准。
- 历史提交（仅历史记录，非当前状态）：`05079e6c`、`f839f3adcd2e17361fa733f6e3dd1dab8bb76dfc`、`cc2d81a0e49b56ef78922e324d3dacae9caefe52`、`dc9c16792c17755d2c29c38db2b68a4c93e0ef41`、`c05b7df4`、`2e660d03`、`b7f30503`、`9f68f7dc`、产品基准 `6b5be7c9`。
- Node 90 PASS、0 FAIL 仅为 Node 逻辑测试提交记录，不代表 Creator 验收；Creator 3.8.6、Bullet、Motor、真实羊角色运动均未验证。



- 工程身份：全新独立目录 `~/workspace/yang-liao-ge-jiang-d1-prototype/`，未碰旧沙盒/正式工程/v1.1.4；审查副本同步于 review-repo `reports/d1-prototype/`（同结构，逐文件一致）。
- 目标引擎：Cocos Creator 3.8.6，物理后端 Bullet（首选，待 Creator 实测）。**Creator 真实运行验收尚未完成**：本机无 Creator（无 Linux 版），见 TECHNICAL-STATUS.md。

## 目录结构（唯一正式位置）
- `d1-core.ts`：纯逻辑核心（无 cc 导入），唯一正式存放位置。SHA256 `f05f5879f4ed562a8e70d4c06285f750b6d69d07904ab4879b70a78e94488010`
- `d1-test.mjs`：逻辑测试，相对导入 `./d1-core.ts`，无绝对路径、不依赖未提交文件。
- `creator-adapter/D1CreatorAdapter.ts`：Creator 适配层（未编译未运行，UNVERIFIED）。
- `BRACE-PHYSICS-DESIGN.md`：犟住真实物理接入设计。`evidence/`：测试原始记录。`TECHNICAL-STATUS.md`：已完成/未完成/阻塞。`WINDOWS-CHECKLIST.md`：Windows 最小操作清单。

## 复现测试（从本目录或审查副本目录执行）
```bash
node --version   # 实测 v24.22.1
node d1-test.mjs # 期望 pass=90 fail=0，退出码 0（06 轮重新执行，Node.js v24.22.1）
```
原始终端记录：`evidence/node-test-evidence.txt`（含工作目录、Node 版本、命令、执行时间、PASS/FAIL、退出码）。
历史记录（已过时，非当前状态）：02 轮 pass=42、03 轮 pass=67。当前 90 PASS/0 FAIL 为提交记录中的 Node 测试结果，不代表 Creator 验收。

## 已实现（逻辑层，Node 证据 B 级）
左摇杆+右三按钮、InputTracker 多点/边沿单次/cancel 隔离/blur 全清、状态机、650ms 全局冷却、Q12 8/7.5/7、接触回合账本、爆发耗 100 不返气/扫掠排序去重单步 3 截断延后、禁空中爆发/Burst 跳/二段跳/Recover 爆发、固定步 1/60 补算上限 4、测试注入仅夹具。

## 历史记录：D1-PROTOTYPE-04 四项修复
1. 犟住方向抵抗接入受力：`applyExternalImpulse(ix,iz,joyX,joyY)`（及 step 的 extImpulse 入口）——仅 Brace 状态且摇杆方向与外力反向（cos≤-0.5 候选阈值）时， 被赋予速度 externalVel 按 0.2 候选系数缩放并真实改变位移；错误/垂直/无输入/非 Brace 全额承受。适配层 `applyExternalImpulse` 只是逻辑入口（转交 Core 并打 `[LOGIC]` 日志），**不是真实物理冲量入口**；目前没有任何 Bullet 物理事件调用它，真实物理接入见 BRACE-PHYSICS-DESIGN.md（未验证）。Node 为逻辑模拟，非 Creator 真实受力。
2. 有限空中修正：Airborne 摇杆以 10 m/s² 候选加速度修正，水平速度上限 6 候选；无输入保留起跳惯性，不能瞬间反向；落地回地面 Move 全控制。无二段跳、无空中 Burst。
3. Reset/restart 同步：core.reset 清 acc 累加器、externalVel、pending/账本临时扫掠、速度/状态/位置，保留犟气/Q12/650ms 冷却剩余；适配层 reset/restartLevel 将 prevPos 同步到复位后安全位置并清输入；restartLevel 重新初始化关卡账本/冷却/犟气。
4. 报告统一（04 轮，历史）：当时基准 b7f30503、pass=90，42/67 标历史。

## 历史记录：D1-PROTOTYPE-06 小范围修订（当时状态，非当前状态）
- 当时文档状态统一：当时基准 `c05b7df4`（历史）、阶段 D1 隔离原型开发、90 PASS/0 FAIL（Node.js v24.22.1，06 轮真实重跑见 evidence，旧标签 `04 total` 已修正为 `06 total`），Creator 3.8.6 尚未真实运行验证，Bullet 真实物理尚未验证。
- 犟住四外力时序/四层边界/六验证矩阵：见 `BRACE-PHYSICS-DESIGN.md`。逻辑模拟已实现，适配入口未证明接入真实物理事件。

## 未验证（不得当作已通过）
Creator 3.8.6 运行/场景/截图录屏、Bullet 时序、Motor、Dynamic 木箱真实冲量与真实外力抵抗、sweepCapsule、真实多点触控、微信包体、真机。须用户 Windows Creator 按 WINDOWS-CHECKLIST.md 实测；不手写 .scene/.meta。
