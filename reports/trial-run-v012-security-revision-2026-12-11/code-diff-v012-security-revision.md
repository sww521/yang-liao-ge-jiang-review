# 试验扩展 ylgj-scene-trial v0.1.2 安全修订 · 本次完整 diff

> 生成方式：`diff -u`，逐文件生成，未手打复制。
> 基线：提交 `cf3b06a2` 的 v0.1.2 代码（main.js 1075 行、scene.js 255 行）。
> 修后：v0.1.2 安全修订（main.js 1097 行、scene.js 261 行）。
> **版本号未变（仍为 v0.1.2）：** 本轮只封菜单②误操作游戏场景的入口，
> 不改版本号；`package.json` 与 `layout-trial.json` 未动（无 diff）。
> 改动只有两处：`main.js` 的 `disassembleRunImpl` 增加 ping 场景检查，
> `scene.js` 增加 `PREVIEW_SCENE_NAME` 常量与 `removeAssembly` 独立检查。

## 1. main.js（+22 行）

```diff
--- main.js (v0.1.2，提交 cf3b06a2，1097 行前为 1075 行)
+++ main.js (v0.1.2 安全修订，1097 行)
@@ -1044,6 +1044,28 @@
 async function disassembleRun() { await withLock('disassembleRun', disassembleRunImpl); }
 async function disassembleRunImpl() {
 if (!projectGuard()) { return; }
+// 安全修订（v0.1.2）：菜单②拆除前必须先 ping 场景脚本，确认当前场景是专用
+// 预览场景 level1-assembly-preview；不是则失败关闭，绝不调用 removeAssembly。
+// 主进程与场景脚本两层都要有防护（场景脚本的 removeAssembly 另有独立检查）。
+let info = null;
+try {
+info = await callScene('ping');
+} catch (e) {
+error('拆除已拒绝：场景脚本无响应（ping 失败：' + (e && e.message ? e.message : e) + '）。没有确认当前场景，绝不调用 removeAssembly，没有修改任何场景节点。');
+return;
+}
+if (!info || !info.hasScene) {
+error('拆除已拒绝：没有打开的场景（ping 返回无场景）。没有确认当前场景，绝不调用 removeAssembly，没有修改任何场景节点。');
+return;
+}
+if (typeof info.sceneName !== 'string' || !info.sceneName) {
+error('拆除已拒绝：场景脚本返回信息不完整（没有场景名）。没有确认当前场景，绝不调用 removeAssembly，没有修改任何场景节点。');
+return;
+}
+if (info.sceneName !== PREVIEW_SCENE_NAME) {
+error('拆除已拒绝：当前场景是“' + info.sceneName + '”，不是专用预览场景 level1-assembly-preview。菜单②只在预览场景里拆除，游戏场景一律拒绝；没有调用 removeAssembly，没有修改任何场景节点。');
+return;
+}
 let removed = null;
 try {
 removed = await callScene('removeAssembly', []);
```

## 2. scene.js（+6 行）

```diff
--- scene.js (v0.1.2，提交 cf3b06a2，261 行前为 255 行)
+++ scene.js (v0.1.2 安全修订，261 行)
@@ -18,6 +18,7 @@
 module.paths.push(join(Editor.App.path, 'node_modules'));
 
 const ASSEMBLY_ROOT_NAME = 'Level1_Assembly_Preview';
+const PREVIEW_SCENE_NAME = 'level1-assembly-preview'; // 安全修订：removeAssembly 独立场景名检查用
 // 分层父节点名（与 main.js 的 LAYER_NODES 一致；L5 羊与 L7 效果是运行时逻辑，
 // 不在预览组装里建）。
 const LAYER_NODE_NAMES = {
@@ -214,11 +215,16 @@
     },
 
     // 拆除预览组装：删除整个组装根节点；核对场景里已无同名节点。
+    // 安全修订（v0.1.2）：独立场景名检查——不是专用预览场景时直接返回失败，
+    // 不得删除任何节点。主进程的检查不能代替本层防护。
     removeAssembly: function () {
         const scene = getScene();
         if (!scene) {
             return { ok: false, error: '没有打开的场景' };
         }
+        if (scene.name !== PREVIEW_SCENE_NAME) {
+            return { ok: false, error: '当前场景是“' + (scene.name || '') + '”，不是专用预览场景 level1-assembly-preview，拒绝拆除，不得删除任何节点' };
+        }
         const root = scene.getChildByName(ASSEMBLY_ROOT_NAME);
         if (!root) {
             return { ok: true, removed: false, note: '场景里没有预览组装根节点，无需拆除' };
```

## 3. package.json / layout-trial.json

未动，无 diff。`package.json` 仍为 version 0.1.2；`layout-trial.json`
仍为 6 个 ground-v4 实例。
