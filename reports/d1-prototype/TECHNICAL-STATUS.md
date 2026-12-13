# D1 原型技术状态（D1-PROTOTYPE-04）

- 当前基准提交：`b7f3050302e7a2e512de81db0313d1cd21fdc03d`（审查仓库，已推送）；本轮 04 修改本地待批准推送，未推送。
- 当前测试：本轮重新执行 `node d1-test.mjs`（Node v24.22.1）pass=90 fail=0 EXIT=0，原始记录 `evidence/node-test-evidence.txt`。历史：02 轮 pass=42、03 轮 pass=67，非当前状态。
- **Creator 真实运行验收尚未完成。** 本机 Linux 未安装 Cocos Creator 3.8.6（官方无 Linux 版），无法启动/建场景/挂组件/看日志，无真实 Bullet 环境；用户 Windows 环境未被本机操作。Node 测试不代替 Creator 验收。

## 已通过（Node B 级逻辑证据，本轮重跑）
- 既有：路径可复现、Reset 防刷保留犟气/Q12/冷却、重启清账本、650ms 全局冷却、Q12 8/7.5/7、同回合一次、爆发耗 100/去重/截断延后、输入多点/cancel/blur、UI 命中、各状态速度清理、注入仅夹具。
- 04 新增 23 项：犟住正确方向 scale0.2 且位移显著小于错误/垂直/无输入（全额）、非 Brace 不抵抗、外力反向判定翻转、step extImpulse 入口；空中修正有效但限幅（10 步 <2m/s vs 地面 6）、无输入保留惯性、不能瞬间反向、速度上限、落地回 Move；Burst 后/移动中 Reset 清状态 pending 速度位置、acc 残余清除（半步+Reset+半步仍 0 步）、Reset 后立即 Burst 从原点、Reset 保留犟气/Q12/冷却清 externalVel、restart 重初始化账本。

## 逻辑模拟 vs Creator 验证（分开标注）
- 逻辑模拟（已测）：核心状态/账本/冷却、犟住冲量缩放与 externalVel 位移、空中修正、扫掠排序去重、距离接触探针、UI 命中纯函数。
- Creator 已验证：无（零项）。
- 未验证：适配层编译运行、UITransform 锚点、sweepCapsule 签名/distance、Bullet 时序与 Dynamic 受力/真实抵抗、真实多点触控、微信包体/真机。

## 环境阻塞 / 需要什么
用户 Windows Creator 3.8.6 按 WINDOWS-CHECKLIST.md 建隔离工程与最小场景、Bullet 后端、运行预览，回传控制台原始日志、截图/录屏、探针结果、包体数据。J1 夹具口径实施时统一重算，旧表不作实测。
