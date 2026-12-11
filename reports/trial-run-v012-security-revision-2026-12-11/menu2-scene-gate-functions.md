# 菜单②场景安全门 · 关键函数全文

> 来源：安全修订后的 `main.js`（1097 行）与 `scene.js`（261 行）原文逐字摘出，
> 未改写。行号为修订后文件内的行号，可与同目录 `main.js` / `scene.js` 逐行对照。
> 调用关系（菜单②）：`disassembleRun` → `withLock` → `disassembleRunImpl`
> → `callScene('ping')`（场景名检查）→ `callScene('removeAssembly')`
> → `scene.js removeAssembly`（独立场景名检查）。
> 两层防护：主进程 ping 检查在先，场景脚本独立检查在后；任一层拒绝都删不掉。

## disassembleRunImpl（main.js 第 1045 行起）

主进程第一层：ping 检查，失败关闭，绝不调用 removeAssembly

```js
async function disassembleRunImpl() {
if (!projectGuard()) { return; }
// 安全修订（v0.1.2）：菜单②拆除前必须先 ping 场景脚本，确认当前场景是专用
// 预览场景 level1-assembly-preview；不是则失败关闭，绝不调用 removeAssembly。
// 主进程与场景脚本两层都要有防护（场景脚本的 removeAssembly 另有独立检查）。
let info = null;
try {
info = await callScene('ping');
} catch (e) {
error('拆除已拒绝：场景脚本无响应（ping 失败：' + (e && e.message ? e.message : e) + '）。没有确认当前场景，绝不调用 removeAssembly，没有修改任何场景节点。');
return;
}
if (!info || !info.hasScene) {
error('拆除已拒绝：没有打开的场景（ping 返回无场景）。没有确认当前场景，绝不调用 removeAssembly，没有修改任何场景节点。');
return;
}
if (typeof info.sceneName !== 'string' || !info.sceneName) {
error('拆除已拒绝：场景脚本返回信息不完整（没有场景名）。没有确认当前场景，绝不调用 removeAssembly，没有修改任何场景节点。');
return;
}
if (info.sceneName !== PREVIEW_SCENE_NAME) {
error('拆除已拒绝：当前场景是“' + info.sceneName + '”，不是专用预览场景 level1-assembly-preview。菜单②只在预览场景里拆除，游戏场景一律拒绝；没有调用 removeAssembly，没有修改任何场景节点。');
return;
}
let removed = null;
try {
removed = await callScene('removeAssembly', []);
} catch (e) {
error('拆除失败：调用场景脚本失败：' + (e && e.message ? e.message : e));
return;
}
if (!removed || !removed.ok) {
error('拆除未确认：' + (removed && removed.error ? removed.error : '未知') + '。请在 Hierarchy 面板人工检查名为 ' + ASSEMBLY_ROOT_NAME + ' 的节点是否残留。');
return;
}
log('==== 预览组装已拆除：' + ASSEMBLY_ROOT_NAME + ' 已删除，场景无残留；Prefab 与 GLB 不受影响。====');
}


exports.methods = {
trialRun: trialRun,
disassembleRun: disassembleRun,
confirmTrial: confirmTrial,
resetAll: resetAll,
};

exports.load = function () {
log('扩展已加载：ylgj-scene-trial v0.1.2（单资产试验包：只做 ground-v4，未在 Windows 实测）');
};

exports.unload = function () {
log('扩展已卸载。');
};
```

## callScene（main.js 第 207 行起）

主进程调用场景脚本的唯一通道（ping / removeAssembly 都走它）

```js
async function callScene(method, args) {
return Editor.Message.request('scene', 'execute-scene-script', {
name: PACKAGE_NAME,
method: method,
args: args || [],
});
}

// ---- 布局数据（扩展内置 layout-trial.json，只有 ground-v4 的 6 个试跑实例） ----
let layoutCache = null;
```

## projectGuard（main.js 第 162 行起）

主进程工程路径安全门（菜单②原有检查，保留）

```js
function projectGuard() {
let projPath = '';
try {
projPath = (Editor.Project && Editor.Project.path) || '';
} catch (e) {
error('已拒绝：读取当前工程路径失败（' + (e && e.message? e.message: e) + '），为安全起见拒绝运行。');
return false;
}
if (!projPath) {
error('已拒绝：当前工程路径为空，无法确认工程身份（fail-closed）。请确认已打开测试工程后再运行。');
return false;
}
let normalized = null;
try {
normalized = normalizeProjectPathForCompare(projPath);
} catch (e) {
normalized = null;
}
if (!normalized) {
error('已拒绝：当前工程路径无法规范化或不是 Windows 绝对路径（' + projPath + '），为安全起见拒绝运行。');
return false;
}
for (let i = 0; i < ALLOWED_PROJECT_PATHS.length; i++) {
const allowed = normalizeProjectPathForCompare(ALLOWED_PROJECT_PATHS[i]);
if (allowed && normalized === allowed) {
log('当前工程：' + projPath + '（登记路径校验通过）');
return true;
}
}
error('已拒绝：当前工程路径“' + projPath + '”不在登记的测试工程路径内。本扩展只允许在登记的测试工程完整路径里运行；若测试工程已移动 / 重命名，须更新登记值并重新审核。');
return false;
}

// ---- asset-db 查询（只读） ----
```

## disassembleRun（main.js 第 1044 行起）

菜单②入口：经 `withLock` 调 `disassembleRunImpl`。

```js
async function disassembleRun() { await withLock('disassembleRun', disassembleRunImpl); }
```

## ping（scene.js 第 98 行起）

场景脚本的场景信息返回：hasScene / sceneName / childCount；无场景时只返回 hasScene:false

```js
    ping: function () {
        const scene = getScene();
        if (!scene) {
            return { hasScene: false };
        }
        return { hasScene: true, sceneName: scene.name || '', childCount: scene.children ? scene.children.length : 0 };
    },

    // 把 GLB 模型实例化成场景根节点，返回节点 uuid（只返回纯 JSON）
```

## removeAssembly（scene.js 第 220 行起）

场景脚本第二层：独立场景名检查，不通过直接返回失败，不得删除任何节点

```js
    removeAssembly: function () {
        const scene = getScene();
        if (!scene) {
            return { ok: false, error: '没有打开的场景' };
        }
        if (scene.name !== PREVIEW_SCENE_NAME) {
            return { ok: false, error: '当前场景是“' + (scene.name || '') + '”，不是专用预览场景 level1-assembly-preview，拒绝拆除，不得删除任何节点' };
        }
        const root = scene.getChildByName(ASSEMBLY_ROOT_NAME);
        if (!root) {
            return { ok: true, removed: false, note: '场景里没有预览组装根节点，无需拆除' };
        }
        root.removeFromParent();
        root.destroy();
        if (scene.getChildByName(ASSEMBLY_ROOT_NAME)) {
            return { ok: false, error: '组装根节点删除后仍能查到（' + ASSEMBLY_ROOT_NAME + '），请人工检查 Hierarchy' };
        }
        return { ok: true, removed: true };
    },

    // 只读核对组装根节点下每层实例数（不改场景）。
```
