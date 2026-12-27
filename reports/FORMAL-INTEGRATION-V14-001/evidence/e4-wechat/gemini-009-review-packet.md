你是独立复审参谋。以下先是老登任务书原文全文，然后是阿九009施工证据。请逐项核对任务书A、B、三、四、五、六每一条是否满足，指出任何缺口、假证据、范围越界或计数错误，给出PASS/FAIL结论与理由。不要只看摘要，要对着证据挑毛病。

===== 任务书原文全文 =====
YLJ-FORMAL-INTEGRATION-V14-E4-WECHAT-009

008最终证据闭环残余缺口一次性补正任务书 V1.0

执行者：阿九
独立复审：ChatGPT
最终决策人：用户

一、基线与目标

基线HEAD："2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2"

只补齐008独立复审发现的两个问题：

1. 真正验证删除对象不可读取时的异常分支。
2. 持久归档008最终SHA核验及负向测试结果。

不得重做008已经通过的A项及删除对象正向核验。

二、必须完成的整体整改

A. 删除对象不可读分支真实负向测试

- 保留现有origBlob与基线对象身份比较逻辑。
- 新增测试专用故障注入：保持origBlob身份与基线一致，在cat-file读取阶段模拟对象不可读。
- 必须实际进入"deleted origBlob object unreadable"错误分支。
- 必须以exit=1退出。
- 归档完整命令、工作目录、Node版本、输出、退出码。
- 原有缺失origBlob、错误origBlob、错误大小三个负向测试继续保留。
- 四种异常分别验证，不得以同一种身份不匹配错误冒充四种异常均已覆盖。

B. 最终SHA核验结果持久归档

- 将008最终SHA清单核验的完整输出、命令、工作目录、Node版本、退出码持久归档。
- 将三个008清单负向注入的完整输出及退出码持久归档。
- 更新统一门禁，使最终核验结果确实进入归档文件，而不只是终端stdout。
- 正确处理日志、变更清单和SHA清单的生成顺序，避免自引用哈希。
- 最终清单必须覆盖本轮所有应覆盖文件，自引用排除规则保持原样。
- 提交后核对实际最终HEAD的文件差异与最终清单一致。

三、回归保护

必须保持：

- 输入事件链12/12。
- 生产行为15/15。
- LOG12/12。
- E2 57/57。
- 007最终HEAD核验26/26/25/1。
- 006删除对象正向核验4/4。
- 006历史SHA核验43/43/42/1。
- v7、v8、v9包哈希不变。
- 生产代码零修改。
- topHit:null继续关闭，OPEN-14继续未启用。

四、交付物

1. 修改后的核验器及测试脚本。
2. 不可读对象分支的独立负向日志。
3. 四类删除对象负向测试完整日志。
4. 最终SHA核验完整持久日志。
5. 三类008清单负向注入完整日志。
6. 更新后的统一门禁日志。
7. 更新后的10号报告。
8. 更新后的CURRENT-STATUS.md。
9. 最终HEAD和完整变更清单、SHA清单。

五、范围与禁止事项

仅允许修改V14隔离工程的"evidence/e4-wechat/"核验脚本、日志、10号报告和CURRENT-STATUS.md。

不得修改生产代码、正式工程、场景、Prefab、美术资源、玩法参数；不得合并、发布或提交微信审核；不得开启topHit:null或启用OPEN-14。

六、验收与停止条件

- 不可读对象注入必须命中真正的对象读取失败分支并exit=1。
- 其他三类删除对象负向注入分别exit=1。
- 最终SHA核验及负向注入结果全部持久归档。
- 所有回归数值保持不变。
- 最终HEAD、差异清单、SHA清单一致。
- CURRENT-STATUS与10号报告同步。

预计轮次：阿九一轮整体施工，ChatGPT一轮独立复审。

全部达标立即停止，不追加非实质性优化。阿九不得自宣通过，交付后等待ChatGPT独立复审及用户下一步授权。

===== 差异清单 =====
 CURRENT-STATUS.md                                  |   1 +
 ...223\215\344\275\234\350\257\264\346\230\216.md" |   7 +
 .../e4-wechat/009-changed-files-sha256.txt         |  24 ++
 .../evidence/e4-wechat/009-changed-list.txt        |  23 ++
 .../evidence/e4-wechat/009-deleted-injection.log   |  30 +++
 .../e4-wechat/009-deleted-objects-verify.log       |  11 +
 .../evidence/e4-wechat/009-deleted-unreadable.log  |  11 +
 .../evidence/e4-wechat/009-e2.log                  |  61 +++++
 .../e4-wechat/009-final-head-008-sha-verify.log    |   9 +
 .../evidence/e4-wechat/009-input-event-chain.log   |  21 ++
 .../evidence/e4-wechat/009-isolation.log           |   8 +
 .../evidence/e4-wechat/009-log-export.log          |  16 ++
 .../e4-wechat/009-manifest008-injection.log        |  15 ++
 .../evidence/e4-wechat/009-negative-injection.log  |   4 +
 .../evidence/e4-wechat/009-old-behavior.log        |  17 ++
 .../e4-wechat/009-production-diagnostic.log        |  19 ++
 .../evidence/e4-wechat/009-red-baseline.log        |   6 +
 .../evidence/e4-wechat/009-sha-verify.log          |  11 +
 .../evidence/e4-wechat/009-taskbook-verbatim.md    |  85 +++++++
 .../evidence/e4-wechat/009-unified-gate.log        | 169 ++++++++++++++
 .../evidence/e4-wechat/make-sha-manifest.mjs       |   6 +-
 .../evidence/e4-wechat/run-009-gate.mjs            | 249 +++++++++++++++++++++
 .../evidence/e4-wechat/verify-sha-manifest-006.mjs |  22 +-
 23 files changed, 816 insertions(+), 9 deletions(-)

===== 核验器diff =====
diff --git a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/make-sha-manifest.mjs b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/make-sha-manifest.mjs
index c6eafad..b474156 100644
--- a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/make-sha-manifest.mjs
+++ b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/make-sha-manifest.mjs
@@ -3,7 +3,8 @@
 // ONLY itself (self-reference); every other changed file is
 // covered, deletions record the original Git blob id.
 // --round=006 (default, baseline 32508191) | --round=007
-// (baseline c05ff1aa) | --round=008 (baseline 07703bc0).
+// (baseline c05ff1aa) | --round=008 (baseline 07703bc0)
+// | --round=009 (baseline 2863b20f).
 // 008: D entries record the original blob's real size+sha256.
 import { execFileSync } from 'node:child_process';
 import { readFileSync, writeFileSync } from 'node:fs';
@@ -11,7 +12,8 @@ import { createHash } from 'node:crypto';
 const ROUND = (process.argv.find(a => a.startsWith('--round=')) || '--round=006').slice(8);
 const BASELINES = { '006': '32508191f856e538504a5d42ee8e3d02a2f13d43',
   '007': 'c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3',
-  '008': '07703bc04059e79fc847701c381df66ed6dfc0ad' };
+  '008': '07703bc04059e79fc847701c381df66ed6dfc0ad',
+  '009': '2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2' };
 const BASELINE = BASELINES[ROUND];
 if (!BASELINE) { console.error('unknown round ' + ROUND); process.exit(1); }
 const repo = new URL('../../../../', import.meta.url).pathname;
diff --git a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs
index 7d3d0ce..6c64514 100644
--- a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs
+++ b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs
@@ -1,4 +1,4 @@
-// 006 C项 / 007 B项 / 008 A+B项 verifier: Git diff set == changed-list set,
+// 006 C项 / 007 B项 / 008 A+B项 / 009 A+B项 verifier: Git diff set == changed-list set,
 // and changed-list set minus the self-referential SHA manifest ==
 // SHA manifest set; sizes/hashes recomputed. Any漏项/重复/路径/
 // 大小/哈希错误 exit 1. Modes: --staged (pre-commit,
@@ -8,7 +8,13 @@
 // later HEAD). --target=<sha> defaults to HEAD; 007 archives the
 // 006 final-HEAD verification as --head --target=c05ff1aa... .
 // --round=006 (default) | --round=007 (baseline = 006 final HEAD)
-// | --round=008 (baseline = 007 final HEAD).
+// | --round=008 (baseline = 007 final HEAD)
+// | --round=009 (baseline = 008 final HEAD).
+// 009 A项: --inject-del-catfile-unreadable keeps origBlob identity
+// correct and simulates the cat-file read failing, so the real
+// 'deleted origBlob object unreadable' branch is exercised. The
+// 008 --inject-del-unreadable (identity mismatch in disguise) is
+// removed; the four deleted-object anomalies are distinct.
 // 008 B项: 'D' entries are NOT skipped. Each deleted file's
 // origBlob must equal the baseline commit's blob id for that path;
 // the original blob object must be readable, its size checked
@@ -24,7 +30,8 @@ import { createHash } from 'node:crypto';
 const ROUND = (process.argv.find(a => a.startsWith('--round=')) || '--round=006').slice(8);
 const BASELINES = { '006': '32508191f856e538504a5d42ee8e3d02a2f13d43',
   '007': 'c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3',
-  '008': '07703bc04059e79fc847701c381df66ed6dfc0ad' };
+  '008': '07703bc04059e79fc847701c381df66ed6dfc0ad',
+  '009': '2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2' };
 const BASELINE = BASELINES[ROUND];
 if (!BASELINE) { console.error('unknown round ' + ROUND); process.exit(1); }
 const TARGET = (process.argv.find(a => a.startsWith('--target=')) || '--target=HEAD').slice(9);
@@ -88,9 +95,8 @@ if (inject && inject.startsWith('--inject-del-')) {
       return l.replace(/origBlob=\S+$/, 'origBlob=' + blobs[(k + 1) % blobs.length]); });
   } else if (inject === '--inject-del-bad-size')
     shaLines = shaLines.map(l => l.startsWith('D ') ? l.replace(/^D \S+ /, 'D 999999 ') : l);
-  else if (inject === '--inject-del-unreadable')
-    shaLines = shaLines.map(l => l.startsWith('D ')
-      ? l.replace(/origBlob=\S+$/, 'origBlob=' + '1'.repeat(40)) : l);
+  // --inject-del-catfile-unreadable: manifest untouched (identity
+  // stays correct); failure is simulated at cat-file read below.
 }
 const shaSet = new Map();
 for (const l of shaLines) {
@@ -120,7 +126,9 @@ for (const [path, e] of shaSet) {
     if (e.origBlob !== baselineBlob) {
       bad(`deleted origBlob mismatch ${path} manifest=${e.origBlob} baseline=${baselineBlob}`); continue; }
     let buf = null, objSize = null;
-    try { objSize = Number(git('cat-file', '-s', e.origBlob).trim());
+    try { if (inject === '--inject-del-catfile-unreadable')
+        throw new Error('simulated cat-file unreadable (test-only injection)');
+      objSize = Number(git('cat-file', '-s', e.origBlob).trim());
       buf = gitBuf('cat-file', 'blob', e.origBlob); }
     catch { bad('deleted origBlob object unreadable ' + path + ' ' + e.origBlob); continue; }
     if (buf.length !== objSize) { bad('deleted blob size inconsistent ' + path); continue; }
===== 009-deleted-unreadable.log =====
009 A项 deleted-object cat-file unreadable true-branch injection
note=origBlob identity kept correct (=baseline blob); failure simulated at cat-file read stage (test-only). Branch hit must be 'deleted origBlob object unreadable', not identity mismatch.
$ node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --head --target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 --inject-del-catfile-unreadable
cwd=/home/hatch/workspace/yang-closure003-stageA/repo-009/
node=v24.22.1 platform=linux arch=x64
FAIL deleted origBlob object unreadable reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts b770affa48c201bf46595fe8374b489970d84e62
FAIL deleted origBlob object unreadable reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts.meta f296889a548d5584933e06a6ed5ae5a2d54e56ad
FAIL deleted origBlob object unreadable reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts c65b3cfd4dd88379415c75775f93c23b2cc6a0f9
FAIL deleted origBlob object unreadable reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts.meta f7edaebe2998b2e76e073dda5c9cca6dbe1e1a3c
SHA-VERIFY round=006 mode=head baseline=32508191f856e538504a5d42ee8e3d02a2f13d43 target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 gitDiff=43 changedList=43 manifest=42 selfExcluded=1 deletedVerified=0 fail=4 inject=--inject-del-catfile-unreadable
exit=1 expected=1
===== 四类注入摘要 =====
$ node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --head --target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 --inject-del-missing-origblob
FAIL deleted entry missing origBlob reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts
FAIL deleted entry missing origBlob reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts.meta
FAIL deleted entry missing origBlob reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts
FAIL deleted entry missing origBlob reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts.meta
exit=1 expected=1
$ node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --head --target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 --inject-del-bad-origblob
FAIL deleted origBlob mismatch reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts manifest=f296889a548d5584933e06a6ed5ae5a2d54e56ad baseline=b770affa48c201bf46595fe8374b489970d84e62
FAIL deleted origBlob mismatch reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts.meta manifest=c65b3cfd4dd88379415c75775f93c23b2cc6a0f9 baseline=f296889a548d5584933e06a6ed5ae5a2d54e56ad
FAIL deleted origBlob mismatch reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts manifest=f7edaebe2998b2e76e073dda5c9cca6dbe1e1a3c baseline=c65b3cfd4dd88379415c75775f93c23b2cc6a0f9
FAIL deleted origBlob mismatch reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts.meta manifest=b770affa48c201bf46595fe8374b489970d84e62 baseline=f7edaebe2998b2e76e073dda5c9cca6dbe1e1a3c
exit=1 expected=1
$ node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --head --target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 --inject-del-bad-size
FAIL deleted blob size mismatch reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts manifest=999999 object=324
FAIL deleted blob size mismatch reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts.meta manifest=999999 object=170
FAIL deleted blob size mismatch reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts manifest=999999 object=401
FAIL deleted blob size mismatch reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts.meta manifest=999999 object=170
exit=1 expected=1
$ node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --head --target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 --inject-del-catfile-unreadable
FAIL deleted origBlob object unreadable reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts b770affa48c201bf46595fe8374b489970d84e62
FAIL deleted origBlob object unreadable reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts.meta f296889a548d5584933e06a6ed5ae5a2d54e56ad
FAIL deleted origBlob object unreadable reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts c65b3cfd4dd88379415c75775f93c23b2cc6a0f9
FAIL deleted origBlob object unreadable reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts.meta f7edaebe2998b2e76e073dda5c9cca6dbe1e1a3c
exit=1 expected=1
===== 009-final-head-008-sha-verify.log =====
009 B项 008 final-HEAD SHA verification archive
verifiedCommit=2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2 (008 final HEAD)
baseline008=07703bc04059e79fc847701c381df66ed6dfc0ad
node=v24.22.1 platform=linux arch=x64
note=--head result on the 008 final commit object, archived in 009 (008's own final verify previously existed only in terminal/delivery output). Rerun from any later HEAD with the command below; diff/list/manifest/blobs are read from the target commit, so this archive log (added in the 009 commit) does not alter the verified commit.
$ /usr/bin/node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --round=008 --head --target=2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2
cwd=/home/hatch/workspace/yang-closure003-stageA/repo-009/
SHA-VERIFY round=008 mode=head baseline=07703bc04059e79fc847701c381df66ed6dfc0ad target=2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2 gitDiff=24 changedList=24 manifest=23 selfExcluded=1 deletedVerified=0 fail=0
exit=0
===== 008清单注入摘要 =====
$ node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --round=008 --head --target=2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2 --inject-drop
SHA-VERIFY round=008 mode=head baseline=07703bc04059e79fc847701c381df66ed6dfc0ad target=2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2 gitDiff=24 changedList=24 manifest=22 selfExcluded=1 deletedVerified=0 fail=1 inject=--inject-drop
exit=1 expected=1
$ node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --round=008 --head --target=2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2 --inject-duplicate
SHA-VERIFY round=008 mode=head baseline=07703bc04059e79fc847701c381df66ed6dfc0ad target=2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2 gitDiff=24 changedList=24 manifest=23 selfExcluded=1 deletedVerified=0 fail=1 inject=--inject-duplicate
exit=1 expected=1
$ node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --round=008 --head --target=2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2 --inject-badhash
SHA-VERIFY round=008 mode=head baseline=07703bc04059e79fc847701c381df66ed6dfc0ad target=2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2 gitDiff=24 changedList=24 manifest=23 selfExcluded=1 deletedVerified=0 fail=1 inject=--inject-badhash
exit=1 expected=1
===== 009-sha-verify.log =====
$ node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --round=009 --staged
cwd=/home/hatch/workspace/yang-closure003-stageA/repo-009/
node=v24.22.1
iteration=1
SHA-VERIFY round=009 mode=staged baseline=2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2 target=staged gitDiff=23 changedList=23 manifest=22 selfExcluded=1 deletedVerified=0 fail=0
exit=0
final verify (archived, not stdout-only):
$ node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --round=009 --staged
SHA-VERIFY round=009 mode=staged baseline=2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2 target=staged gitDiff=23 changedList=23 manifest=22 selfExcluded=1 deletedVerified=0 fail=0
exit=0
note=after writing this log the manifest is regenerated to cover it; gitDiff/changedList/manifest counts unchanged, only this log's hash entry updates. Post-push check: --round=009 --head --target=<009 final HEAD>.
===== 门禁关键行 =====
RED unreadable branch never hit + 008 final archive missing
PRODUCTION-DIAGNOSTIC pass=15 fail=0 skipped=0
INPUT-EVENT-CHAIN pass=12 fail=0 skipped=0
DIAGNOSTIC-BEHAVIOR pass=13 fail=0 skipped=0
LOG-EXPORT pass=12 fail=0
CLOSURE003-V3 pass=57 fail=0
--- ISOLATION
ISOLATION-OK
--- ISOLATION exit=0 expected=0
SHA-VERIFY round=008 mode=head baseline=07703bc04059e79fc847701c381df66ed6dfc0ad target=2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2 gitDiff=24 changedList=24 manifest=23 selfExcluded=1 deletedVerified=0 fail=0
SHA-VERIFY round=006 mode=head baseline=32508191f856e538504a5d42ee8e3d02a2f13d43 target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 gitDiff=43 changedList=43 manifest=42 selfExcluded=1 deletedVerified=4 fail=0
--- DEL-INJECT --inject-del-missing-origblob exit=1 expected=1
--- DEL-INJECT --inject-del-bad-origblob exit=1 expected=1
--- DEL-INJECT --inject-del-bad-size exit=1 expected=1
--- DEL-INJECT --inject-del-catfile-unreadable exit=1 expected=1
--- DEL-UNREADABLE-BRANCH exit=1 expected=1
--- MANIFEST008-INJECT --inject-drop exit=1 expected=1
--- MANIFEST008-INJECT --inject-duplicate exit=1 expected=1
--- MANIFEST008-INJECT --inject-badhash exit=1 expected=1
===== 10号报告009段 =====
## 009 008最终证据闭环残余补正（2026-12-27，基线2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2）
- A 删除对象不可读真分支：新增测试专用注入--inject-del-catfile-unreadable，保持origBlob身份与基线一致，在cat-file读取阶段模拟对象不可读，实际进入'deleted origBlob object unreadable'分支、exit=1（独立日志009-deleted-unreadable.log，含完整命令/工作目录/Node版本/输出/退出码）。008的--inject-del-unreadable（身份不匹配冒充）已移除。四类异常分别验证（009-deleted-injection.log）：缺失origBlob、错误origBlob、错误大小、cat-file不可读，各exit=1、错误分支互不相同。红证据009-red-baseline.log：008基线核验器注入只报identity mismatch、从未命中不可读分支，且008最终核验归档缺失，exit=1。
- B 最终SHA核验持久归档：008最终核验--round=008 --head --target=2863b20f归档009-final-head-008-sha-verify.log（24/24/23/1、exit=0，含命令/工作目录/Node版本/完整输出/退出码）；三个008清单负向注入（drop/duplicate/badhash对008最终HEAD）归档009-manifest008-injection.log，全部exit=1。统一门禁更新：本轮最终核验结果写入009-sha-verify.log归档（不只stdout），日志写入后重生成清单覆盖该日志、计数不变、再验exit=0（SHA-VERIFY-POST-ARCHIVE），自引用排除规则不变。提交后以--round=009 --head --target=<009最终HEAD>核对实际差异与清单一致。
- 回归：输入事件链12/12、生产行为15/15、旧行为13/13、LOG12/12、E2 57/57；007最终26/26/25/1、006删除对象正向4/4、006历史43/43/42/1；v7/v8/v9哈希不变；门禁run-009-gate.mjs failures=0 exit=0。生产代码零修改，差异仅evidence/e4-wechat、10号报告、CURRENT-STATUS。
- Gemini：任务书原文全文送审，结果见evidence/e4-wechat/gemini-009-review-raw.txt，只作参谋。
- UNVERIFIED：Creator实际构建、分离引擎、主包大小、开发者工具、真机。topHit:null关闭，OPEN-14未启用，正式工程未改未合并。009通过只代表证据闭环，不代表微信E4通过。

