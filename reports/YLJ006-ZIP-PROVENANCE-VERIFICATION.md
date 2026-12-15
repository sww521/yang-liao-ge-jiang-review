# YLJ-006 ZIP 工程包归属核验报告

状态：只读核验完成，未推送（推送 Commit 以仓库 main HEAD 为准）；未修改任何代码、场景、ZIP 或历史证据，未启动 Creator。

## 1. 核验对象及来源

- 本地工程包：`~/workspace/yang-liao-ge-jiang-level1-greybox.zip`
- 本地工程目录：`~/workspace/yang-liao-ge-jiang-level1-greybox/`（YLJ-006 第一关隔离灰盒）
- Review 仓库副本：`reports/yang-liao-ge-jiang-level1-greybox.zip`（仓库 `sww521/yang-liao-ge-jiang-review`，基线 Commit `e6ebe592`）
- 报告此前记录：80395 字节、SHA256 `7ce887dc076cb70caf2278d246e0228638dd96f72f11f201d5b1dd85ac62d0e6`、41 条目。

## 2. 原始核验命令及输出

命令：

```bash
ls -l ~/workspace/yang-liao-ge-jiang-level1-greybox.zip \
  ~/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/yang-liao-ge-jiang-level1-greybox.zip
sha256sum ~/workspace/yang-liao-ge-jiang-level1-greybox.zip \
  ~/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/yang-liao-ge-jiang-level1-greybox.zip
cmp ~/workspace/yang-liao-ge-jiang-level1-greybox.zip \
  ~/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/yang-liao-ge-jiang-level1-greybox.zip && echo CMP-IDENTICAL
```

原始输出：

```text
-rw-rw---- 1 root nogroup 80395 Dec 15 13:33 .../review-repo/reports/yang-liao-ge-jiang-level1-greybox.zip
-rw-rw---- 1 root nogroup 80395 Dec 15 13:32 /home/hatch/workspace/yang-liao-ge-jiang-level1-greybox.zip
7ce887dc076cb70caf2278d246e0228638dd96f72f11f201d5b1dd85ac62d0e6  /home/hatch/workspace/yang-liao-ge-jiang-level1-greybox.zip
7ce887dc076cb70caf2278d246e0228638dd96f72f11f201d5b1dd85ac62d0e6  .../review-repo/reports/yang-liao-ge-jiang-level1-greybox.zip
CMP-IDENTICAL
```

结论：本地包与 Review 副本逐字节相同，大小与 SHA256 与报告记录一致。（E1 静态核验）

## 3. ZIP 内部清单核对

命令 `unzip -l` 输出摘要：41 条目（含目录条目），解压总长 261352 字节，顶层目录 `yang-liao-ge-jiang-level1-greybox/`。关键内容：

- `assets/scripts/GreyboxMain.ts`（31657 字节）及 meta
- `assets/scenes/Level1RingIsland.scene`（12523 字节）及 meta
- LCPC 脚本与场景（LifecycleProbeTarget/Controller、LifecycleProbe.scene）
- DIAG07 脚本与场景（StopPathProbeTarget/Controller、StopPathProbe.scene）
- `evidence/` 下 STAGE1/FIX/DIAG06/LCPC/DIAG07 报告、test-diag07.js、DIAG07-E2-TEST-LOG.txt
- `package.json`、`README.md`、`WINDOWS-OPEN-GUIDE.md`、`SHA256SUMS.txt`、`LCPC-TEST-GUIDE.md`、`DIAG07-TEST-GUIDE.md`

进一步核验（全新解压到 /tmp 后执行）：

```bash
sha256sum -c SHA256SUMS.txt        # 全部 OK（尾行示例 evidence/test-diag07.js: OK / package.json: OK / settings/README.md: OK）
sha256sum assets/scripts/GreyboxMain.ts
# a8e245929d492b01a4a21b7615210962a496b6fb2f6352cfab582cde39361c6b（与本地工程目录同文件一致）
diff -rq . ~/workspace/yang-liao-ge-jiang-level1-greybox/   # DIFF-IDENTICAL
cat package.json
# {"creator":{"version":"3.8.6"},"description":"YLJ-006 Level1 ring-island greybox stage1: ...","name":"yang-liao-ge-jiang-level1-greybox","version":"0.1.0"}
```

结论：包内 `package.json` 明示 YLJ-006、Creator 3.8.6；解压内容与本地 YLJ-006 工程目录逐文件一致；确属 YLJ-006 当前灰盒工程包。（E1）

## 4. 与 DIAG07 阶段二交付包的关系

同一文件、同一版本，不是两份内容相同但来源不同的包：

- DIAG07 阶段二交付即以该 ZIP 为载体（在 YLJ-006 工程内新增 StopPathProbe 脚本/场景/evidence 后整包交付），交付记录见 `reports/YLJ006-DIAG07-IMPLEMENT-01.md` 与 `reports/YLJ006-PACKAGE-DELIVERY-OUTER.md`，两处均记录 80395 字节、SHA256 `7ce887dc…`、41 条目、Git Blob SHA `d3ec370b4b4aa8601f1a7eb5c9fa0f3cd0110187`。
- 本次实算 SHA256 与交付记录一致；包内含 DIAG07 脚本、场景、测试指南与 E2 日志，时间戳为 2026-12-15 13:19–13:32（UTC），与 DIAG07 交付时序吻合。
- 此后 S1/S2/R1 实测、静态审查、玩法方案与纲要对齐均未再改工程，ZIP 未重新打包，故当前包仍为 DIAG07 阶段二交付版，同时也是 YLJ-006 当前工程包。

## 5. 证据等级与未核实项

| 结论 | 证据等级 |
|---|---|
| 本地包与 Review 副本逐字节相同，大小/SHA 与记录一致 | E1（命令实算） |
| 包内为 YLJ-006 工程（package.json、GreyboxMain 哈希、与工程目录 diff 一致） | E1 |
| 与 DIAG07 阶段二交付包为同一文件同一版本 | E1（哈希与交付记录一致 + 包内内容） |
| 远端仓库当前 HEAD 上该 ZIP 的 Blob 与本地一致 | 本次以本地 Review 副本核验；远端取回核对曾于交付时完成（Blob `d3ec370b…`），本次未重新拉取远端，如需可补做 |

未核实：无本地原始文件缺失问题；历史更早版本 ZIP 未逐一留存比对，不在本任务范围。

RUN-END 继续 UNVERIFIED。本报告不授权任何工程实施或 Creator 实测，提交后暂停等待 ChatGPT 审查。
