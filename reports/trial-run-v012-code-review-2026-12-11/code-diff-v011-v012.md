# 试验扩展 ylgj-scene-trial v0.1.1 → v0.1.2 完整代码 diff

> 生成方式：`diff -u`，逐文件生成，未手打复制。
> 基线 v0.1.1：main.js 985 行、scene.js 250 行、package.json v0.1.1。
> 修后 v0.1.2：main.js 1075 行、scene.js 255 行、package.json v0.1.2。
> 4 项代码修复的逐项 diff（按修复顺序拆开）见 ZIP 包内
> `trial-fix-v012-2026-12-11.md`；本文件是 4 项合起来后的完整 diff。

## 1. main.js

```diff
--- main.js (v0.1.1, 985 行)
+++ main.js (v0.1.2, 1075 行)
@@ -92,6 +92,10 @@
 if (!acquireLock(methodName)) { return; }
 try {
 await fn();
+} catch (e) {
+// v0.1.2：未预期异常必须输出清楚的 [PrefabAuto] 错误日志，不得静默吞掉；
+// 运行锁在 finally 里释放，无论成功、失败或抛错都保证释放。
+error('[' + methodName + '] 未预期异常：' + (e && e.message ? e.message : e) + '（运行锁已释放；请把 Console 日志与 last-run.json 发回来排查，不要重复点击）。');
 } finally {
 releaseLock();
 }
@@ -357,18 +361,34 @@
 }
 
 // ---- 删除临时场景节点（让场景恢复原状；不自动保存场景） ----
+// v0.1.2：返回明确的清理结果 { ok, removed, reason }。
+//   ok=true：删除成功，或经场景脚本核实节点本来就不存在（removed=false）。
+//   ok=false：删除失败、场景脚本无响应、返回状态不明确——调用方必须按失败处理，
+//   不得把“删了”当成已确认。场景脚本侧（scene.js removeNode）删除后会从场景根
+//   重新查找该 uuid，确认不在场景树里才返回 ok:true，删除结果以它为准。
 async function cleanupSceneNode(name, nodeUuid) {
-if (!nodeUuid) { return;}
+if (!nodeUuid) { return { ok: true, removed: false, reason: '无临时节点需要清理' }; }
+let r = null;
 try {
-const r = await callScene('removeNode', [name, nodeUuid]);
-if (r && r.ok) {
+r = await callScene('removeNode', [name, nodeUuid]);
+} catch (e) {
+error(name + '：临时节点删除失败（场景脚本无响应：' + (e && e.message ? e.message : e) + '），请在 Hierarchy 面板手动删除名为 ' + name + ' 的临时节点。');
+return { ok: false, removed: false, reason: '场景脚本无响应：' + (e && e.message ? e.message : e) };
+}
+if (!r || typeof r !== 'object' || typeof r.ok !== 'boolean') {
+error(name + '：临时节点删除状态不明确（场景脚本返回异常结果），请在 Hierarchy 面板手动检查名为 ' + name + ' 的节点。');
+return { ok: false, removed: false, reason: '场景脚本返回状态不明确' };
+}
+if (!r.ok) {
+error(name + '：临时节点删除失败（' + (r.error || '未知') + '），请在 Hierarchy 面板手动删除名为 ' + name + ' 的临时节点。');
+return { ok: false, removed: false, reason: r.error || '删除失败' };
+}
+if (r.removed) {
 log(name + '：临时场景节点已删除。');
 } else {
-warn(name + '：临时节点删除未确认（' + (r && r.error? r.error: '未知') + '），请在 Hierarchy 面板手动检查名为 ' + name + ' 的节点。');
-}
-} catch (e) {
-warn(name + '：临时节点删除失败（' + (e && e.message? e.message: e) + '），请在 Hierarchy 面板手动删除名为 ' + name + ' 的临时节点。');
+log(name + '：临时场景节点已确认不存在（无需删除）。');
 }
+return { ok: true, removed: !!r.removed, reason: '' };
 }
 
 // ---- 校验 Prefab 文件（只读：存在、可解析 JSON、GLB 文件头、.meta 子资产交叉核对） ----
@@ -625,11 +645,18 @@
 return await createOnePrefabInner(name, ctx);
 } catch (e) {
 const result = { name: name, ok: false, skipped: false, steps: {}, prefabUuid: null, error: null };
-result.error = '未预期异常：' + (e && e.message? e.message: e) + '（已尽力清理临时节点；详见 last-run.json）';
-error(result.error);
+result.error = '未预期异常：' + (e && e.message? e.message: e) + '（详见 last-run.json）';
 if (ctx.nodeUuid) {
-await cleanupSceneNode(name, ctx.nodeUuid);
+// v0.1.2：外层兜底只尝试清理，不清空 nodeUuid——清理失败时该 uuid 仍可能残留，
+// 须留在报告里供人工查找，不得假装已清理。
+result.steps.nodeUuid = ctx.nodeUuid;
+const cleaned = await cleanupSceneNode(name, ctx.nodeUuid);
+result.steps.cleanup = cleaned;
+if (!cleaned.ok) {
+result.error += '临时节点清理未确认（' + (cleaned.reason || '未知') + '），场景可能残留名为 ' + name + ' 的临时节点，请在 Hierarchy 面板人工删除后再重跑。';
+}
 }
+error(result.error);
 return result;
 }
 }
@@ -695,8 +722,12 @@
 result.steps.createSent = true;
 } catch (e) {
 result.error = '发送 scene:create-prefab 失败：' + (e && e.message? e.message: e);
+const cleaned = await cleanupSceneNode(name, nodeUuid);
+result.steps.cleanup = cleaned;
+if (!cleaned.ok) {
+result.error += '临时节点清理未确认（' + (cleaned.reason || '未知') + '），场景可能残留名为 ' + name + ' 的临时节点，请人工删除后再重跑。';
+}
 error(result.error);
-await cleanupSceneNode(name, nodeUuid);
 return result;
 }
 
@@ -715,8 +746,12 @@
 }
 if (!prefabInfo ||!prefabInfo.uuid) {
 result.error = '超时：编辑器未生成 ' + targetPrefabUrl + '（scene:create-prefab 在 3.8.x 上不可靠，见 01-试跑操作步骤.md 第 10 步）';
+const cleaned = await cleanupSceneNode(name, nodeUuid);
+result.steps.cleanup = cleaned;
+if (!cleaned.ok) {
+result.error += '临时节点清理未确认（' + (cleaned.reason || '未知') + '），场景可能残留名为 ' + name + ' 的临时节点，请人工删除后再重跑。';
+}
 error(result.error);
-await cleanupSceneNode(name, nodeUuid);
 return result;
 }
 result.prefabUuid = prefabInfo.uuid;
@@ -728,16 +763,29 @@
 result.steps.verify = check;
 if (!check.ok) {
 result.error = 'Prefab 文件校验失败：' + check.reason;
+const cleaned = await cleanupSceneNode(name, nodeUuid);
+result.steps.cleanup = cleaned;
+if (!cleaned.ok) {
+result.error += '临时节点清理未确认（' + (cleaned.reason || '未知') + '），场景可能残留名为 ' + name + ' 的临时节点，请人工删除后再重跑。';
+}
 error(result.error);
-await cleanupSceneNode(name, nodeUuid);
 return result;
 }
 log(name + '：文件校验通过（Prefab ' + check.size + ' 字节，GLB ' + check.glbSize + ' 字节，.meta 子资产 ' + check.metaSubCount + ' 个，网格引用 ' + check.meshRefs + ' 处）。');
 if (check.note) { warn(name + '：' + check.note); }
 
 // 7) 清理临时场景节点，场景恢复原状（不自动保存场景）
-await cleanupSceneNode(name, nodeUuid);
-ctx.nodeUuid = null; // v0.2.0：节点已清理，外层兜底不再重复清理
+// v0.1.2：只有 cleanupSceneNode 返回 ok:true（删除成功或核实节点本来就不存在），
+// 才能判定成功、设置 result.ok = true；清理未确认时 ok 保持 false，
+// ctx.nodeUuid 不清空（节点仍可能残留，留给外层兜底与报告）。
+const cleaned = await cleanupSceneNode(name, nodeUuid);
+result.steps.cleanup = cleaned;
+if (!cleaned.ok) {
+result.error = 'Prefab 文件校验通过，但临时场景节点清理未确认（' + (cleaned.reason || '未知') + '），场景可能残留名为 ' + name + ' 的临时节点；请在 Hierarchy 面板人工删除后再重跑。';
+error(result.error);
+return result;
+}
+ctx.nodeUuid = null; // 节点已确认清理，外层兜底不再重复清理
 result.ok = true;
 return result;
 }
@@ -762,11 +810,16 @@
 if (!r.ok) { break;} // 一个失败就停下，不继续批量，避免连错
 }
 const report = { tag: tag, startedAt: startedAt, finishedAt: new Date().toISOString(), results: results};
+// v0.1.2：运行报告写入失败必须失败关闭——reportWritten=false 时调用方
+// 不得写待确认记录、不得输出试跑全流程通过。
+let reportWritten = false;
 try {
 fs.writeFileSync(path.join(__dirname, REPORT_FILE), JSON.stringify(report, null, 2), 'utf8');
+reportWritten = true;
 } catch (e) {
-warn('写运行报告失败：' + (e && e.message? e.message: e));
+error('写运行报告失败：' + (e && e.message ? e.message : e) + '（' + REPORT_FILE + ' 未写入；本次试跑按失败处理，待确认记录不会写入）。');
 }
+report.reportWritten = reportWritten;
 return report;
 }
 
@@ -883,6 +936,31 @@
 }
 }
 
+// ---- 组装失败统一回退（v0.1.2）：尝试删除组装根节点并核实删除结果 ----
+// 返回 { ok, reason }：ok=true 表示已核实场景里无组装根节点残留
+// （场景脚本 removeAssembly 删除后会从场景根重新查找确认；根节点本来就不存在
+// 时也算通过）；ok=false 表示拆除未确认，场景可能有残留，调用方必须明确报告、
+// 不得继续、不得写待确认记录。本函数不保存场景（扩展从不自动保存场景）。
+async function rollbackAssembly(reason) {
+let removed = null;
+try {
+removed = await callScene('removeAssembly', []);
+} catch (e) {
+error('组装失败回退（' + reason + '）调用失败：场景脚本无响应（' + (e && e.message ? e.message : e) + '）。场景可能残留组装根节点 ' + ASSEMBLY_ROOT_NAME + '，请在 Hierarchy 面板人工检查并删除，确认无残留后再重跑；不要保存带残留的场景。');
+return { ok: false, reason: '场景脚本无响应：' + (e && e.message ? e.message : e) };
+}
+if (!removed || typeof removed !== 'object' || typeof removed.ok !== 'boolean') {
+error('组装失败回退（' + reason + '）状态不明确：场景脚本返回异常结果。场景可能残留组装根节点 ' + ASSEMBLY_ROOT_NAME + '，请在 Hierarchy 面板人工检查并删除，确认无残留后再重跑；不要保存带残留的场景。');
+return { ok: false, reason: '场景脚本返回状态不明确' };
+}
+if (!removed.ok) {
+error('组装失败回退（' + reason + '）未确认拆除：' + (removed.error || '未知') + '。场景可能残留组装根节点 ' + ASSEMBLY_ROOT_NAME + '，请在 Hierarchy 面板人工检查并删除，确认无残留后再重跑；不要保存带残留的场景。');
+return { ok: false, reason: removed.error || '拆除未确认' };
+}
+log('回退完成：' + ASSEMBLY_ROOT_NAME + ' 已删除，场景无残留（' + reason + '）。');
+return { ok: true, reason: '' };
+}
+
 async function trialRun() { await withLock('trialRun', trialRunImpl); }
 async function trialRunImpl() {
 if (!projectGuard()) { return; }
@@ -905,6 +983,11 @@
 return;
 }
 const report = await runList([TRIAL_NAME], 'trial');
+// v0.1.2：运行报告未成功写入时失败关闭——不写待确认记录，不输出试跑全流程通过。
+if (!report.reportWritten) {
+error('==== 试跑失败：运行报告（' + REPORT_FILE + '）未成功写入，试跑按失败处理；待确认记录不会写入，试跑全流程通过不会输出。请检查扩展目录是否可写，修好后重跑试跑。====');
+return;
+}
 const first = report.results[0];
 if (!first || !first.ok) {
 error('==== 试跑失败（Prefab 未建成）：' + (first && first.error ? first.error : '未知错误') + ' ====');
@@ -912,31 +995,38 @@
 return;
 }
 log('试跑 Prefab 已建成，开始摆放 6 个实例并演练回退……');
-const asm = await assemblePreview();
+// v0.1.2：组装失败统一回退——assemblePreview 返回错误、抛出异常、实例数量
+// 不等于 6，三种情况都进 rollbackAssembly（尝试删除组装根节点并核实结果）；
+// 回退未确认时明确报告场景可能有残留，不写待确认记录，不保存带残留的场景。
+let asm = null;
+try {
+asm = await assemblePreview();
+} catch (e) {
+error('==== 试跑失败（组装步骤抛错）：' + (e && e.message ? e.message : e) + ' ====');
+await rollbackAssembly('组装步骤抛错');
+return;
+}
 if (!asm || typeof asm.placed !== 'number') {
 error('==== 试跑失败（组装步骤异常）：' + (asm && asm.error ? asm.error : '未知错误') + ' ====');
+await rollbackAssembly('组装步骤异常');
 return;
 }
 // 试跑只摆 ground-v4 的 6 个实例：应摆 6 个。试验包的布局表里只有 ground-v4，
 // 缺 Prefab 只可能是 ground-v4 本身未建成（不是其余 28 个资产的问题）。
 if (asm.placed !== 6) {
 error('==== 试跑失败：ground-v4 实例应摆 6 个，实际摆了 ' + asm.placed + ' 个 ====');
-error('请按 01-试跑操作步骤.md 第 10 步：检查 Console 与 last-run.json，拆除预览组装后重跑试跑。');
-try { await callScene('removeAssembly', []); } catch (e) { /* 拆除失败不致命，人工检查 */ }
+const rb = await rollbackAssembly('实例数量不符');
+if (!rb.ok) {
+error('试跑失败且回退未确认：场景可能残留组装根节点，请按 01-试跑操作步骤.md 第 10 步人工清理，确认无残留后再重跑；不要保存带残留的场景。');
+}
 return;
 }
 log('试跑组装核对通过：ground-v4 6 个实例已摆好（分层 L2_Terrain，位置见 layout.json）。请在预览场景里目视核对 6 个地面块的位置与尺寸。');
 log('开始回退演练：拆除预览组装……');
-let removed = null;
-try {
-removed = await callScene('removeAssembly', []);
-} catch (e) {
-error('==== 试跑失败：回退演练调用失败：' + (e && e.message ? e.message : e) + ' ====');
-return;
-}
-if (!removed || !removed.ok) {
-error('==== 试跑失败：回退演练未确认拆除：' + (removed && removed.error ? removed.error : '未知') + ' ====');
-error('请在 Hierarchy 面板人工检查名为 ' + ASSEMBLY_ROOT_NAME + ' 的节点是否残留，手动删除后再重跑试跑。');
+const rb = await rollbackAssembly('回退演练');
+if (!rb.ok) {
+error('==== 试跑失败：回退演练未确认拆除 ====');
+error('请在 Hierarchy 面板人工检查名为 ' + ASSEMBLY_ROOT_NAME + ' 的节点是否残留，手动删除后再重跑试跑；不要保存带残留的场景。');
 return;
 }
 log('回退演练通过：预览组装已拆除，场景无残留（' + ASSEMBLY_ROOT_NAME + ' 已删除）；Prefab 仍在 Assets 里，不受影响。');
@@ -977,7 +1067,7 @@
 };
 
 exports.load = function () {
-log('扩展已加载：ylgj-scene-trial v0.1.1（单资产试验包：只做 ground-v4，未在 Windows 实测）');
+log('扩展已加载：ylgj-scene-trial v0.1.2（单资产试验包：只做 ground-v4，未在 Windows 实测）');
 };
 
 exports.unload = function () {
```

## 2. scene.js

```diff
--- scene.js (v0.1.1, 250 行)
+++ scene.js (v0.1.2, 255 行)
@@ -135,6 +135,11 @@
         }
         node.removeFromParent();
         node.destroy();
+        // v0.1.2：删除后从场景根重新查找该 uuid，确认已不在场景树里才算删除成功；
+        // 仍能查到则返回失败，由主进程按清理未确认处理。
+        if (findNodeByUuid(scene, nodeUuid)) {
+            return { ok: false, error: '节点已执行删除，但复查时仍在场景树里（' + name + '），请人工检查 Hierarchy' };
+        }
         return { ok: true, removed: true };
     },
 
```

## 3. package.json

```diff
--- package.json (v0.1.1)
+++ package.json (v0.1.2)
@@ -1 +1 @@
-{"author":"Muse","contributions":{"menu":[{"label":"① 试跑全流程（ground-v4：Prefab＋摆 6 实例＋回退演练）","message":"trial-run","path":"i18n:menu.extension/YLGJ Scene Trial"},{"label":"② 拆除预览组装（回退）","message":"disassemble-run","path":"i18n:menu.extension/YLGJ Scene Trial"},{"label":"③ 人工确认试跑通过（须先人工检查 Prefab，见 README §2 第 5 步）","message":"confirm-trial","path":"i18n:menu.extension/YLGJ Scene Trial"},{"label":"④ 清除试跑标记","message":"reset-all","path":"i18n:menu.extension/YLGJ Scene Trial"}],"messages":{"confirm-trial":{"methods":["confirmTrial"]},"disassemble-run":{"methods":["disassembleRun"]},"reset-all":{"methods":["resetAll"]},"trial-run":{"methods":["trialRun"]}},"scene":{"script":"./scene.js"}},"description":"《羊了个犟》单资产试验包：只做 ground-v4 一个资产的 Prefab 创建＋6 实例摆放＋回退演练（Creator 3.8.6，未在 Windows 实测）","editor":">=3.8.0","main":"./main.js","name":"ylgj-scene-trial","package_version":2,"version":"0.1.1"}
\ No newline at end of file
+{"author":"Muse","contributions":{"menu":[{"label":"① 试跑全流程（ground-v4：Prefab＋摆 6 实例＋回退演练）","message":"trial-run","path":"i18n:menu.extension/YLGJ Scene Trial"},{"label":"② 拆除预览组装（回退）","message":"disassemble-run","path":"i18n:menu.extension/YLGJ Scene Trial"},{"label":"③ 人工确认试跑通过（须先人工检查 Prefab，见 README §2 第 5 步）","message":"confirm-trial","path":"i18n:menu.extension/YLGJ Scene Trial"},{"label":"④ 清除试跑标记","message":"reset-all","path":"i18n:menu.extension/YLGJ Scene Trial"}],"messages":{"confirm-trial":{"methods":["confirmTrial"]},"disassemble-run":{"methods":["disassembleRun"]},"reset-all":{"methods":["resetAll"]},"trial-run":{"methods":["trialRun"]}},"scene":{"script":"./scene.js"}},"description":"《羊了个犟》单资产试验包：只做 ground-v4 一个资产的 Prefab 创建＋6 实例摆放＋回退演练（Creator 3.8.6，未在 Windows 实测）","editor":">=3.8.0","main":"./main.js","name":"ylgj-scene-trial","package_version":2,"version":"0.1.2"}
\ No newline at end of file
```
