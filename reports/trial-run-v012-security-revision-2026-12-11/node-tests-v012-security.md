# v0.1.2 安全修订 · Node Mock 测试：新增测试代码、执行命令、原始输出

> 结论：**67 项断言全部通过，0 失败**（旧测试 T2–T7 的 47 项全部保留并通过；
> 本轮新增 T8 菜单②场景安全门 20 项，全部通过）。
> **这不是 Creator 实机测试。** 见文末“覆盖范围与不证明的事”。

## 一、执行命令

```bash
# 1. 语法检查与 JSON 解析（在扩展目录内）
node --check main.js
node --check scene.js
node -e "JSON.parse(require('fs').readFileSync('package.json','utf8')); JSON.parse(require('fs').readFileSync('layout-trial.json','utf8')); console.log('package.json + layout-trial.json: OK')"

# 2. 模块加载测试（load-test.js 放在扩展目录内临时执行，测完即删）
node load-test.js

# 3. Mock 测试（含 T8 菜单②场景安全门；测试文件为 run-tests-v012-sec.js）
node run-tests-v012-sec.js
```

## 二、新增测试代码（run-tests-v012-sec.js，完整）

> 与上一轮测试文件（47 项，`run-tests.js`）的差异只有 4 处（`diff` 可查）：
> ① 文件头注释说明新增 T8；② ping 桩增加 `cfg.ping` 四种模式
> （`throw` / `no-scene` / `incomplete` / `empty-name`，默认行为不变）；
> ③ 测试导出增加 `disassembleRun` 与 `disassembleRunImpl`；
> ④ 追加 T8 测试组（20 项断言）。T2–T7 的测试代码一字未动。

```js
// Node 测试：试验扩展 ylgj-scene-trial v0.1.2 安全修订（Mock 测试，不是 Creator 实机测试）
// 本轮新增 T8：菜单②场景安全门（主进程 ping 检查 + scene.js removeAssembly 独立检查）。
// 旧测试 T2–T7 一字未动（47 项断言全部保留），只追加 T8。
// 做法：用 vm 加载同一份 main.js / scene.js 源码（仅追加一行测试用导出，
// 被测文件本身未改），Editor 全局打桩，path/fs 做 Windows 路径翻译，
// 场景桥（asset-db / scene）全部桩模拟，工程文件用 /tmp 下的假工程。
// 不证明：真实 Creator 行为、真实 scene:create-prefab、真实 asset-db、
// 真实 .meta 结构、真实编辑器运行。scene.js 本身除 T7 外未执行。
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const MAIN_JS = '/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/level1-scene-landing-2026-12-11/line-b/trial/ylgj-scene-trial/main.js';
const SCENE_JS = '/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/level1-scene-landing-2026-12-11/line-b/trial/ylgj-scene-trial/scene.js';
const LAYOUT_JSON = '/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/level1-scene-landing-2026-12-11/line-b/trial/ylgj-scene-trial/layout-trial.json';
const TESTROOT = '/tmp/v012-tests';

const GLB_UUID = '11111111-1111-4111-8111-111111111111';
const MESH_UUID = '22222222-2222-4222-8222-222222222222';
const PREFAB_UUID = '33333333-3333-4333-8333-333333333333';
const NODE_UUID = '44444444-4444-4444-8444-444444444444';
const REG = 'D:\\桌面文件\\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\\yang-liao-ge-jiang-v2-sheep-test';
const EXT_WIN = REG + '\\extensions\\ylgj-scene-trial';

// ---- 假 Prefab 文件内容（模拟编辑器执行 scene:create-prefab 后生成的文件） ----
// 须通过 verifyPrefabFile 六项校验：cc.Prefab 数组、_mesh 引用指向 GLB、
// @sub 在 .meta subMetas 内、__expectedType__ 含 Mesh、网格所属节点名为 ground-v4。
const FAKE_PREFAB = [
  { __type__: 'cc.Prefab', _name: 'ground-v4' },
  { __type__: 'cc.Node', _name: 'ground-v4', _components: [{ __id__: 2 }] },
  { __type__: 'cc.MeshRenderer', _mesh: { __uuid__: GLB_UUID + '@abc12', __expectedType__: 'cc.Mesh' } },
];

function buildFakeProj(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  const lv = path.join(dir, 'assets', 'resources', 'level1');
  fs.mkdirSync(lv, { recursive: true });
  // 20 字节合法 glTF 2.0 文件头：magic 'glTF'、版本 2、头内长度 == 文件大小
  const glb = Buffer.alloc(20);
  glb.write('glTF', 0, 'ascii');
  glb.writeUInt32LE(2, 4);
  glb.writeUInt32LE(20, 8);
  fs.writeFileSync(path.join(lv, 'ground-v4.glb'), glb);
  fs.writeFileSync(path.join(lv, 'ground-v4.glb.meta'), JSON.stringify({ uuid: GLB_UUID, subMetas: { '@abc12': { uuid: MESH_UUID } } }, null, 2));
  return lv;
}
function buildFakeExt(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(LAYOUT_JSON, path.join(dir, 'layout-trial.json'));
}

// ---- path / fs 翻译垫片：模块内写 Windows 路径，实际读写 /tmp 假工程 ----
const pathShim = {
  join: function () {
    const parts = [];
    for (let i = 0; i < arguments.length; i++) {
      if (arguments[i]) { parts.push(arguments[i]); }
    }
    return parts.join('\\');
  },
  normalize: function (p) { return String(p).replace(/\//g, '\\').replace(/\\{2,}/g, '\\'); },
};
function makeFsShim(fakeProj, fakeExt) {
  function xlate(p) {
    if (typeof p !== 'string') { return p; }
    const low = p.toLowerCase();
    if (low.startsWith(EXT_WIN.toLowerCase())) { return path.join(fakeExt, p.slice(EXT_WIN.length).replace(/^\\+/, '').replace(/\\/g, '/')); }
    if (low.startsWith(REG.toLowerCase())) { return path.join(fakeProj, p.slice(REG.length).replace(/^\\+/, '').replace(/\\/g, '/')); }
    return p;
  }
  return {
    existsSync: (p) => fs.existsSync(xlate(p)),
    readFileSync: (p, enc) => fs.readFileSync(xlate(p), enc),
    writeFileSync: (p, data, enc) => fs.writeFileSync(xlate(p), data, enc),
    unlinkSync: (p) => fs.unlinkSync(xlate(p)),
    readdirSync: (p) => fs.readdirSync(xlate(p)),
  };
}

// ---- Editor 桩：asset-db / scene 桥 / Ipc 全部模拟，行为按 cfg 配置 ----
function makeEditor(cfg, fakeProj) {
  const calls = [];
  const state = { tempNodeExists: false, assemblyRootExists: false };
  const editor = {
    calls: calls,
    state: state,
    Project: { path: REG },
    Ipc: {
      sendToPanel: function (panel, msg, nodeUuid, targetUrl) {
        calls.push({ ch: 'ipc', panel: panel, msg: msg, nodeUuid: nodeUuid, targetUrl: targetUrl });
        if (msg === 'scene:create-prefab') {
          // 模拟编辑器生成 Prefab 文件
          fs.writeFileSync(path.join(fakeProj, 'assets', 'resources', 'level1', 'ground-v4.prefab'), JSON.stringify(FAKE_PREFAB));
        }
      },
    },
    Message: {
      request: async function (ch, method) {
        const args = Array.prototype.slice.call(arguments, 2);
        calls.push({ ch: ch, method: method, args: args });
        if (ch === 'asset-db' && method === 'query-asset-info') {
          const url = args[0] || '';
          if (url.endsWith('ground-v4.glb')) { return cfg.glbAsset === false ? null : { uuid: GLB_UUID }; }
          if (url.endsWith('ground-v4.prefab')) {
            const exists = fs.existsSync(path.join(fakeProj, 'assets', 'resources', 'level1', 'ground-v4.prefab'));
            return exists ? { uuid: PREFAB_UUID } : null;
          }
          return null;
        }
        if (ch === 'asset-db' && method === 'refresh-asset') { return null; }
        if (ch === 'scene' && method === 'execute-scene-script') {
          const p = args[0] || {};
          if (p.method === 'ping') {
            const pm = cfg.ping || 'ok';
            if (pm === 'throw') { throw new Error('模拟 ping 无响应'); }
            if (pm === 'no-scene') { return { hasScene: false }; }
            if (pm === 'incomplete') { return { hasScene: true, childCount: 0 }; }
            if (pm === 'empty-name') { return { hasScene: true, sceneName: '', childCount: 0 }; }
            return { hasScene: true, sceneName: cfg.pingSceneName || 'level1-assembly-preview', childCount: 0 };
          }
          if (p.method === 'createModelNode') { state.tempNodeExists = true; return { ok: true, uuid: NODE_UUID, via: 'createNode' }; }
          if (p.method === 'removeNode') {
            const mode = cfg.removeNode || 'ok-removed';
            if (mode === 'throw') { throw new Error('模拟场景脚本无响应'); }
            if (mode === 'fail') { return { ok: false, error: '模拟删除失败：节点被锁定' }; }
            if (mode === 'unclear') { return null; }
            if (mode === 'already-gone') { state.tempNodeExists = false; return { ok: true, removed: false, note: '场景里已没有该节点' }; }
            state.tempNodeExists = false; return { ok: true, removed: true };
          }
          if (p.method === 'placeAssembly') {
            const mode = cfg.placeAssembly || 'ok-6';
            if (mode === 'throw') { throw new Error('模拟 placeAssembly 抛错'); }
            if (mode === 'fail') { return { ok: false, error: '模拟组装失败' }; }
            if (mode === 'placed-4') { return { ok: true, placed: 4, expected: 6, layerCounts: { L2: 4 }, errors: [{ id: 'terrain-g1-2', error: '模拟失败' }] }; }
            state.assemblyRootExists = true; return { ok: true, placed: 6, expected: 6, layerCounts: { L2: 6 }, errors: [] };
          }
          if (p.method === 'removeAssembly') {
            const mode = cfg.removeAssembly || 'ok';
            if (mode === 'throw') { throw new Error('模拟 removeAssembly 抛错'); }
            if (mode === 'fail') { return { ok: false, error: '模拟拆除失败：根节点被锁定' }; }
            state.assemblyRootExists = false; return { ok: true, removed: true };
          }
          return null;
        }
        return null;
      },
      send: async function (ch, method) {
        calls.push({ ch: ch, method: method, via: 'send' });
        return null;
      },
    },
  };
  return editor;
}

// ---- vm 加载器：加载同一份 main.js 源码，仅追加测试用导出行 ----
function loadMain(cfg, opts) {
  opts = opts || {};
  const fakeProj = path.join(TESTROOT, opts.tag + '-proj');
  const fakeExt = path.join(TESTROOT, opts.tag + '-ext');
  buildFakeProj(fakeProj);
  buildFakeExt(fakeExt);
  const logs = [];
  const capConsole = {
    log: function () { logs.push('[log] ' + Array.prototype.join.call(arguments, ' ')); },
    warn: function () { logs.push('[warn] ' + Array.prototype.join.call(arguments, ' ')); },
    error: function () { logs.push('[error] ' + Array.prototype.join.call(arguments, ' ')); },
  };
  const editor = makeEditor(cfg, fakeProj);
  const extWin = opts.missingExt ? EXT_WIN + '-MISSING' : EXT_WIN;
  const shimRequire = function (spec) {
    if (spec === 'fs') { return makeFsShim(fakeProj, fakeExt); }
    if (spec === 'path') { return pathShim; }
    return require(spec);
  };
  const mod = { exports: {}, paths: [] };
  const sandbox = {
    console: capConsole, setTimeout: setTimeout, clearTimeout: clearTimeout,
    Editor: editor, require: shimRequire, module: mod, __dirname: extWin,
    __filename: extWin + '\\main.js',
  };
  sandbox.exports = mod.exports;
  sandbox.global = sandbox;
  vm.createContext(sandbox);
  const src = fs.readFileSync(MAIN_JS, 'utf8') +
    '\n;module.exports.__test = { withLock: withLock, cleanupSceneNode: cleanupSceneNode, runList: runList, trialRunImpl: trialRunImpl, rollbackAssembly: rollbackAssembly, createOnePrefab: createOnePrefab, assemblePreview: assemblePreview, projectGuard: projectGuard, disassembleRun: disassembleRun, disassembleRunImpl: disassembleRunImpl, isLocked: function () { return runningMethod !== null; } };';
  vm.runInContext(src, sandbox, { filename: 'main.js' });
  return { mod: mod, logs: logs, editor: editor, fakeProj: fakeProj, fakeExt: fakeExt };
}

// ---- 断言 ----
let PASS = 0, FAIL = 0;
function check(name, cond, extra) {
  if (cond) { PASS++; console.log('PASS: ' + name); }
  else { FAIL++; console.log('FAIL: ' + name + (extra ? ' -- ' + extra : '')); }
}
function hasLog(logs, sub) { return logs.some(function (l) { return l.indexOf(sub) !== -1; }); }
function countCalls(editor, method) {
  return editor.calls.filter(function (c) { return c.args && c.args[0] && c.args[0].method === method; }).length;
}

async function main() {
  // ===== T2：withLock 异常捕获 =====
  {
    console.log('\n--- T2 withLock 异常捕获 ---');
    const t = loadMain({}, { tag: 't2' });
    const test = t.mod.exports.__test;
    let ran2 = false;
    await test.withLock('testMethod', async function () { throw new Error('模拟未预期异常 XYZ'); });
    check('T2-1 抛错后 withLock 的 Promise 正常落定（不向外抛）', true);
    check('T2-2 Console 有 [PrefabAuto] 错误日志', hasLog(t.logs, '[PrefabAuto]'), t.logs.join(' | '));
    check('T2-3 日志含方法名 testMethod', hasLog(t.logs, '[testMethod]'));
    check('T2-4 日志含“未预期异常”和原始错误消息', hasLog(t.logs, '未预期异常') && hasLog(t.logs, '模拟未预期异常 XYZ'));
    check('T2-5 抛错后运行锁已释放（isLocked=false）', test.isLocked() === false);
    await test.withLock('testMethod2', async function () { ran2 = true; });
    check('T2-6 锁释放后第二次调用能正常执行', ran2 === true);
    console.log('  T2 捕获到的日志：');
    t.logs.forEach(function (l) { console.log('    ' + l); });
  }

  // ===== T3：cleanupSceneNode 六种返回 =====
  {
    console.log('\n--- T3 cleanupSceneNode 返回结果 ---');
    const cases = [
      { mode: 'ok-removed', expectOk: true, expectRemoved: true, label: '删除成功' },
      { mode: 'already-gone', expectOk: true, expectRemoved: false, label: '节点本来就不存在' },
      { mode: 'fail', expectOk: false, expectRemoved: false, label: '删除失败' },
      { mode: 'throw', expectOk: false, expectRemoved: false, label: '场景脚本无响应（抛错）' },
      { mode: 'unclear', expectOk: false, expectRemoved: false, label: '返回状态不明确（null）' },
    ];
    for (let i = 0; i < cases.length; i++) {
      const c = cases[i];
      const t = loadMain({ removeNode: c.mode }, { tag: 't3-' + i });
      const test = t.mod.exports.__test;
      const r = await test.cleanupSceneNode('ground-v4', NODE_UUID);
      check('T3-' + c.label + ' -> ok=' + c.expectOk + ', removed=' + c.expectRemoved, r.ok === c.expectOk && r.removed === c.expectRemoved, JSON.stringify(r));
      if (!c.expectOk) { check('T3-' + c.label + ' 失败时 reason 非空', typeof r.reason === 'string' && r.reason.length > 0, JSON.stringify(r)); }
    }
    // nodeUuid 为空：无需清理，算通过
    const t0 = loadMain({}, { tag: 't3-null' });
    const r0 = await t0.mod.exports.__test.cleanupSceneNode('ground-v4', null);
    check('T3-nodeUuid 为空 -> ok=true（无需清理）', r0.ok === true && r0.removed === false, JSON.stringify(r0));
  }

  // ===== T4：createOnePrefab 清理门（清理失败不得 ok=true） =====
  {
    console.log('\n--- T4 createOnePrefab 临时节点清理门 ---');
    // 对照组：删除成功 -> ok=true
    const ok1 = loadMain({ removeNode: 'ok-removed' }, { tag: 't4-ok' });
    const r1 = await ok1.mod.exports.__test.createOnePrefab('ground-v4');
    check('T4-1 删除成功时 ok=true', r1.ok === true, JSON.stringify(r1));
    check('T4-2 删除成功时 steps.cleanup.ok=true', r1.steps && r1.steps.cleanup && r1.steps.cleanup.ok === true);
    // 实验组：删除失败 -> ok=false，error 明确提清理未确认，nodeUuid 保留在 steps 里
    const ok2 = loadMain({ removeNode: 'fail' }, { tag: 't4-fail' });
    const r2 = await ok2.mod.exports.__test.createOnePrefab('ground-v4');
    check('T4-3 删除失败时 ok=false（不得设置 ok=true）', r2.ok === false, JSON.stringify(r2));
    check('T4-4 删除失败时 error 含“清理未确认”', typeof r2.error === 'string' && r2.error.indexOf('清理未确认') !== -1, r2.error);
    check('T4-5 删除失败时 steps.cleanup.ok=false', r2.steps && r2.steps.cleanup && r2.steps.cleanup.ok === false);
    check('T4-6 删除失败时 nodeUuid 保留在 steps 里（未被清空）', r2.steps && r2.steps.nodeUuid === NODE_UUID, JSON.stringify(r2.steps));
    check('T4-7 删除失败时日志有 [PrefabAuto] 错误', hasLog(ok2.logs, '[PrefabAuto]'));
    // 实验组2：场景脚本无响应 -> ok=false
    const ok3 = loadMain({ removeNode: 'throw' }, { tag: 't4-throw' });
    const r3 = await ok3.mod.exports.__test.createOnePrefab('ground-v4');
    check('T4-8 场景脚本无响应时 ok=false', r3.ok === false, JSON.stringify(r3));
  }

  // ===== T5：trialRunImpl 组装失败统一回退 =====
  {
    console.log('\n--- T5 trialRunImpl 组装失败统一回退 ---');
    // 5a：placeAssembly 抛错 -> 必须调用 removeAssembly 回退，不写待确认记录
    const a = loadMain({ placeAssembly: 'throw' }, { tag: 't5a' });
    await a.mod.exports.__test.trialRunImpl();
    check('T5a-1 组装抛错时调用了 removeAssembly（统一回退）', countCalls(a.editor, 'removeAssembly') === 1, JSON.stringify(a.editor.calls.map(function (c) { return c.args && c.args[0] && c.args[0].method; })));
    check('T5a-2 组装抛错时未写 trial-pending.json', !fs.existsSync(path.join(a.fakeExt, 'trial-pending.json')));
    check('T5a-3 组装抛错时未输出“试跑全流程通过”', !hasLog(a.logs, '试跑全流程通过'));
    check('T5a-4 组装抛错时日志含“组装步骤异常”（场景桥的抛错被 assemblePreview 接住转为错误返回）', hasLog(a.logs, '组装步骤异常'));
    // “组装步骤抛错”分支是 assemblePreview 本身抛错时的兜底（静态检查：代码里存在该分支且随后调用 rollbackAssembly）
    const mainSrc = fs.readFileSync(MAIN_JS, 'utf8');
    check('T5a-5 代码存在“组装步骤抛错”分支且随后调用 rollbackAssembly（静态检查）', mainSrc.indexOf('组装步骤抛错') !== -1 && mainSrc.indexOf("await rollbackAssembly('组装步骤抛错')") !== -1);
    // 5b：实例数 4 != 6 -> 回退，失败原因明确
    const b = loadMain({ placeAssembly: 'placed-4' }, { tag: 't5b' });
    await b.mod.exports.__test.trialRunImpl();
    check('T5b-1 实例数不符时调用了 removeAssembly', countCalls(b.editor, 'removeAssembly') === 1);
    check('T5b-2 实例数不符时未写 trial-pending.json', !fs.existsSync(path.join(b.fakeExt, 'trial-pending.json')));
    check('T5b-3 实例数不符时日志含“实例数量不符”', hasLog(b.logs, '实例数量不符'));
    // 5c：回退本身失败 -> 明确报告“可能残留”，不写待确认记录
    const c = loadMain({ placeAssembly: 'placed-4', removeAssembly: 'fail' }, { tag: 't5c' });
    await c.mod.exports.__test.trialRunImpl();
    check('T5c-1 回退失败时日志含“可能残留”', hasLog(c.logs, '可能残留'));
    check('T5c-2 回退失败时未写 trial-pending.json', !fs.existsSync(path.join(c.fakeExt, 'trial-pending.json')));
    check('T5c-3 回退失败时未输出“试跑全流程通过”', !hasLog(c.logs, '试跑全流程通过'));
    // 5d：对照组——全流程成功 -> 写待确认记录，输出通过
    const d = loadMain({}, { tag: 't5d' });
    await d.mod.exports.__test.trialRunImpl();
    check('T5d-1 全流程成功时写了 trial-pending.json', fs.existsSync(path.join(d.fakeExt, 'trial-pending.json')));
    check('T5d-2 全流程成功时输出“试跑全流程通过”', hasLog(d.logs, '试跑全流程通过'));
    check('T5d-3 全流程成功时 removeAssembly 恰好调用 1 次（回退演练）', countCalls(d.editor, 'removeAssembly') === 1);
  }

  // ===== T6：runList 报告写入失败必须失败关闭 =====
  {
    console.log('\n--- T6 runList last-run.json 写入失败关闭 ---');
    // __dirname 指向不存在的目录，writeFileSync 必然抛 ENOENT；
    // GLB 查不到，createOnePrefab 快速失败，流程走到报告写入。
    const t = loadMain({ glbAsset: false }, { tag: 't6', missingExt: true });
    const test = t.mod.exports.__test;
    const report = await test.runList(['ground-v4'], 'trial');
    check('T6-1 报告写入失败时 reportWritten=false', report.reportWritten === false, JSON.stringify(report));
    check('T6-2 报告写入失败时日志明确指出“写运行报告失败”', hasLog(t.logs, '写运行报告失败'));
    await test.trialRunImpl();
    // 注意：失败关闭的错误日志本身含“试跑全流程通过不会输出”一句，须用成功行的
    // 完整前缀 '==== 试跑全流程通过' 判定，避免子串误判。
    check('T6-3 报告写入失败时 trialRunImpl 不输出“==== 试跑全流程通过”成功行', !hasLog(t.logs, '==== 试跑全流程通过'));
    check('T6-4 报告写入失败时日志含“未成功写入”', hasLog(t.logs, '未成功写入'));
    check('T6-5 报告写入失败时未写 trial-pending.json', !fs.existsSync(path.join(t.fakeExt, 'trial-pending.json')));
  }

  // ===== T7：scene.js removeNode 删除后复查（假 cc 模块） =====
  {
    console.log('\n--- T7 scene.js removeNode 删除后复查 ---');
    const sceneSrc = fs.readFileSync(SCENE_JS, 'utf8');
    function makeNode(name, uuid) {
      const n = {
        name: name, uuid: uuid, children: [], parent: null, _destroyed: false,
        getChildByName: function (nm) { for (let i = 0; i < this.children.length; i++) { if (this.children[i].name === nm) { return this.children[i]; } } return null; },
        setParent: function (p) { if (this.parent) { const i = this.parent.children.indexOf(this); if (i >= 0) { this.parent.children.splice(i, 1); } } this.parent = p; if (p) { p.children.push(this); } },
        removeFromParent: function () { if (this.parent) { const i = this.parent.children.indexOf(this); if (i >= 0) { this.parent.children.splice(i, 1); } } this.parent = null; },
        destroy: function () { this._destroyed = true; },
      };
      return n;
    }
    function loadScene(root) {
      const ccStub = {
        director: { getScene: function () { return root; } },
        assetManager: { loadAny: function () { } },
        instantiate: function () { return null; },
        Node: function () { return null; },
        Vec3: function (x, y, z) { this.x = x; this.y = y; this.z = z; },
      };
      const mod = { exports: {}, paths: [] };
      const sandbox = {
        console: console, setTimeout: setTimeout, clearTimeout: clearTimeout,
        Editor: { App: { path: 'C:\\Creator' } },
        require: function (spec) { if (spec === 'path') { return pathShim; } if (spec === 'cc') { return ccStub; } return require(spec); },
        module: mod, __dirname: '/fake', __filename: '/fake/scene.js',
      };
      sandbox.exports = mod.exports;
      sandbox.global = sandbox;
      vm.createContext(sandbox);
      vm.runInContext(sceneSrc + '\n;module.exports.__test = { methods: exports.methods };', sandbox, { filename: 'scene.js' });
      return mod.exports.__test.methods;
    }
    // 正常删除：节点从树上脱离，复查查不到 -> ok:true, removed:true
    const root1 = makeNode('level1-assembly-preview', 'scene-root-uuid');
    const tmp1 = makeNode('ground-v4', NODE_UUID);
    tmp1.setParent(root1);
    const m1 = loadScene(root1);
    const r1 = m1.removeNode('ground-v4', NODE_UUID);
    check('T7-1 正常删除 -> ok=true, removed=true', r1.ok === true && r1.removed === true, JSON.stringify(r1));
    check('T7-2 删除后节点确实不在树里', root1.children.length === 0);
    // 破坏 removeFromParent：节点仍在树里，复查查到 -> ok=false
    const root2 = makeNode('level1-assembly-preview', 'scene-root-uuid');
    const tmp2 = makeNode('ground-v4', NODE_UUID);
    tmp2.setParent(root2);
    tmp2.removeFromParent = function () { /* 模拟删除失效：不脱离父节点 */ };
    const m2 = loadScene(root2);
    const r2 = m2.removeNode('ground-v4', NODE_UUID);
    check('T7-3 删除后复查仍在树里 -> ok=false', r2.ok === false, JSON.stringify(r2));
    check('T7-4 复查失败时 error 含“仍在场景树里”', typeof r2.error === 'string' && r2.error.indexOf('仍在场景树里') !== -1, r2.error);
    // 节点本来就不存在 -> ok:true, removed:false
    const root3 = makeNode('level1-assembly-preview', 'scene-root-uuid');
    const m3 = loadScene(root3);
    const r3 = m3.removeNode('ground-v4', NODE_UUID);
    check('T7-5 节点本来就不存在 -> ok=true, removed=false', r3.ok === true && r3.removed === false, JSON.stringify(r3));
  }


  // ===== T8：菜单②场景安全门（安全修订新增） =====
  {
    console.log('\n--- T8 菜单②场景安全门 ---');
    // 8a：预览场景 -> 允许拆除（走菜单入口 disassembleRun，经 withLock）
    const a = loadMain({ pingSceneName: 'level1-assembly-preview' }, { tag: 't8a' });
    await a.mod.exports.__test.disassembleRun();
    check('T8a-1 预览场景：允许调用 removeAssembly（恰好 1 次）', countCalls(a.editor, 'removeAssembly') === 1, JSON.stringify(a.editor.calls.map(function (c) { return c.args && c.args[0] && c.args[0].method; })));
    check('T8a-2 预览场景：日志输出“预览组装已拆除”', hasLog(a.logs, '预览组装已拆除'));
    check('T8a-3 预览场景：日志不含“拆除已拒绝”', !hasLog(a.logs, '拆除已拒绝'));
    // 8b：游戏场景 level1-first-stubborn -> 拒绝，removeAssembly 必须 0 次
    const b = loadMain({ pingSceneName: 'level1-first-stubborn' }, { tag: 't8b' });
    await b.mod.exports.__test.disassembleRun();
    check('T8b-1 游戏场景：removeAssembly 调用次数为 0', countCalls(b.editor, 'removeAssembly') === 0, JSON.stringify(b.editor.calls.map(function (c) { return c.args && c.args[0] && c.args[0].method; })));
    check('T8b-2 游戏场景：日志含“拆除已拒绝”', hasLog(b.logs, '拆除已拒绝'));
    check('T8b-3 游戏场景：日志点名当前场景 level1-first-stubborn', hasLog(b.logs, 'level1-first-stubborn'));
    // 8c：无场景（ping 返回 hasScene:false）-> 拒绝，removeAssembly 必须 0 次
    const c = loadMain({ ping: 'no-scene' }, { tag: 't8c' });
    await c.mod.exports.__test.disassembleRun();
    check('T8c-1 无场景：removeAssembly 调用次数为 0', countCalls(c.editor, 'removeAssembly') === 0);
    check('T8c-2 无场景：日志含“拆除已拒绝”', hasLog(c.logs, '拆除已拒绝'));
    // 8d：ping 抛错（场景脚本无响应）-> 拒绝，removeAssembly 必须 0 次
    const d = loadMain({ ping: 'throw' }, { tag: 't8d' });
    await d.mod.exports.__test.disassembleRun();
    check('T8d-1 ping 抛错：removeAssembly 调用次数为 0', countCalls(d.editor, 'removeAssembly') === 0);
    check('T8d-2 ping 抛错：日志含“拆除已拒绝”和“无响应”', hasLog(d.logs, '拆除已拒绝') && hasLog(d.logs, '无响应'));
    // 8e：ping 返回不完整（有 hasScene 但无 sceneName）-> 拒绝，removeAssembly 必须 0 次
    const e = loadMain({ ping: 'incomplete' }, { tag: 't8e' });
    await e.mod.exports.__test.disassembleRun();
    check('T8e-1 ping 不完整：removeAssembly 调用次数为 0', countCalls(e.editor, 'removeAssembly') === 0);
    check('T8e-2 ping 不完整：日志含“拆除已拒绝”和“不完整”', hasLog(e.logs, '拆除已拒绝') && hasLog(e.logs, '不完整'));
    // 8e2：ping 返回空场景名 -> 同样拒绝
    const e2 = loadMain({ ping: 'empty-name' }, { tag: 't8e2' });
    await e2.mod.exports.__test.disassembleRun();
    check('T8e2-1 ping 空场景名：removeAssembly 调用次数为 0', countCalls(e2.editor, 'removeAssembly') === 0);
    check('T8e2-2 ping 空场景名：日志含“拆除已拒绝”', hasLog(e2.logs, '拆除已拒绝'));
    // 8f/8g/8h：直接调用 scene.js removeAssembly（第二层独立防护，不依赖主进程）
    // 复用 T7 的假 cc 模块与假场景树（root.name 即场景名）
    const sceneSrc = fs.readFileSync(SCENE_JS, 'utf8');
    function makeNode2(name, uuid) {
      const n = {
        name: name, uuid: uuid, children: [], parent: null, _destroyed: false,
        getChildByName: function (nm) { for (let i = 0; i < this.children.length; i++) { if (this.children[i].name === nm) { return this.children[i]; } } return null; },
        setParent: function (p) { if (this.parent) { const i = this.parent.children.indexOf(this); if (i >= 0) { this.parent.children.splice(i, 1); } } this.parent = p; if (p) { p.children.push(this); } },
        removeFromParent: function () { if (this.parent) { const i = this.parent.children.indexOf(this); if (i >= 0) { this.parent.children.splice(i, 1); } } this.parent = null; },
        destroy: function () { this._destroyed = true; },
      };
      return n;
    }
    function loadScene2(root) {
      const ccStub = {
        director: { getScene: function () { return root; } },
        assetManager: { loadAny: function () { } },
        instantiate: function () { return null; },
        Node: function () { return null; },
        Vec3: function (x, y, z) { this.x = x; this.y = y; this.z = z; },
      };
      const mod = { exports: {}, paths: [] };
      const sandbox = {
        console: console, setTimeout: setTimeout, clearTimeout: clearTimeout,
        Editor: { App: { path: 'C:\\Creator' } },
        require: function (spec) { if (spec === 'path') { return pathShim; } if (spec === 'cc') { return ccStub; } return require(spec); },
        module: mod, __dirname: '/fake', __filename: '/fake/scene.js',
      };
      sandbox.exports = mod.exports;
      sandbox.global = sandbox;
      vm.createContext(sandbox);
      vm.runInContext(sceneSrc + '\n;module.exports.__test = { methods: exports.methods };', sandbox, { filename: 'scene.js' });
      return mod.exports.__test.methods;
    }
    // 8f：游戏场景里有组装根节点 -> 直接调 removeAssembly 也必须拒绝，节点还在
    const rootF = makeNode2('level1-first-stubborn', 'scene-root-uuid');
    const asmF = makeNode2('Level1_Assembly_Preview', 'asm-root-uuid');
    asmF.setParent(rootF);
    const mF = loadScene2(rootF);
    const rF = mF.removeAssembly();
    check('T8f-1 游戏场景直接调 removeAssembly -> ok=false', rF.ok === false, JSON.stringify(rF));
    check('T8f-2 游戏场景直接调 removeAssembly -> 组装根节点仍在场景里（未删除）', rootF.children.length === 1 && rootF.children[0].name === 'Level1_Assembly_Preview');
    check('T8f-3 游戏场景直接调 removeAssembly -> error 含“拒绝拆除”', typeof rF.error === 'string' && rF.error.indexOf('拒绝拆除') !== -1, rF.error);
    // 8g：预览场景里有组装根节点 -> 允许删除（对照组）
    const rootG = makeNode2('level1-assembly-preview', 'scene-root-uuid');
    const asmG = makeNode2('Level1_Assembly_Preview', 'asm-root-uuid');
    asmG.setParent(rootG);
    const mG = loadScene2(rootG);
    const rG = mG.removeAssembly();
    check('T8g-1 预览场景直接调 removeAssembly -> ok=true, removed=true', rG.ok === true && rG.removed === true, JSON.stringify(rG));
    check('T8g-2 预览场景直接调 removeAssembly -> 组装根节点已不在场景里', rootG.children.length === 0);
    // 8h：游戏场景里没有组装根节点 -> 也必须返回失败（场景名检查在“无节点”分支之前）
    const rootH = makeNode2('level1-first-stubborn', 'scene-root-uuid');
    const mH = loadScene2(rootH);
    const rH = mH.removeAssembly();
    check('T8h-1 游戏场景无组装根节点 -> 仍返回 ok=false（不因“无需拆除”而放行）', rH.ok === false, JSON.stringify(rH));
  }

  console.log('\n===== 汇总 =====');
  console.log('PASS: ' + PASS + '  FAIL: ' + FAIL);
  if (FAIL > 0) { process.exitCode = 1; }
}

main().catch(function (e) { console.error('测试脚本本身抛错：', e); process.exit(1); });
```

## 三、语法检查与加载测试原始输出

```
=== node --check ===
main.js: OK
scene.js: OK
=== JSON parse ===
package.json + layout-trial.json: OK
=== load test ===
LOAD OK, methods: [ 'trialRun', 'disassembleRun', 'confirmTrial', 'resetAll' ]
ALL 4 METHODS ARE FUNCTIONS
exit=0
=== file stats ===
 1097 main.js
  261 scene.js
 1358 total
af9182a1246b828acc2b1beb87f4d0768d98f50efc7a0f75985ea309c5b2090c  main.js
1009123c922c0709227a0a595107260744f06cf72ae0dae751e0a3328ec4a1ff  scene.js
4ce858524df564afc2cb089b8d2e10601e8f83d09cbbdbc179ffa3d9ffbb3813  package.json
0a8f326e1da7c944fbb6c637f6ba807f5f2fa4be685bfa3d0d6f60f80d88b635  layout-trial.json
```

## 四、Mock 测试原始输出（run-tests-v012-sec.js）

```

--- T2 withLock 异常捕获 ---
PASS: T2-1 抛错后 withLock 的 Promise 正常落定（不向外抛）
PASS: T2-2 Console 有 [PrefabAuto] 错误日志
PASS: T2-3 日志含方法名 testMethod
PASS: T2-4 日志含“未预期异常”和原始错误消息
PASS: T2-5 抛错后运行锁已释放（isLocked=false）
PASS: T2-6 锁释放后第二次调用能正常执行
  T2 捕获到的日志：
    [error] [PrefabAuto] [testMethod] 未预期异常：模拟未预期异常 XYZ（运行锁已释放；请把 Console 日志与 last-run.json 发回来排查，不要重复点击）。

--- T3 cleanupSceneNode 返回结果 ---
PASS: T3-删除成功 -> ok=true, removed=true
PASS: T3-节点本来就不存在 -> ok=true, removed=false
PASS: T3-删除失败 -> ok=false, removed=false
PASS: T3-删除失败 失败时 reason 非空
PASS: T3-场景脚本无响应（抛错） -> ok=false, removed=false
PASS: T3-场景脚本无响应（抛错） 失败时 reason 非空
PASS: T3-返回状态不明确（null） -> ok=false, removed=false
PASS: T3-返回状态不明确（null） 失败时 reason 非空
PASS: T3-nodeUuid 为空 -> ok=true（无需清理）

--- T4 createOnePrefab 临时节点清理门 ---
PASS: T4-1 删除成功时 ok=true
PASS: T4-2 删除成功时 steps.cleanup.ok=true
PASS: T4-3 删除失败时 ok=false（不得设置 ok=true）
PASS: T4-4 删除失败时 error 含“清理未确认”
PASS: T4-5 删除失败时 steps.cleanup.ok=false
PASS: T4-6 删除失败时 nodeUuid 保留在 steps 里（未被清空）
PASS: T4-7 删除失败时日志有 [PrefabAuto] 错误
PASS: T4-8 场景脚本无响应时 ok=false

--- T5 trialRunImpl 组装失败统一回退 ---
PASS: T5a-1 组装抛错时调用了 removeAssembly（统一回退）
PASS: T5a-2 组装抛错时未写 trial-pending.json
PASS: T5a-3 组装抛错时未输出“试跑全流程通过”
PASS: T5a-4 组装抛错时日志含“组装步骤异常”（场景桥的抛错被 assemblePreview 接住转为错误返回）
PASS: T5a-5 代码存在“组装步骤抛错”分支且随后调用 rollbackAssembly（静态检查）
PASS: T5b-1 实例数不符时调用了 removeAssembly
PASS: T5b-2 实例数不符时未写 trial-pending.json
PASS: T5b-3 实例数不符时日志含“实例数量不符”
PASS: T5c-1 回退失败时日志含“可能残留”
PASS: T5c-2 回退失败时未写 trial-pending.json
PASS: T5c-3 回退失败时未输出“试跑全流程通过”
PASS: T5d-1 全流程成功时写了 trial-pending.json
PASS: T5d-2 全流程成功时输出“试跑全流程通过”
PASS: T5d-3 全流程成功时 removeAssembly 恰好调用 1 次（回退演练）

--- T6 runList last-run.json 写入失败关闭 ---
PASS: T6-1 报告写入失败时 reportWritten=false
PASS: T6-2 报告写入失败时日志明确指出“写运行报告失败”
PASS: T6-3 报告写入失败时 trialRunImpl 不输出“==== 试跑全流程通过”成功行
PASS: T6-4 报告写入失败时日志含“未成功写入”
PASS: T6-5 报告写入失败时未写 trial-pending.json

--- T7 scene.js removeNode 删除后复查 ---
PASS: T7-1 正常删除 -> ok=true, removed=true
PASS: T7-2 删除后节点确实不在树里
PASS: T7-3 删除后复查仍在树里 -> ok=false
PASS: T7-4 复查失败时 error 含“仍在场景树里”
PASS: T7-5 节点本来就不存在 -> ok=true, removed=false

--- T8 菜单②场景安全门 ---
PASS: T8a-1 预览场景：允许调用 removeAssembly（恰好 1 次）
PASS: T8a-2 预览场景：日志输出“预览组装已拆除”
PASS: T8a-3 预览场景：日志不含“拆除已拒绝”
PASS: T8b-1 游戏场景：removeAssembly 调用次数为 0
PASS: T8b-2 游戏场景：日志含“拆除已拒绝”
PASS: T8b-3 游戏场景：日志点名当前场景 level1-first-stubborn
PASS: T8c-1 无场景：removeAssembly 调用次数为 0
PASS: T8c-2 无场景：日志含“拆除已拒绝”
PASS: T8d-1 ping 抛错：removeAssembly 调用次数为 0
PASS: T8d-2 ping 抛错：日志含“拆除已拒绝”和“无响应”
PASS: T8e-1 ping 不完整：removeAssembly 调用次数为 0
PASS: T8e-2 ping 不完整：日志含“拆除已拒绝”和“不完整”
PASS: T8e2-1 ping 空场景名：removeAssembly 调用次数为 0
PASS: T8e2-2 ping 空场景名：日志含“拆除已拒绝”
PASS: T8f-1 游戏场景直接调 removeAssembly -> ok=false
PASS: T8f-2 游戏场景直接调 removeAssembly -> 组装根节点仍在场景里（未删除）
PASS: T8f-3 游戏场景直接调 removeAssembly -> error 含“拒绝拆除”
PASS: T8g-1 预览场景直接调 removeAssembly -> ok=true, removed=true
PASS: T8g-2 预览场景直接调 removeAssembly -> 组装根节点已不在场景里
PASS: T8h-1 游戏场景无组装根节点 -> 仍返回 ok=false（不因“无需拆除”而放行）

===== 汇总 =====
PASS: 67  FAIL: 0
```

## 五、断言统计

| 测试组 | 内容 | 断言数 | 结果 |
|---|---|---|---|
| T2 | withLock 异常捕获（旧） | 6 | 通过 |
| T3 | cleanupSceneNode 六种返回（旧） | 11 | 通过 |
| T4 | createOnePrefab 清理门（旧） | 8 | 通过 |
| T5 | trialRunImpl 组装失败统一回退（旧） | 12 | 通过 |
| T6 | runList 报告写入失败关闭（旧） | 5 | 通过 |
| T7 | scene.js removeNode 删除后复查（旧） | 5 | 通过 |
| T8a | 菜单②在预览场景：允许拆除 | 3 | 通过 |
| T8b | 菜单②在游戏场景：拒绝，removeAssembly 0 次 | 3 | 通过 |
| T8c | 菜单②无场景：拒绝，removeAssembly 0 次 | 2 | 通过 |
| T8d | 菜单② ping 抛错：拒绝，removeAssembly 0 次 | 2 | 通过 |
| T8e | 菜单② ping 不完整：拒绝，removeAssembly 0 次 | 2 | 通过 |
| T8e2 | 菜单② ping 空场景名：拒绝，removeAssembly 0 次 | 2 | 通过 |
| T8f | 直接调 scene.js removeAssembly（游戏场景）：拒绝，节点仍在 | 3 | 通过 |
| T8g | 直接调 scene.js removeAssembly（预览场景）：允许，节点已删 | 2 | 通过 |
| T8h | 直接调 scene.js removeAssembly（游戏场景无根节点）：仍拒绝 | 1 | 通过 |
| **合计** | | **67** | **全部通过** |

## 六、覆盖范围与不证明的事

**测试方法：** 与上一轮相同（Node `vm` 加载同一份源码、Editor 打桩、
Windows 路径翻译垫片、场景桥桩模拟、`/tmp` 下假工程）；新增 T8 的
ping 四种模式只改桩的返回值，旧测试走默认分支，行为不变。
T8f–T8h 复用 T7 的假 `cc` 模块与假场景树（root.name 即场景名），
直接执行 `scene.js` 的 `removeAssembly`。

**不证明：** 真实 Creator 编辑器行为、真实 `scene:create-prefab` 消息、
真实 asset-db、真实 `.meta` 文件结构、真实编辑器内 Node 的 destroy
时序、真实 `director.getScene()` 在编辑器里的返回值、Windows 文件系统
与权限、真机运行。Mock 只能证明代码对“符合假设的输入”行为正确，
不能证明假设本身符合真实工程。菜单②在真实 Creator 里的表现，
须等 ChatGPT 审核通过后的 Windows 试跑揭示——本轮不批准安装或试跑。
