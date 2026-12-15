# YLJ-006 包外交付报告（最新：RUN-END 修复版）

基线 Commit 7be9a7538fcbcda0319dcef8ab8155ae19e600be，调查报告 cf8d22096d11edfb4b1a309fea1b847262ef5cf1。修复见包内 evidence/FIX-RUN-END.md：新增 runEndLogged 防重标志与 emitRunEnd(reason)，onDisable/onDestroy 共用，每 runId 至多一条 RUN-END 带 reason；input.off 解绑保留。未改 angularFactor=(0,0,0)、visualOnly、实心平台、场景、碰撞体、移动/跳跃/物理、squash，未触碰 YLJ-001/002/003 与 C11/C12，未进 A-3/C-A。
新 ZIP：25551 字节，SHA256 `416a247bf8a3719846192f6aaf03ac08c6ba628dd8856c4bc0ec1ee99c59b703`，20 条目（顶层文件夹内 14 文件 + 6 目录）。
E1 静态自查：打包前与全新解压后 SHA256SUMS 13 文件全 OK EXIT=0，解压目录与工程 diff 干净，场景 JSON 22 对象，包内含 emitRunEnd/onDisable/onDestroy、angularFactor=(0,0,0)、rotation=visualOnly、实心平台。E2 无；E3 修复版 Creator 实测 UNVERIFIED，待用户验证 RUN-END 恰好一条。以下为历史交付记录。

---
# YLJ-006 包外交付报告（最新：目录树修正版）

修正 evidence/PACKAGE-DELIVERY-CHECK.md 目录树遗漏：补列 evidence/FIX-B-A-ANGULAR-FACTOR.md 与 evidence/FIX-ROLL-AND-PLATFORM.md，与 ZIP 内实际 13 文件一致。SHA256SUMS.txt 覆盖除自身外全部 12 文件。未改 GreyboxMain.ts、场景、物理参数及其他游戏逻辑，未触碰 YLJ-001/002/003 与 C11/C12，未实施 A-3/C-A/D-2。
新 ZIP：23693 字节，SHA256 `aebb6f787e43852a84bf43d49167652e2c1d271a32dc7d32c8ad8f50e56e89b7`，19 条目（含顶层文件夹内 13 文件）。
E1 静态自查：打包前与全新解压后 SHA256SUMS 12 文件全 OK EXIT=0，解压目录与工程 diff 干净，包内含 angularFactor=(0,0,0)、rotation=visualOnly、实心平台、RUN-END。E2 无；E3 B-A 版 Creator 实测 UNVERIFIED。以下为历史交付记录。

---
# YLJ-006 包外交付报告（最新：B-A angularFactor 全冻结版）

修复第一步 B-A：GreyboxMain.ts L179 angularFactor (0,1,0)→(0,0,0)，朝向由 visual 独占；BUILD 日志 rotation=visualOnly；指南回归①同步。未改 A 视觉/C squash/D 日志/场景/平台/碰撞/跳跃移动参数，未触碰 YLJ-001/002/003 与 C11/C12，未进 A-3/C-A。详见包内 evidence/FIX-B-A-ANGULAR-FACTOR.md。
源码 SHA256 修改前 e8469e6018456ced6dc9a195cb9b5d7217d0db6abaf05a62e341b3030a3c248a → 修改后 1ab35bd4d41f9c14114dd154d1c9b5de5400c6ad2d5ce9a67e52a9015673393d。
新 ZIP：23603 字节，SHA256 `2c8ddf1ff6aa010e3c8192a665ab24d699472d181dfb84d79b8c0970801fa949`，19 条目（含顶层文件夹内 13 文件）。解压核对含 angularFactor=(0,0,0)、rotation=visualOnly、实心平台、RUN-END。
E1 静态自查：打包前与解压后 SHA256SUMS 12 文件全 OK EXIT=0，解压目录与工程 diff 干净，场景 JSON 22 对象。E2 无；E3 B-A 版 Creator 实测 UNVERIFIED，待用户 Windows 3 轮回归。以下为历史交付记录。

---
# YLJ-006 包外交付报告（最新：翻滚/平台修复版）

基线实测 Commit `51f90f3069ede8bf0ad1f3f03d5d47410df41fcc`，媒体 Commit `db17dc69d8f1f28aefc67b62eecc8734b3dd4dd8`。
修复内容见包内 evidence/FIX-ROLL-AND-PLATFORM.md（angularFactor 冻结 X/Z、Platform 实心台座）。
本轮补 RUN-END（GreyboxMain.onDestroy 输出与 RUN-BEGIN 同一 runId 的 [YLJ006][RUN-END]，指南已补停预览后复制日志）后重新打包；刚体旋转约束与平台几何未改。
新 ZIP：21993 字节，SHA256 `21858a9974de225da65b3588a8efc8dd51c9c77bf789b2532d5e5e1019fd0545`，18 条目（含顶层文件夹内 12 文件）。解压核对含 angularFactor=(0,1,0)、实心平台（solidPedestal top=1.5 bottom=0.0）与 RUN-END。
E1 静态自查：场景 JSON 22 对象校验通过；tsc 仅 cc 模块缺失类预期报错（TS2307×1/TS2339×8，无语法错误）；解压后 SHA256SUMS 11 文件全 OK EXIT=0，与工程目录 diff 干净。
E3 Creator 实测：修复版未实测 UNVERIFIED，待用户 Windows 3 轮回归。以下为历史交付记录。

---
# YLJ-006 ZIP 交付一致性修正——包外交付报告

基准 Commit：62663f24cfa611b306d8224d969d53c1f705f4df（上一轮包外报告提交）
核验对象最终 ZIP Commit：a773d9596ab5eda10e33d57a6f586aa644cb0c31（reports/yang-liao-ge-jiang-level1-greybox.zip 替换提交）

## 版本错位说明（本轮修正）

- 文本提交 23e8e711 先于 ZIP 上传提交 a773d959 完成；审查方在两者之间读取仓库时，ZIP 仍为上一版（SHA256 a88dfa11a0e204791cba9b732fc7893e3402344e517328750699292b638c3c10、19366 字节、17 条目），与本报告新值不一致，系提交时序错位，非 ZIP 内容错误。
- 本报告数值以最终 ZIP Commit a773d959 的文件为唯一核验对象重新计算：SHA256 69dcb5c69a77e219b2db0ecd13243b0cb07c78d7299047566422d75d7d0401a8、19445 字节、17 条目。此为 ZIP 文件 SHA256，非 Git Blob SHA。

## ZIP 实际值（直接写明）

- 文件：yang-liao-ge-jiang-level1-greybox.zip
- SHA256：69dcb5c69a77e219b2db0ecd13243b0cb07c78d7299047566422d75d7d0401a8
- 字节数：19445
- 条目数：17（11 个文件 + 6 个目录条目）
- Review 仓库位置：reports/yang-liao-ge-jiang-level1-greybox.zip
- 工程副本：reports/level1-greybox/
- 本报告为包外报告，不在 ZIP 内；ZIP 内含 evidence/PACKAGE-DELIVERY-CHECK.md。

## 一致性修正

- 决定：evidence/PACKAGE-DELIVERY-CHECK.md 放入 ZIP 内，已重新打包并确认确实存在（解压后 test -f 通过）。
- 工程目录、ZIP 内部目录、SHA256SUMS.txt 三者统一：清单列 10 个文件（不含 SHA256SUMS.txt 自身），每个文件均真实存在于 ZIP 内，校验值正确。
- ZIP 内部目录树见包内 evidence/PACKAGE-DELIVERY-CHECK.md，与实际 unzip -l 一致。

## 完整性检查（E1 静态，非 Creator 实测）

- 打包前：工程目录内 sha256sum -c SHA256SUMS.txt，10 文件全部 OK，EXIT=0。
- 打包后：全新目录解压 ZIP，sha256sum -c SHA256SUMS.txt，10 文件全部 OK，EXIT=0。
- 本轮复核（2026-12-14）：Review 副本 ZIP 与本地 ZIP cmp IDENTICAL，SHA256/字节数与上表一致；解压后 evidence/PACKAGE-DELIVERY-CHECK.md 存在，SHA256SUMS.txt 10 文件逐文件校验全部 OK EXIT=0；ZIP 解压目录与工程目录 diff 干净，工程目录与 Review 副本 reports/level1-greybox/ diff 干净。
- 本地目录核验不冒充 Creator 3.8.6 实测：打开/导入/预览/运行仍全部 UNVERIFIED（E3 无），E2 无。
- 正式羊模型/骨骼动画仍缺失，未伪造通过。

## 边界

- 仅修改 YLJ-006 交付文件与报告（evidence/PACKAGE-DELIVERY-CHECK.md、SHA256SUMS.txt、重新打包 ZIP、本包外报告）。
- 未修改 YLJ-001/002/003、冻结 C11/C12、正式工程；未开始第二阶段；未改游戏运行逻辑。

## 最终 SHA256 独立复核（2026-12-14，本轮）

- 核验对象：reports/yang-liao-ge-jiang-level1-greybox.zip，ZIP 所在提交 a773d9596ab5eda10e33d57a6f586aa644cb0c31；main 分支同一文件一并复核。
- 方法：本地文件直接 sha256sum；仓库文件经 GitHub API get_file_contents（ref=a773d959 与 ref=main 各一次）取回二进制、Base64 解码后计算 SHA256。Git Blob SHA 为 227f3c13e63e640489ff24753f7877600709c6bc，与 ZIP 文件 SHA256 不同，未混用。
- 结果：本地 ZIP、仓库 a773d959 ZIP、仓库 main ZIP 三者逐字节相同（cmp IDENTICAL、差异字节 0），均为 19445 字节、17 条目，SHA256 均为 69dcb5c69a77e219b2db0ecd13243b0cb07c78d7299047566422d75d7d0401a8。
- 审查方给出的 c50f61c19da8c5406c8f6cd106d08a1ccc9dbe05a0d1ebdc403e1632aadcfa55 在本地文件与仓库二进制上均未能复现；字节数 19445 与条目数 17 与实测一致。最终交付值以本节实算为准：69dcb5c69a77e219b2db0ecd13243b0cb07c78d7299047566422d75d7d0401a8。
- 本轮仅修改本包外报告，未重新打包，未修改游戏代码与工程范围；Creator 实测状态不变（E3 无、UNVERIFIED）。

## 2026-12-15 ZIP 一致性复核（Commit 925fb664）
- 经 GitHub API get_file_contents 按 ref=925fb66478b2a48838d28f1ddcbccaa59b38d117 取回 reports/yang-liao-ge-jiang-level1-greybox.zip 二进制，独立计算：25551 字节，SHA256 416a247bf8a3719846192f6aaf03ac08c6ba628dd8856c4bc0ec1ee99c59b703，与本地 ZIP 及本报告声明完全一致；Git Blob SHA 33450ae897c9853d83e54e64a0853ca820688fdc。
- 审查方所报 25977 字节 / 5430dc26… 未能在该 Commit 复现，疑为读取时序或缓存差异；以 API 按完整 Commit 取回的二进制为准。
- 全新目录解压：20 条目（14 文件+6 目录），SHA256SUMS.txt 13 项全 OK EXIT=0，解压目录与工程目录 diff 干净。未改工程，未宣称 Creator 实测通过。

## 2026-12-15 存储探针版（YLJ006-LOCALSTORAGE-PROBE-01，未推送）
- 仅 GreyboxMain.ts 新增独立诊断段 storageProbe()（sys.localStorage、独立键 YLJ006_STORAGE_PROBE、先读后写、异常隔离）+ evidence/STORAGE-PROBE.md + 指南两轮步骤 + 目录树补列；未接入 emitRunEnd，未改 B-A/场景/物理/RUN-BEGIN/RUN-END。
- 新 ZIP：28745 字节，SHA256 f2731695612937559dedb12546be60fd3743cf2c291b3a05805415ef1e5fcd04，21 条目（15 文件+6 目录，顶层文件夹）。GreyboxMain.ts SHA256 5da62d9dca5b9bdcf39a74082723a1f29cdbcc1032a57e1371a26c6565d165b3。
- E1 自查：打包前与全新解压后 SHA256SUMS 14 文件全 OK EXIT=0，解压与工程 diff 干净，场景 JSON 22 对象，包内含五种 [STORAGE-PROBE] 日志与 angularFactor=(0,0,0)/rotation=visualOnly/实心平台。Review 副本 diff/cmp IDENTICAL。
- E3：探针版未实测 UNVERIFIED，待用户 Creator 两轮验证；不宣称存储可用或 RUN-END 通过。

## 2026-12-15 RUN-END 方案 B 版（YLJ006-RUN-END-PROBE-02B，未推送）
- 仅 GreyboxMain.ts 诊断段：emitRunEnd 内同步写独立键 YLJ006_RUN_END_RECORD（JSON：marker/runId/reason/endedAt，第一次回调优先不覆盖，CALLBACK_ENTER/SKIP_DUPLICATE/WRITE_SUCCESS/WRITE_FAILED），onLoad 先读上一轮记录并清理（READ_SUCCESS/EMPTY/FAILED，cleaned 如实报告）再 RUN-BEGIN；异常隔离，保留原 RUN-END 输出与存储探针。新增 evidence/RUN-END-PROBE-02B.md（含完整 diff）+ 指南第 10 步两轮测试 + 目录树补列。未改 B-A/场景/物理/RUN-BEGIN/runId/六条 input.off，未触碰 YLJ-001/002/003、C11、C12、D1。
- GreyboxMain.ts SHA256 修改前 5da62d9dca5b9bdcf39a74082723a1f29cdbcc1032a57e1371a26c6565d165b3 → 修改后 50282f4100611e1fdeca2ed76a4181a4c7e06980b84375004f6acd41ea94a675。
- 新 ZIP：33926 字节，SHA256 2ac6f8eb5fbfdbf47938c0db984a16eb19d97a4699dfba933d9dd44eece97ccb，22 条目（16 文件+6 目录，顶层文件夹）。
- E1 自查：打包前与全新解压后 SHA256SUMS 15 文件全 OK EXIT=0，解压与工程 diff 干净，场景 JSON 22 对象，七种 [RUN-END-PROBE] 日志齐全，angularFactor=(0,0,0)/rotation=visualOnly/实心平台/input.off 六条均在。Review 副本 diff/cmp IDENTICAL。
- E3：本版未实测 UNVERIFIED，RUN-END 继续 UNVERIFIED；待 ChatGPT 静态审查后用户 Creator 两轮验证，不宣称修复完成。

## 2026-12-15 LCPC 版（YLJ006-LCPC-IMPLEMENT-01，Commit 11bff99）
- LCPC 核心代码静态审查通过；本轮仅修订交付文档（实施报告状态、PACKAGE-DELIVERY-CHECK E2/E3 表述、本包外记录），未修改任何 TypeScript、场景、Prefab、模型、物理参数或玩法代码。
- E2：node test-lcpc.js mock 逻辑测试 ALL PASS exit=0；E2 不等于 Creator 实测，E3（Creator 导入/预览/A/B 各 2 轮）仍未验证，RUN-END 继续 UNVERIFIED。
- 本次 ZIP：50697 字节，SHA256 7a7d639af0e67cb4e5e10fc4ee3b06f8ceb53ecff7922a23ab891d04c1440f4d，31 条目（顶层文件夹），Git Blob SHA 4d3b0d9e1558f4bf335fd4aef544e3e4653db557。
- 解压复核：SHA256SUMS 24/24 全部通过，解压目录与交付工程 diff IDENTICAL。

## 2026-12-15 DIAG07 阶段二版（YLJ006-DIAG07-IMPLEMENT-01，未推送）
- 仅新增 StopPathProbeTarget/Controller 两脚本、StopPathProbe 场景、evidence/DIAG07-IMPLEMENT.md、DIAG07-TEST-GUIDE.md，SHA256SUMS 重生成 32 文件；未改 GreyboxMain/现有场景/Prefab/模型/物理/玩法。
- E2：node test-diag07.js ALL PASS exit=0；E2 不等于 Creator 实测，E3 未验证，RUN-END 继续 UNVERIFIED。
- 本次 ZIP：67627 字节，SHA256 6a62df4153c13ab5da043bfec7dc45183acd47a555de73fdbdddbf93e64c5b20，39 条目（顶层文件夹），Git Blob SHA 37ce37666ba3972d6564295fff8e850ab0c52cdc。
- 解压复核：SHA256SUMS 32/32 全部通过，解压目录与交付工程 diff IDENTICAL。

## 2026-12-15 DIAG07 交付修订版（DELIVERY-REVISION-01，基线 Commit 567b0482）
- 补交 evidence/test-diag07.js 完整源文件与 evidence/DIAG07-E2-TEST-LOG.txt 实际运行日志（node test-diag07.js，15 组 PASS，ALL PASS，exit=0）；指南增加 Probe05 有效性检查（安装启用、probe:load、probe-log.jsonl 写入、S1/S2 每轮 scene:preview-stop）；READBACK-JUDGE 说明改为存储缺失不等于未观测到 CALLBACK_ENTER，须结合 Console 判断。
- 本次 ZIP：78991 字节，SHA256 817e6e23e514c4776032afdf4e51a39f39ce0f55d72140f179627edb18501d8b，41 条目（顶层文件夹），Git Blob SHA 787bfe58712bf38192443aa3d0021dc9f66a2679。本修订推送后的最终 Commit 以仓库 HEAD 为准。
- 解压复核：SHA256SUMS 34/34 全部通过，解压目录与交付工程 diff IDENTICAL。E3 未实测，RUN-END 继续 UNVERIFIED。

## 2026-12-15 DIAG07 交付修订版02（DELIVERY-REVISION-02，基线 Commit 2f524074）
- 修正实施报告最终 Commit 与 StopPathProbeController.ts SHA256（7b0a6e17…，与 SHA256SUMS 一致），删除过期白名单说明，如实列明修订修改文件；增加只读索引容量预检（按 4 输出 INDEX_CAPACITY history/capacity/remaining/canStartS1S2Pair，S1 前 remaining≥2 才可开始，S2 remaining=1 使用最后位置），指南同步，E2 增容量边界断言至 16 组 ALL PASS exit=0。
- 本次 ZIP：80395 字节，SHA256 7ce887dc076cb70caf2278d246e0228638dd96f72f11f201d5b1dd85ac62d0e6，41 条目（顶层文件夹），Git Blob SHA d3ec370b4b4aa8601f1a7eb5c9fa0f3cd0110187。本修订推送后的最终 Commit 以仓库 HEAD 为准。
- 解压复核：SHA256SUMS 34/34 全部通过，解压目录与交付工程 diff IDENTICAL。E3 未实测，RUN-END 继续 UNVERIFIED。

## 2026-12-15 DIAG07 交付最终元数据版（DELIVERY-FINAL-01，基线 Commit 6ab38875）
- 仅修正包外元数据：实施报告最终 Commit 更新为 6ab38875、StopPathProbeController.ts SHA256 重新计算为 7b0a6e178aa714f22831b8ed28dc982eca57ee5d7059d4be323c4efa01f4a8ea（与 SHA256SUMS.txt 一致）、容量预检口径明确为操作前置门槛（arm() 在 remaining=1 时仍允许武装，代码未强制区分 S1/S2）；未改代码、场景或工程内任何文件，未执行 Creator 实测。
- 经复核 ZIP 内容未再变化，最新值即 6ab38875 实际 ZIP：80395 字节，SHA256 7ce887dc076cb70caf2278d246e0228638dd96f72f11f201d5b1dd85ac62d0e6，41 条目（顶层文件夹），Git Blob SHA d3ec370b4b4aa8601f1a7eb5c9fa0f3cd0110187。旧版本记录保留为历史，不混用。本修订推送后的最终 Commit 以仓库 HEAD 为准。
- 解压复核：SHA256SUMS 34/34 全部通过，解压目录与交付工程 diff IDENTICAL；E2 node evidence/test-diag07.js ALL PASS exit=0。E3 未实测，RUN-END 继续 UNVERIFIED。

## 2026-12-15 DIAG07 元数据最终版（METADATA-FINAL-02，基准 Commit 1f8e6400）
- DIAG07 当前代码及交付包对应的 Commit：`1f8e6400`。本次修改属于包外报告的元数据修订，不改变代码及 ZIP 内容；本次文档修订完成后产生的新 Commit，只作为本次报告修订记录，不得与代码交付基线混淆。
- ZIP 保留不变，未重新打包：80395 字节，SHA256 7ce887dc076cb70caf2278d246e0228638dd96f72f11f201d5b1dd85ac62d0e6，41 条目，Git Blob SHA d3ec370b4b4aa8601f1a7eb5c9fa0f3cd0110187。
- StopPathProbeController.ts SHA256 保留：7b0a6e178aa714f22831b8ed28dc982eca57ee5d7059d4be323c4efa01f4a8ea。
- 容量预检：S1 开始前必须通过只读预检，确认至少剩余两个索引位置；S1 完成后剩余一个位置，S2 可以使用最后一个位置；当前 arm() 在 remaining=1 时仍允许武装；容量预检是操作前置门槛，不得宣称代码内部已强制阻止 S1。
- E2 测试结果为 16 组 ALL PASS、exit=0；E2 不等于 Creator 实测。E3 Creator 3.8.6 实测尚未执行，RUN-END 仍为 UNVERIFIED。
- 本轮只修改两份包外报告；代码、SHA256SUMS、ZIP 均未改变；未执行 Creator 测试。
