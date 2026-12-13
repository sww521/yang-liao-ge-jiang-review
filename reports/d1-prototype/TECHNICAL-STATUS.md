# D1 原型技术状态（D1-PROTOTYPE-03）

## 环境确认（阶段 C 前置）
- 本机（Linux VM）未安装 Cocos Creator 3.8.6，官方无 Linux 版编辑器；无法启动 Creator、建场景、挂组件、看运行日志，无真实 Bullet 运行环境。用户 Windows 环境未被本机操作过。
- 结论：阶段 D（最小场景）/E（真实物理验证）环境阻塞；阶段 A/B 完成，阶段 C 适配代码完成但未编译未运行。

## 已通过（真实可复现证据）
- 阶段 A 路径可复现：`d1-test.mjs` 相对导入 `./d1-core.ts`，干净副本目录复跑 pass=42 fail=0 EXIT=0，原始记录 `evidence/node-test-evidence.txt`。
- 阶段 B 关键规则：Reset 保留犟气/Q12/冷却且防刷、重启清账本、650ms 全局跨目标冷却、Q12 8/7.5/7、同回合一次/脱离重开、爆发耗 100 不返/99 拒绝/去重/排序/单步 3 截断/账本拒绝不占位、犟住方向/Brace 被顶撞重武装/Recover 持续电平进入、禁空中爆发/Burst 跳/二段跳、InputTracker 多点/cancel 隔离/blur 全清无残留/边沿单次消费、注入仅夹具。

## 未验证
- creator-adapter/D1CreatorAdapter.ts：未编译、未在 Creator 运行；sweepCapsule 签名与 distance 语义、PhysicsSystem 步进/回调时序、UI 命中测试、EVENT_HIDE 失焦行为均待编辑器探针。
- Bullet 后端、Motor、Dynamic 木箱冲量、真实碰撞回调、真实多点触控、微信包体/性能、真机：全部 UNVERIFIED。
- sweepStep 仅逻辑排序去重，非 PhysicsSystem.sweepCapsule 验证。

## 环境阻塞 / 需要什么
- 需要：用户 Windows 上 Cocos Creator 3.8.6 新建隔离工程，导入 d1-core.ts 与适配层，编辑器内建最小场景（羊占位、地面、左摇杆、右跳/爆发/犟住按钮、Dynamic 木箱、犟气/状态调试标签），Bullet 后端，运行预览。
- 需回传证据：Creator 控制台原始日志、截图/录屏、物理时序探针结果、sweepCapsule 原始结果、包体构建数据。
- J1 夹具重力/摩擦口径实施时统一重算，旧表不作实测。

## 未完成
- 最小可操作场景、真实物理验证（阶段 D/E）、性能与包体测量、正式美术与完整第一关（本轮不做）。

## D1-PROTOTYPE-03
- 已通过（Node B 级）：UI 命中（按钮优先/摇杆区域/none）、一控件一触点、cancel 隔离、失焦全清、各状态速度清理、advance 边沿只首步、扫掠延后 pending/截断回滚/下一步结算/去重/爆发结束丢弃/非 Burst 不结算。pass=67 fail=0 EXIT=0，中途真实失败 1 项（起跳水平速度）已修核心复跑全过。
- 未验证：适配层未编译未运行；UITransform 锚点口径、sweepCapsule 签名/distance 语义、Bullet、真实多点触控、微信/真机全部 UNVERIFIED/BLOCKED（本机无 Creator）。
- Windows 操作清单：WINDOWS-CHECKLIST.md。
