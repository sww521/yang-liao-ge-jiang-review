# 报告109 C′ Creator E3 首测失败分析与适配层最小修正

- 任务：YLJ-CPRIME-CREATOR-E3-001（基线 `ad09e4d5bb05443143192826772c1e3496aaf086`）
- 日期：2026-12-21，用户亲测回传自动下载日志
- 结论：**首测 FAIL（A-m5 第1步即失败，B/C 未运行），不通过、不自宣；已按任务书最小修正隔离适配层，待用户用新包重测。**

## 一、原始证据

- 日志归档：`reports/YLJ-MOTION-L1/raw/109-CPRIME-E3-PREP-001-log.txt`
- 1293 字节，SHA256 `f17ceede6a99f68e45c3a37e82729d037e0f13a84956761a11e63e7ef740e4ae`
- payload（EXPORT-SHA256 行之前）1188 字节，独立重算 SHA256 `360ce09ae7590ea246b1392c4a49a4239b63a349f6969e28d5db1837c159b1eb`，与日志内 EXPORT-SHA256 一致，自动下载证据链成立（Blob 同进程读回 ≠ 真实持久化独立读回，仍 UNVERIFIED）。
- 日志仅 6 行：PREP-STANDBY → RUN-BEGIN(prep-A-m5, 140步) → FAIL-SEAL(step=1, sealState=fail-seal-incomplete) → RUN-FAILED → PREP-DONE → EXPORT-SHA256。无 STEP、无 CONTACT、无 RUN-END。

## 二、成立与未成立

成立（真实 Creator 运行证据）：
- 场景打开、STANDBY 未自动运行、按 G 启动队列，符合 H2 前半。
- 物理读回：autoSimulation=false、fixedTimeStep=1/60、maxSubSteps=1、gravity=(0,-9.8,0)。
- 平台注册表真实 collider.uuid 两条（platform-1/2，idSource=collider.uuid）。
- FAIL 后自动导出日志，失败证据完整保留，封存状态如实 fail-seal-incomplete（H8 纪律无违规）。

未成立 / UNVERIFIED：
- Bullet 后端仍 UNVERIFIED（日志明示须项目设置确认，未提供截图核验，H1 未满足）。
- A-m5 第1步失败，M5/M6/Support 三组均未完成真实运行，H3/H4/H5/H6 无证据。
- 650ms、UUID 跨运行、真实持久化独立读回继续 UNVERIFIED；整体 E3 未验证、胜 B 未裁决、120/120 与 M10 CLOSED 保留；玩家可玩内容无新增。

## 三、根因（已定位，非推测）

错误：`TypeError: Cannot read properties of undefined (reading 'x')`，step=1。

`CocosBulletCPrimeAdapter.ts` 两处把出参 API 当返回值用：

```ts
const pv = reg.rb.getLinearVelocity(new Vec3());        // onContact
const v = this.charRb.getLinearVelocity(new Vec3());    // readVelocity
```

Creator 3.8.6 `RigidBody.getLinearVelocity(out)` 是出参写法、无返回值，`v` 为 undefined，读 `v.x` 抛错。仓库既有全部用法均为 `const v = new Vec3(); rb.getLinearVelocity(v);`（FixtureMain/GreyboxMain 等多处实证）。PrepDriver 第1步读真实速度即触发，故无 STEP 行；onContact 处同缺陷会在首次接触时触发，一并修正。

E2 未拦住的原因：Node 假 PhysicsPort 的 readVelocity 返回对象，与真实 cc API 形态不一致；静态检查此前未覆盖该 API 用法。本轮补两项静态检查防回归。

## 四、最小修正（仅隔离适配层，核心三模块零改）

- `CocosBulletCPrimeAdapter.ts` 两处改出参写法。
- `tests/static-check-prep.mjs` 新增 `no-getLinearVelocity-return-value`、`getLinearVelocity-out-param-x2`（23→25 项）。
- 未改 ActionManager/MotionCPrime/SupportContactAdapter、参数、冻结规则、正式工程。

## 五、回归（Node 实跑，原始输出 `reports/YLJ-CPRIME-E3-PREP-001/raw/109-e3fix-e2-raw.txt`，1019 行）

PREP E2 14/14、PREP STATIC 25/25、FIX004 19/19、FIX003 37/37、FIX002 62/62、M5M6 77/77、C′基础 272/272、C′E2 45/45、L1 510/510、Fixture 78/78、Guard Isolation 14/14、Static 58/58，全部 exit=0，无减少。E2 通过 ≠ Creator 实测通过。

## 六、新包与下一步

- 新 ZIP：48320 字节，SHA256 `b4d9ffb376eee212217c1ec0e067e3837d9a3b5d24236470911fa3052e21ac59`，已入仓核对（文本段 `c1c0a800d24436e52a02b7848ebad90d602062fa`、ZIP 入仓 `66b4c6dedb5980b64dc851bf7e7611b0a444ecfd`，远端 blob `ebbf2c4275034cb394167cfc9ca13b50c8c7245a` 与本地 git hash-object 一致、48320 字节逐字节一致，最终 HEAD 以状态同步提交为准）。
- 用户重测：删旧工程文件夹、新文件夹解压新包、导入、打开 CPrimePrep 场景、编辑器预览、STANDBY 按一次 G、等自动下载日志回传；另请在项目设置确认物理引擎=Bullet 并截图（H1）。
- 停等 ChatGPT 独立复审与用户重测；不启动 111 轮、不宣称整体 E3/胜 B。
