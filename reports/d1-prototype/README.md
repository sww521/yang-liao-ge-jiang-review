# 羊了个犟 D1 隔离原型（D1-PROTOTYPE-02）

- 工程身份：全新独立目录 `~/workspace/yang-liao-ge-jiang-d1-prototype/`，未碰旧沙盒/正式工程/v1.1.4；审查副本同步于 review-repo `reports/d1-prototype/`（同结构）。
- 起始审查基准：`9f68f7dc0de798701ba5bdcd2299bc751131aea4`（审查仓库提交，非游戏源码 commit）；产品基准提交 `6b5be7c9`。
- 目标引擎：Cocos Creator 3.8.6，物理后端 Bullet（首选，待 Creator 实测）。本机无 Creator（无 Linux 版），Creator 阶段环境阻塞，见 TECHNICAL-STATUS.md。

## 目录结构（唯一正式位置）
- `d1-core.ts`：纯逻辑核心（无 cc 导入），唯一正式存放位置。SHA256 `bafd956556b5af6d923c1efebfe6a68c71d3c069eec442fc2ba9fd0ec136ccee`
- `d1-test.mjs`：逻辑测试，相对导入 `./d1-core.ts`，无绝对路径、不依赖未提交文件。
- `creator-adapter/D1CreatorAdapter.ts`：Creator 适配层（未编译未运行，UNVERIFIED）。
- `evidence/`：测试原始记录。`TECHNICAL-STATUS.md`：已完成/未完成/阻塞。

## 复现测试（从本目录或审查副本目录执行）
```bash
node --version   # 实测 v24.22.1
node d1-test.mjs # 期望 pass=42 fail=0，退出码 0
```
原始终端记录：`evidence/node-test-evidence.txt`（含工作目录、Node 版本、命令、PASS/FAIL、退出码，干净副本目录复跑）。

## 已实现（逻辑层，Node 证据 B 级）
左摇杆+右三按钮输入模型、InputTracker 多点触控/边沿单次消费/cancel 隔离/blur 全清、状态机 Idle/Move/Brace/Burst/Airborne/Landing/Recover、650ms 全局冷却统一门控、Q12 递减 8/7.5/7、接触回合账本（同回合一次、脱离重开、爆发 LEDGER_EPISODE 拒绝不占结算位）、爆发满 100 耗 100 不返气/扫掠排序去重单步最多 3 截断延后、犟住方向判定（阈值候选待裁决）/Brace 被顶撞重武装、禁空中爆发/Burst 中跳跃/二段跳/Recover 禁爆发、固定步 1/60 补算上限 4、Reset 保留犟气/Q12/冷却/关卡账本且清速度状态位置输入、重启关卡才初始化账本、测试注入仅夹具门禁。

## 未验证（不得当作已通过）
Creator 3.8.6 运行/场景/截图录屏、Bullet 时序与 PhysicsSystem.step/emitEvents 顺序、Motor、Dynamic 木箱真实冲量、sweepCapsule 真实结果与 distance 排序语义、真实多点触控、微信构建包体、真机。须用户 Windows Creator 建最小场景（羊占位/地面/摇杆/三按钮/Dynamic 木箱/调试标签）挂适配层后实测；不手写 .scene/.meta。
