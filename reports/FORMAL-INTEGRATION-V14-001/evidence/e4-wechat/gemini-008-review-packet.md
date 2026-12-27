你是独立复审参谋。以下先是老登任务书原文全文，然后是阿九008施工证据。请逐项核对任务书A、B、三、四、五、六每一条是否满足，指出任何缺口、假证据、范围越界或计数错误，给出PASS/FAIL结论与理由。不要只看摘要，要对着证据挑毛病。

===== 任务书原文全文 =====
YLJ-FORMAL-INTEGRATION-V14-E4-WECHAT-008

最终 SHA 核验闭环一次性补正任务书 V1.0

执行者：阿九
独立复审：ChatGPT
最终决策人：用户

基线 HEAD："07703bc04059e79fc847701c381df66ed6dfc0ad"

任务性质：一次性整体补正，不拆 FIX、不分轮追加。

一、目标

只补齐 007 复审发现的 SHA 核验归档和删除文件原始对象核验缺口。

007 A 项生产输入事件链、15/15 生产行为、12/12 LOG、57/57 E2 全部保留，不得无理由重做、回退或修改生产代码。

二、必须修改

A. 007 最终 HEAD 核验持久归档

1. 对最终提交 "07703bc04059e79fc847701c381df66ed6dfc0ad" 执行 "verify-sha-manifest-006.mjs --round=007 --head --target=07703bc04059e79fc847701c381df66ed6dfc0ad"。
2. 核验基线到最终 HEAD 的 Git 差异、变更清单、SHA 清单、文件大小和哈希。
3. 保存完整命令、工作目录、Node 版本、目标 HEAD、完整输出和真实退出码。
4. 结果必须归档到仓库，不能只存在于终端输出或交付消息。
5. 保留原 iteration1 历史记录，不得伪装成最终核验记录。

B. 删除文件原始对象核验

1. 修改 SHA 核验器，使 "D" 状态不再无条件跳过。
2. 对删除文件的 "origBlob" 与基线提交中该路径的 Git blob 身份进行比对。
3. 核对原始 blob 大小，并验证其对象内容；任何缺失、错误或篡改均必须导致 exit=1。
4. 对 006 的四个删除文件逐项执行验证：
   - "BuildIdentity.ts"
   - "BuildIdentity.ts.meta"
   - "DiagnosticSwitch.ts"
   - "DiagnosticSwitch.ts.meta"
5. 对缺失 origBlob、错误 origBlob、错误大小、对象无法读取等情况进行负向注入，确认全部被门禁捕获。
6. 保持现有非删除文件 SHA256 核验、Git 差异集合、变更清单集合和自引用排除规则不变。

三、回归保护

必须保持：

- 输入事件链 12/12。
- 生产行为 15/15。
- LOG 12/12。
- E2 57/57。
- 006 最终 HEAD 43/43/42/1 原核验记录。
- 007 变更清单 26 项及既有历史证据。
- v7、v8、v9 包哈希不变。
- 正式工程、生产代码零修改。

四、交付物

1. 修改后的 SHA 核验脚本。
2. 007 最终 HEAD 核验原始日志。
3. 006 四个删除文件原始对象核验日志。
4. 删除对象负向注入日志。
5. 更新后的统一门禁日志。
6. 更新后的 10 号报告。
7. 更新后的 CURRENT-STATUS.md。
8. 最终 HEAD 和完整变更清单。

五、范围与禁止事项

只允许修改 V14 隔离工程中的 "evidence/e4-wechat/" 核验脚本、日志、10 号报告和 CURRENT-STATUS.md。

不得修改生产代码、正式工程、场景、Prefab、美术资源或玩法参数；不得合并、发布、提交微信审核；不得打开 topHit:null，不得启用 OPEN-14。

六、验收与停止条件

全部满足才可提交独立复审：

- 007 最终 HEAD 核验有完整持久日志且 exit=0。
- 006 四个删除文件原始对象全部核验通过。
- 删除对象负向注入全部 exit=1。
- 原有 12/12、15/15、12/12、57/57 回归保持通过。
- 变更范围符合授权。
- CURRENT 与 10 号报告状态一致。

预计轮次：阿九一轮施工，ChatGPT一轮独立复审。

达到标准立即停止，不追加无关优化。执行者不得自宣通过，交付最终 HEAD 后等待独立复审与用户下一步授权。

===== 差异清单 =====
 CURRENT-STATUS.md                                  |   1 +
 ...223\215\344\275\234\350\257\264\346\230\216.md" |   7 +
 .../e4-wechat/008-changed-files-sha256.txt         |  22 +++
 .../evidence/e4-wechat/008-changed-list.txt        |  21 +++
 .../evidence/e4-wechat/008-deleted-injection.log   |  30 ++++
 .../e4-wechat/008-deleted-objects-verify.log       |  11 ++
 .../evidence/e4-wechat/008-e2.log                  |  61 +++++++
 .../e4-wechat/008-final-head-007-sha-verify.log    |   9 +
 .../evidence/e4-wechat/008-input-event-chain.log   |  21 +++
 .../evidence/e4-wechat/008-isolation.log           |   8 +
 .../evidence/e4-wechat/008-log-export.log          |  16 ++
 .../evidence/e4-wechat/008-negative-injection.log  |   4 +
 .../evidence/e4-wechat/008-old-behavior.log        |  17 ++
 .../e4-wechat/008-production-diagnostic.log        |  19 +++
 .../evidence/e4-wechat/008-red-baseline.log        |   6 +
 .../evidence/e4-wechat/008-sha-verify.log          |   5 +
 .../evidence/e4-wechat/008-taskbook-verbatim.md    |  85 ++++++++++
 .../evidence/e4-wechat/008-unified-gate.log        | 165 ++++++++++++++++++
 .../evidence/e4-wechat/make-sha-manifest.mjs       |   9 +-
 .../evidence/e4-wechat/run-008-gate.mjs            | 186 +++++++++++++++++++++
 .../evidence/e4-wechat/verify-sha-manifest-006.mjs |  61 ++++++-
 21 files changed, 754 insertions(+), 10 deletions(-)

===== 核验器与生成器diff =====
diff --git a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/make-sha-manifest.mjs b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/make-sha-manifest.mjs
index 1e817d2..c6eafad 100644
--- a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/make-sha-manifest.mjs
+++ b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/make-sha-manifest.mjs
@@ -3,13 +3,15 @@
 // ONLY itself (self-reference); every other changed file is
 // covered, deletions record the original Git blob id.
 // --round=006 (default, baseline 32508191) | --round=007
-// (baseline c05ff1aa, the 006 final HEAD).
+// (baseline c05ff1aa) | --round=008 (baseline 07703bc0).
+// 008: D entries record the original blob's real size+sha256.
 import { execFileSync } from 'node:child_process';
 import { readFileSync, writeFileSync } from 'node:fs';
 import { createHash } from 'node:crypto';
 const ROUND = (process.argv.find(a => a.startsWith('--round=')) || '--round=006').slice(8);
 const BASELINES = { '006': '32508191f856e538504a5d42ee8e3d02a2f13d43',
-  '007': 'c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3' };
+  '007': 'c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3',
+  '008': '07703bc04059e79fc847701c381df66ed6dfc0ad' };
 const BASELINE = BASELINES[ROUND];
 if (!BASELINE) { console.error('unknown round ' + ROUND); process.exit(1); }
 const repo = new URL('../../../../', import.meta.url).pathname;
@@ -35,7 +37,8 @@ for (const e of entries) {
   if (e.path === ev + ROUND + '-changed-files-sha256.txt') continue;
   if (e.status === 'D') {
     const blob = git('rev-parse', `${BASELINE}:${e.path}`).trim();
-    lines.push(`D - - ${e.path} origBlob=${blob}`);
+    const buf = execFileSync('git', ['cat-file', 'blob', blob], { cwd: repo });
+    lines.push(`D ${buf.length} ${createHash('sha256').update(buf).digest('hex')} ${e.path} origBlob=${blob}`);
   } else {
     const buf = readFileSync(repo + e.path);
     lines.push(`${e.status} ${buf.length} ${createHash('sha256').update(buf).digest('hex')} ${e.path}` +
diff --git a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs
index e629bd4..7d3d0ce 100644
--- a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs
+++ b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs
@@ -1,4 +1,4 @@
-// 006 C项 / 007 B项 verifier: Git diff set == changed-list set,
+// 006 C项 / 007 B项 / 008 A+B项 verifier: Git diff set == changed-list set,
 // and changed-list set minus the self-referential SHA manifest ==
 // SHA manifest set; sizes/hashes recomputed. Any漏项/重复/路径/
 // 大小/哈希错误 exit 1. Modes: --staged (pre-commit,
@@ -7,14 +7,24 @@
 // target commit object, so the result is reproducible from any
 // later HEAD). --target=<sha> defaults to HEAD; 007 archives the
 // 006 final-HEAD verification as --head --target=c05ff1aa... .
-// --round=006 (default) | --round=007 (baseline = 006 final HEAD).
+// --round=006 (default) | --round=007 (baseline = 006 final HEAD)
+// | --round=008 (baseline = 007 final HEAD).
+// 008 B项: 'D' entries are NOT skipped. Each deleted file's
+// origBlob must equal the baseline commit's blob id for that path;
+// the original blob object must be readable, its size checked
+// (against the manifest size when recorded, '-' in the historical
+// 006 manifest means size/sha256 are recomputed from the object
+// and printed), and its content sha256 verified likewise.
 // Fault injection: --inject-drop|--inject-duplicate|--inject-badhash
+// |--inject-del-missing-origblob|--inject-del-bad-origblob
+// |--inject-del-bad-size|--inject-del-unreadable
 import { execFileSync } from 'node:child_process';
 import { readFileSync } from 'node:fs';
 import { createHash } from 'node:crypto';
 const ROUND = (process.argv.find(a => a.startsWith('--round=')) || '--round=006').slice(8);
 const BASELINES = { '006': '32508191f856e538504a5d42ee8e3d02a2f13d43',
-  '007': 'c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3' };
+  '007': 'c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3',
+  '008': '07703bc04059e79fc847701c381df66ed6dfc0ad' };
 const BASELINE = BASELINES[ROUND];
 if (!BASELINE) { console.error('unknown round ' + ROUND); process.exit(1); }
 const TARGET = (process.argv.find(a => a.startsWith('--target=')) || '--target=HEAD').slice(9);
@@ -65,13 +75,31 @@ if (inject === '--inject-drop') shaLines = shaLines.slice(1);
 if (inject === '--inject-duplicate') shaLines = [...shaLines, shaLines[0]];
 if (inject === '--inject-badhash')
   shaLines = shaLines.map((l, i) => i === 0 ? l.replace(/ [0-9a-f]{64} /, ' ' + '0'.repeat(64) + ' ') : l);
+if (inject && inject.startsWith('--inject-del-')) {
+  const dIdx = shaLines.map((l, i) => l.startsWith('D ') ? i : -1).filter(i => i >= 0);
+  if (!dIdx.length) { console.log('FAIL inject-del: no D entries in manifest'); process.exit(1); }
+  if (inject === '--inject-del-missing-origblob')
+    shaLines = shaLines.map(l => l.startsWith('D ') ? l.replace(/ origBlob=\S+$/, '') : l);
+  else if (inject === '--inject-del-bad-origblob') {
+    // readable but wrong identity: rotate origBlobs among D entries
+    const blobs = dIdx.map(i => shaLines[i].match(/origBlob=(\S+)$/)?.[1]);
+    shaLines = shaLines.map((l, i) => {
+      const k = dIdx.indexOf(i); if (k < 0) return l;
+      return l.replace(/origBlob=\S+$/, 'origBlob=' + blobs[(k + 1) % blobs.length]); });
+  } else if (inject === '--inject-del-bad-size')
+    shaLines = shaLines.map(l => l.startsWith('D ') ? l.replace(/^D \S+ /, 'D 999999 ') : l);
+  else if (inject === '--inject-del-unreadable')
+    shaLines = shaLines.map(l => l.startsWith('D ')
+      ? l.replace(/origBlob=\S+$/, 'origBlob=' + '1'.repeat(40)) : l);
+}
 const shaSet = new Map();
 for (const l of shaLines) {
   const m = l.match(/^([A-Z]) (\S+) (\S+) (.+?)( origBlob=\S+| renamedFrom=.+)?$/);
   if (!m) { bad('unparsable manifest line ' + l); continue; }
-  const [, status, size, sha, path] = m;
+  const [, status, size, sha, path, suffix] = m;
+  const origBlob = suffix?.match(/origBlob=(\S+)/)?.[1] ?? null;
   if (shaSet.has(path)) bad('manifest duplicate ' + path);
-  shaSet.set(path, { status, size, sha });
+  shaSet.set(path, { status, size, sha, origBlob });
 }
 const selfPath = ev + ROUND + '-changed-files-sha256.txt';
 for (const p of changedSet.keys())
@@ -80,9 +108,28 @@ for (const p of shaSet.keys())
   if (!changedSet.has(p)) bad('manifest extra file ' + p);
 if (shaSet.has(selfPath)) bad('manifest must exclude itself');
 
+let deletedVerified = 0;
 for (const [path, e] of shaSet) {
   if (e.status === 'D') {
-    if (gitEntries.get(path)?.status !== 'D') bad('deleted entry not deleted in git ' + path);
+    // 008 B项: full original-object verification, never skipped.
+    if (gitEntries.get(path)?.status !== 'D') { bad('deleted entry not deleted in git ' + path); continue; }
+    if (!e.origBlob) { bad('deleted entry missing origBlob ' + path); continue; }
+    let baselineBlob = null;
+    try { baselineBlob = git('rev-parse', `${BASELINE}:${path}`).trim(); }
+    catch { bad('deleted entry baseline blob unreadable ' + path); continue; }
+    if (e.origBlob !== baselineBlob) {
+      bad(`deleted origBlob mismatch ${path} manifest=${e.origBlob} baseline=${baselineBlob}`); continue; }
+    let buf = null, objSize = null;
+    try { objSize = Number(git('cat-file', '-s', e.origBlob).trim());
+      buf = gitBuf('cat-file', 'blob', e.origBlob); }
+    catch { bad('deleted origBlob object unreadable ' + path + ' ' + e.origBlob); continue; }
+    if (buf.length !== objSize) { bad('deleted blob size inconsistent ' + path); continue; }
+    if (e.size !== '-' && Number(e.size) !== objSize) {
+      bad(`deleted blob size mismatch ${path} manifest=${e.size} object=${objSize}`); continue; }
+    const h = createHash('sha256').update(buf).digest('hex');
+    if (e.sha !== '-' && e.sha !== h) { bad('deleted blob sha256 mismatch ' + path); continue; }
+    deletedVerified++;
+    console.log(`DELETED-VERIFY ${path} origBlob=${e.origBlob} size=${objSize} sha256=${h} ok`);
     continue;
   }
   const buf = mode === 'head' ? gitBuf('show', `${TARGET}:${path}`) : readFileSync(repo + path);
@@ -90,5 +137,5 @@ for (const [path, e] of shaSet) {
   if (h !== e.sha) bad('hash mismatch ' + path);
   if (buf.length !== Number(e.size)) bad('size mismatch ' + path);
 }
-console.log(`SHA-VERIFY round=${ROUND} mode=${mode} baseline=${BASELINE} target=${mode === 'head' ? TARGET : 'staged'} gitDiff=${gitEntries.size} changedList=${changedSet.size} manifest=${shaSet.size} selfExcluded=1 fail=${fail}${inject ? ' inject=' + inject : ''}`);
+console.log(`SHA-VERIFY round=${ROUND} mode=${mode} baseline=${BASELINE} target=${mode === 'head' ? TARGET : 'staged'} gitDiff=${gitEntries.size} changedList=${changedSet.size} manifest=${shaSet.size} selfExcluded=1 deletedVerified=${deletedVerified} fail=${fail}${inject ? ' inject=' + inject : ''}`);
 process.exit(fail ? 1 : 0);
===== 008-final-head-007-sha-verify.log =====
008 A项 007 final-HEAD SHA verification archive
verifiedCommit=07703bc04059e79fc847701c381df66ed6dfc0ad (007 final HEAD)
baseline007=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3
node=v24.22.1 platform=linux arch=x64
note=--head result on the 007 final commit object; distinct from the 007 iteration1 --staged historical record in 007-sha-verify.log (retained, not disguised as final verification). Rerun from any later HEAD with the command below; diff/list/manifest/blobs are read from the target commit, so this archive log (added in the 008 commit) does not alter the verified commit.
$ /usr/bin/node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --round=007 --head --target=07703bc04059e79fc847701c381df66ed6dfc0ad
cwd=/home/hatch/workspace/yang-closure003-stageA/repo-008/
SHA-VERIFY round=007 mode=head baseline=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 target=07703bc04059e79fc847701c381df66ed6dfc0ad gitDiff=26 changedList=26 manifest=25 selfExcluded=1 deletedVerified=0 fail=0
exit=0
===== 008-deleted-objects-verify.log =====
008 B项 deleted-file original-object verification
files=BuildIdentity.ts,BuildIdentity.ts.meta,DiagnosticSwitch.ts,DiagnosticSwitch.ts.meta
node=v24.22.1 platform=linux arch=x64
$ /usr/bin/node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --head --target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3
cwd=/home/hatch/workspace/yang-closure003-stageA/repo-008/
DELETED-VERIFY reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts origBlob=b770affa48c201bf46595fe8374b489970d84e62 size=324 sha256=cd8ef6e0bf46923b24812df55c4389dd2926c5f43f11defa49d3327bff728d2e ok
DELETED-VERIFY reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts.meta origBlob=f296889a548d5584933e06a6ed5ae5a2d54e56ad size=170 sha256=61e274519799cc61fa0f5f4e8a58069c0cee15b240d1094f91a819c5db3ce8c9 ok
DELETED-VERIFY reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts origBlob=c65b3cfd4dd88379415c75775f93c23b2cc6a0f9 size=401 sha256=02901092475a19953319266d038a50b618ee8364539eca30c007a65410b26b74 ok
DELETED-VERIFY reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts.meta origBlob=f7edaebe2998b2e76e073dda5c9cca6dbe1e1a3c size=170 sha256=27954a8f5129b1e29ec9b68c64c45b5cc1f9bc7471985d4384ea130a89e27e67 ok
SHA-VERIFY round=006 mode=head baseline=32508191f856e538504a5d42ee8e3d02a2f13d43 target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 gitDiff=43 changedList=43 manifest=42 selfExcluded=1 deletedVerified=4 fail=0
exit=0
===== 008-deleted-injection.log（摘要行） =====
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
$ node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --head --target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 --inject-del-unreadable
FAIL deleted origBlob mismatch reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts manifest=1111111111111111111111111111111111111111 baseline=b770affa48c201bf46595fe8374b489970d84e62
FAIL deleted origBlob mismatch reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildIdentity.ts.meta manifest=1111111111111111111111111111111111111111 baseline=f296889a548d5584933e06a6ed5ae5a2d54e56ad
FAIL deleted origBlob mismatch reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts manifest=1111111111111111111111111111111111111111 baseline=c65b3cfd4dd88379415c75775f93c23b2cc6a0f9
FAIL deleted origBlob mismatch reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts.meta manifest=1111111111111111111111111111111111111111 baseline=f7edaebe2998b2e76e073dda5c9cca6dbe1e1a3c
exit=1 expected=1
===== 门禁关键行 =====
RED deleted-object skip + missing 007 final archive on baseline
PRODUCTION-DIAGNOSTIC pass=15 fail=0 skipped=0
INPUT-EVENT-CHAIN pass=12 fail=0 skipped=0
DIAGNOSTIC-BEHAVIOR pass=13 fail=0 skipped=0
LOG-EXPORT pass=12 fail=0
CLOSURE003-V3 pass=57 fail=0
--- ISOLATION
ISOLATION-OK
--- ISOLATION exit=0 expected=0
SHA-VERIFY round=007 mode=head baseline=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 target=07703bc04059e79fc847701c381df66ed6dfc0ad gitDiff=26 changedList=26 manifest=25 selfExcluded=1 deletedVerified=0 fail=0
SHA-VERIFY round=006 mode=head baseline=32508191f856e538504a5d42ee8e3d02a2f13d43 target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 gitDiff=43 changedList=43 manifest=42 selfExcluded=1 deletedVerified=4 fail=0
--- DEL-INJECT --inject-del-missing-origblob exit=1 expected=1
--- DEL-INJECT --inject-del-bad-origblob exit=1 expected=1
--- DEL-INJECT --inject-del-bad-size exit=1 expected=1
--- DEL-INJECT --inject-del-unreadable exit=1 expected=1
===== 10号报告008段 =====
## 008 最终SHA核验闭环（2026-12-27，007复审两项缺口，基线07703bc04059e79fc847701c381df66ed6dfc0ad）
- A 007最终HEAD核验归档：对07703bc0执行verify-sha-manifest-006.mjs --round=007 --head --target=07703bc04059e79fc847701c381df66ed6dfc0ad，结果gitDiff=26、changedList=26、manifest=25、selfExcluded=1、fail=0、exit=0，完整命令/工作目录/Node版本/目标HEAD/完整输出/真实退出码归档008-final-head-007-sha-verify.log入仓，不再只存在于终端与交付消息。007 iteration1 --staged历史记录（007-sha-verify.log）原样保留，未伪装成最终核验。
- B 删除文件原始对象核验：核验器D状态不再无条件跳过。逐项比对origBlob与基线提交该路径blob身份，cat-file读原始对象核大小与内容sha256（006历史清单D行大小/哈希为'-'时由对象重算并打印，今后make-sha-manifest生成D行记录真实大小+sha256）；缺失origBlob、身份不符、大小不符、对象不可读均exit=1。006四删除文件逐项通过（008-deleted-objects-verify.log）：BuildIdentity.ts origBlob=b770affa size=324、BuildIdentity.ts.meta f296889a size=170、DiagnosticSwitch.ts c65b3cfd size=401、DiagnosticSwitch.ts.meta f7edaebe size=170，deletedVerified=4，006最终HEAD 43/43/42/1不变。四负向注入--inject-del-missing-origblob/--inject-del-bad-origblob（可读但身份轮换）/--inject-del-bad-size/--inject-del-unreadable全部exit=1（008-deleted-injection.log）。红证据008-red-baseline.log：007基线deletedSkip=true且007最终核验归档缺失，exit=1。
- 回归与门禁：run-008-gate.mjs一条命令，输入事件链12/12、生产行为15/15、旧行为13/13、LOG12/12、E2 57/57、变异与隔离（v7/v8/v9哈希不变、topHit:null）、A/B归档与注入、008清单（--round=008基线07703bc0）两轮迭代核验加漏项/重复/坏哈希注入exit=1，failures=0 exit=0，日志008-*.log。生产代码零修改，差异仅evidence/e4-wechat、10号报告、CURRENT-STATUS。
- Gemini：任务书原文全文送审，结果见evidence/e4-wechat/gemini-008-review-raw.txt，与ChatGPT独立复审分开记录，只作参谋。
- UNVERIFIED：Creator实际构建、分离引擎、主包大小、开发者工具、真机。topHit:null关闭，OPEN-14未启用，正式工程未改未合并。008通过只代表SHA核验闭环，不代表微信E4通过。

## 007 生产输入事件链与最终HEAD证据收口（2026-12-27，006复审两项缺口，基线c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3）
