# D1 原型技术状态（第三轮 Creator 实测后同步，2026-12-14）
## 已通过（Creator 3.8.6+Bullet 真实实测，隔离场景）
A平地/斜坡Motor、B五情形脚本外力抵抗、C 2/8kg Dynamic木箱、D Kinematic承载、E Burst Sweep五薄目标deferred、13项Collider回读、固定步统计。证据 creator-physics-test/evidence/ROUND-3-ACCEPTANCE.md。
## 仍未验证
真实游戏场景完整物理、敌人碰撞及方案、Bullet求解中犟住抵抗真实碰撞冲量、真实UI多点触控、微信包体真机、水闸机关检查点联动、完整第一关灰盒。A—E通过不等于D1全部完成。

---
# D1 原型技术状态（技术设计 D1-PROTOTYPE-07；文档修订 D1-PROTOTYPE-11）

## 当前状态（D1-PROTOTYPE-11 文档修订；D1-PROTOTYPE-10 及更早为历史记录）
- 当前阶段：D1 隔离原型开发阶段；当前技术设计版本：D1-PROTOTYPE-07。
- D1-PROTOTYPE-11 父提交：`f2b0be06812ef8f16bd6234011e01b3f85da0e45`（D1-PROTOTYPE-10 修订完成提交，Review 审查仓库提交，不是游戏源码 Commit）；11 修订完成提交 `e7c51b15ed12e74691df994d6105dc26e492d23f`。正式工程整合未批准。
- 历史提交（仅历史记录，非当前状态）：`05079e6c`、`f839f3adcd2e17361fa733f6e3dd1dab8bb76dfc`、`cc2d81a0e49b56ef78922e324d3dacae9caefe52`、`dc9c16792c17755d2c29c38db2b68a4c93e0ef41`、`c05b7df4`、`2e660d03`、`b7f30503`、`9f68f7dc`、产品基准 `6b5be7c9`。
- Node 90 PASS、0 FAIL 仅为 Node 逻辑测试提交记录，不代表 Creator 验收；（历史口径）当时Creator/Bullet/Motor未验证，已被第三轮实测取代。



- 当前测试：06 轮重新执行 `node d1-test.mjs`（Node.js v24.22.1）90 PASS、0 FAIL、EXIT=0，原始记录 `evidence/node-test-evidence.txt`；该结果为提交记录中的 Node 测试结果，不代表 Creator 验收。历史（已过时）：02 轮 pass=42、03 轮 pass=67。
- **（历史）Creator 真实运行验收当时尚未完成，已于第三轮完成A—E。** 本机 Linux 未安装 Cocos Creator 3.8.6（官方无 Linux 版），无法启动/建场景/挂组件/看日志，无真实 Bullet 环境；用户 Windows 环境未被本机操作。Node 测试不代替 Creator 验收。

## 已通过（Node B 级逻辑证据，06 轮重跑）
- 既有：路径可复现、Reset 防刷保留犟气/Q12/冷却、重启清账本、650ms 全局冷却、Q12 8/7.5/7、同回合一次、爆发耗 100/去重/截断延后、输入多点/cancel/blur、UI 命中、各状态速度清理、注入仅夹具。
- 04 新增 23 项：犟住正确方向 scale0.2 且位移显著小于错误/垂直/无输入（全额）、非 Brace 不抵抗、外力反向判定翻转、step extImpulse 入口；空中修正有效但限幅（10 步 <2m/s vs 地面 6）、无输入保留惯性、不能瞬间反向、速度上限、落地回 Move；Burst 后/移动中 Reset 清状态 pending 速度位置、acc 残余清除（半步+Reset+半步仍 0 步）、Reset 后立即 Burst 从原点、Reset 保留犟气/Q12/冷却清 externalVel、restart 重初始化账本。

## 逻辑模拟 vs Creator 验证（分开标注）
- 逻辑模拟（已测）：核心状态/账本/冷却、犟住冲量缩放与 externalVel 位移、空中修正、扫掠排序去重、距离接触探针、UI 命中纯函数。
- Creator 已验证：当时为无（历史，已被第三轮A—E实测取代，见文首）。
- 第三轮已验证（仅D1隔离测试夹具，不代表正式游戏场景）：sweepCapsule检测、固定步进时序、Dynamic木箱碰撞、Kinematic承载、脚本外力抵抗。
- 仍未验证：适配层正式场景编译运行、UITransform 锚点、Bullet求解中犟住抵抗真实碰撞冲量、真实游戏场景、真实多点触控、微信包体/真机。

## 环境阻塞 / 需要什么（历史，第三轮实测已完成）
（历史记录：当时需要用户 Windows Creator 3.8.6 建隔离工程运行预览回传日志；第三轮已于2026-12-14完成A—E全PASS，不再要求该实测。）J1 夹具口径实施时统一重算，旧表不作实测。

## 历史记录：D1-PROTOTYPE-06（当时状态，非当前状态）
- 当时文档状态统一至当时基准 `c05b7df4`（历史）；evidence 旧标签 `04 total` 已修正，06 轮真实重跑 90 PASS/0 FAIL（Node.js v24.22.1）。Creator 3.8.6 尚未真实运行验证，Bullet 真实物理尚未验证。
- 犟住四外力时序、四层边界、六验证矩阵见 `BRACE-PHYSICS-DESIGN.md`；`onCollisionEnter` 不是冲量前拦截点。
