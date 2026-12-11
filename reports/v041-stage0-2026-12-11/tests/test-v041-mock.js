'use strict';
// v0.4.1 阶段 0 Mock 测试：假 Editor + 假工程目录，真实加载扩展副本运行。
// Mock ≠ Creator 实机验证。
const fs = require('fs');
const path = require('path');
const os = require('os');

const EXT_SRC = path.join(__dirname, '..', 'ylgj-prefab-auto');
const REG_PATH = 'D:\\桌面文件\\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\\yang-liao-ge-jiang-v2-sheep-test';
const G = '11111111-1111-4111-8111-111111111111'; // 合成 GLB 主 uuid
const P = '22222222-2222-4222-8222-222222222222'; // 合成 Prefab uuid A
const P2 = '33333333-3333-4333-8333-333333333333'; // 合成 Prefab uuid B

let pass = 0, fail = 0;
function check(id, label, cond, extra) {
  process.stdout.write((cond ? 'PASS' : 'FAIL') + ' ' + id + ' ' + label + (extra ? ' :: ' + extra : '') + '\n');
  if (cond) pass++; else fail++;
}

// 每场景独立 tmp：扩展副本 + 假工程（目录名含反斜杠，模拟 Windows 登记路径）
function makeEnv() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'v041-'));
  const ext = path.join(root, 'ext');
  fs.mkdirSync(ext);
  for (const f of fs.readdirSync(EXT_SRC)) fs.copyFileSync(path.join(EXT_SRC, f), path.join(ext, f));
  const proj = path.join(root, REG_PATH);
  const level1 = path.join(proj, 'assets', 'resources', 'level1');
  fs.mkdirSync(level1, { recursive: true });
  return { root, ext, proj, level1, logs: [], assetDb: {}, sceneCalls: [], refreshCount: 0, sceneName: 'level1-assembly-preview' };
}
function loadExt(env, projectPath) { process.chdir(env.root);
  const logs = env.logs;
  global.Editor = {
    Project: { path: projectPath || REG_PATH },
    App: { path: env.root },
    Message: {
      request: async (target, msg, arg) => {
        if (target === 'asset-db' && msg === 'query-asset-info') {
          const u = env.assetDb[arg];
          return u ? { uuid: u } : null;
        }
        if (target === 'asset-db' && msg === 'refresh-asset') {
          env.refreshCount++;
          if (env.onRefresh) env.onRefresh(arg);
          return true;
        }
        if (target === 'scene') {
          env.sceneCalls.push({ method: arg.method, args: arg.args });
          if (arg.method === 'ping') return { hasScene: true, sceneName: env.sceneName };
          if (arg.method === 'createModelNode') return { ok: true, uuid: 'node-1', via: 'mock' };
          if (arg.method === 'removeNode') return { ok: true, removed: true };
          if (arg.method === 'removeAssembly') return { ok: true, removed: true };
          if (arg.method === 'placeAssembly') {
            env.placements = arg.args[0];
            const lc = {};
            for (const p of env.placements) lc[p.layer] = (lc[p.layer] || 0) + 1;
            return { ok: true, placed: env.placements.length, layerCounts: lc };
          }
        }
        return null;
      },
    },
    Ipc: { sendToPanel: (panel, msg, nodeUuid, url) => { env.createPrefabSent = { nodeUuid, url }; if (env.onCreatePrefab) env.onCreatePrefab(url); } },
  };
  const orig = { log: console.log, warn: console.warn, error: console.error };
  console.log = (...a) => logs.push(a.join(' '));
  console.warn = (...a) => logs.push(a.join(' '));
  console.error = (...a) => logs.push(a.join(' '));
  env.restoreConsole = () => { console.log = orig.log; console.warn = orig.warn; console.error = orig.error; };
  delete require.cache[path.join(env.ext, 'main.js')];
  return require(path.join(env.ext, 'main.js'));
}
function glbFile(env, name) {
  const buf = Buffer.alloc(20);
  buf.write('glTF', 0, 'ascii'); buf.writeUInt32LE(2, 4); buf.writeUInt32LE(20, 8);
  fs.writeFileSync(path.join(env.level1, name + '.glb'), buf);
}
function glbMeta(env, name, over) {
  const meta = { uuid: G, subMetas: {
    f16a4: { importer: 'gltf-scene', imported: true, id: 'f16a4', uuid: G + '@f16a4', name: name + '.prefab' },
    '69262': { importer: 'gltf-mesh', imported: true, id: '69262', uuid: G + '@69262', name: 'Mesh.mesh' },
  } };
  Object.assign(meta, over || {});
  fs.writeFileSync(path.join(env.level1, name + '.glb.meta'), JSON.stringify(meta));
}
function prefabFile(env, name, uuid) {
  const arr = [{ __type__: 'cc.Prefab' },
    { __type__: 'cc.Node', _name: name, _components: [{ __id__: 2 }] },
    { __type__: 'cc.MeshRenderer', _mesh: { __uuid__: G + '@69262', __expectedType__: 'cc.Mesh' } }];
  fs.writeFileSync(path.join(env.level1, name + '.prefab'), JSON.stringify(arr));
  fs.writeFileSync(path.join(env.level1, name + '.prefab.meta'), JSON.stringify({ uuid: uuid || P }));
}
function marker(env, file, obj) { fs.writeFileSync(path.join(env.ext, file), JSON.stringify(obj)); }
const has = (env, s) => env.logs.some(l => l.includes(s));

(async () => {
  // ---------- 加载与导出 ----------
  let env = makeEnv(); let ext = loadExt(env);
  const methods = Object.keys(ext.methods).sort();
  check('L1', '真实加载导出 14 方法', methods.length === 14, methods.join(','));
  env.restoreConsole();

  // ---------- 菜单⑨ 两段式/惰性失效/范围/下游/last-run 保留 ----------
  env = makeEnv(); ext = loadExt(env);
  for (const f of ['trial-passed.json', 'trial-pending.json', 'batch1-passed.json', 'batch2-passed.json', 'batch3-pending.json', 'batch4-passed.json', 'last-run.json', 'assemble-last-run.json'])
    marker(env, f, { humanConfirmed: true, confirmedAt: '2026-12-11T00:00:00Z' });
  await ext.methods.resetBatch2(); // 第一次点击
  check('M1', '单击不删', fs.existsSync(path.join(env.ext, 'batch2-passed.json')));
  check('M2', '警告列清单', has(env, '将删除：batch2-passed.json') && has(env, 'batch4-passed.json'));
  await ext.methods.resetBatch2(); // 第二次确认
  check('M3', '双击删本批+下游', !fs.existsSync(path.join(env.ext, 'batch2-passed.json')) && !fs.existsSync(path.join(env.ext, 'batch3-pending.json')) && !fs.existsSync(path.join(env.ext, 'batch4-passed.json')));
  check('M4', '上游保留', fs.existsSync(path.join(env.ext, 'trial-passed.json')) && fs.existsSync(path.join(env.ext, 'batch1-passed.json')));
  check('M5', 'last-run/assemble-last-run 保留', fs.existsSync(path.join(env.ext, 'last-run.json')) && fs.existsSync(path.join(env.ext, 'assemble-last-run.json')));
  check('M6', '逐个删除日志', has(env, '已删除标记文件：batch2-passed.json'));
  // 范围不一致不构成确认
  await ext.methods.resetAll();
  await ext.methods.resetTrial(); // 不同范围 -> 按第一次处理，不删
  check('M7', '范围不一致不确认不删', fs.existsSync(path.join(env.ext, 'trial-passed.json')));
  // 60 秒惰性失效：改系统时间不可行，改 pendingReset 不可达；用 Date.now 打桩
  const realNow = Date.now;
  let fakeNow = realNow();
  Date.now = () => fakeNow;
  await ext.methods.resetAll(); // 第一次（t0）
  fakeNow += 61000;
  await ext.methods.resetAll(); // 超时 -> 按第一次，不删
  check('M8', '60秒惰性失效不删', fs.existsSync(path.join(env.ext, 'trial-passed.json')) && has(env, '超时失效'));
  fakeNow += 1000;
  await ext.methods.resetAll(); // 60 秒内第二次 -> 删
  Date.now = realNow;
  check('M9', '失效后重新两段式可删', !fs.existsSync(path.join(env.ext, 'trial-passed.json')) && fs.existsSync(path.join(env.ext, 'last-run.json')));
  env.restoreConsole();

  // 菜单⑨ 安全门：非登记工程拒绝
  env = makeEnv(); ext = loadExt(env, 'D:\\other\\project');
  marker(env, 'trial-passed.json', { humanConfirmed: true });
  await ext.methods.resetAll(); await ext.methods.resetAll();
  check('M10', '非登记工程安全门拒绝不删', fs.existsSync(path.join(env.ext, 'trial-passed.json')));
  env.restoreConsole();

  // 菜单⑨ 运行锁：运行中点击被拒（用 assemble 挂起模拟）
  env = makeEnv(); ext = loadExt(env);
  marker(env, 'trial-passed.json', { humanConfirmed: true });
  let releaseScene;
  const origReq = global.Editor.Message.request;
  global.Editor.Message.request = async (t, m, a) => {
    if (t === 'scene' && a.method === 'ping') { await new Promise(r => { releaseScene = r; }); return { hasScene: true, sceneName: env.sceneName }; }
    return origReq(t, m, a);
  };
  const running = ext.methods.disassembleRun();
  await new Promise(r => setTimeout(r, 20));
  await ext.methods.resetAll();
  check('M11', '运行中点⑨被运行锁拒绝', has(env, '已拒绝') && fs.existsSync(path.join(env.ext, 'trial-passed.json')));
  releaseScene(); await running;
  env.restoreConsole();

  // ---------- 子UUID/格式门/步骤2.5（试跑建 Prefab 全流程 Mock） ----------
  env = makeEnv(); ext = loadExt(env);
  glbFile(env, 'ground-v4'); glbMeta(env, 'ground-v4');
  env.assetDb['db://assets/resources/level1/ground-v4.glb'] = G;
  env.onCreatePrefab = () => { prefabFile(env, 'ground-v4', P); env.assetDb['db://assets/resources/level1/ground-v4.prefab'] = P; };
  // 其余 28 资产 Prefab 不存在 -> 组装部分，试跑要求 placed=6
  await ext.methods.trialRun();
  const cmn = env.sceneCalls.find(c => c.method === 'createModelNode');
  check('S1', 'createModelNode 传子UUID', cmn && cmn.args[0] === G + '@f16a4', cmn && cmn.args[0]);
  check('S2', '格式门接受@后缀（试跑通过）', has(env, '试跑全流程通过'));
  check('S3', 'trial-pending 写入', fs.existsSync(path.join(env.ext, 'trial-pending.json')));
  env.restoreConsole();

  // 子UUID识别失败关闭：gltf-scene 缺失 -> 不创建节点、不回退主UUID
  env = makeEnv(); ext = loadExt(env);
  glbFile(env, 'ground-v4');
  glbMeta(env, 'ground-v4', { subMetas: { '69262': { importer: 'gltf-mesh', imported: true, id: '69262', uuid: G + '@69262', name: 'Mesh.mesh' } } });
  env.assetDb['db://assets/resources/level1/ground-v4.glb'] = G;
  await ext.methods.trialRun();
  check('S4', '识别失败关闭不建节点', !env.sceneCalls.some(c => c.method === 'createModelNode') && has(env, '不回退 GLB 主 uuid'));
  env.restoreConsole();

  // F1：.meta 结构不符只记 E6 无法判定，不记 E21
  env = makeEnv(); ext = loadExt(env);
  glbFile(env, 'ground-v4');
  fs.writeFileSync(path.join(env.level1, 'ground-v4.glb.meta'), JSON.stringify({ uuid: G, subMetas: { x: { uuid: 'bad' } } }));
  env.assetDb['db://assets/resources/level1/ground-v4.glb'] = G;
  await ext.methods.trialRun();
  check('F1', '.meta结构不符记无法判定(E6)无E21', has(env, '无法判定') && !has(env, '部分 Prefab 不一致'));
  env.restoreConsole();

  // ---------- B6 组合4：asset-db无/磁盘有 -> fail-closed 不重建 ----------
  env = makeEnv(); ext = loadExt(env);
  glbFile(env, 'ground-v4'); glbMeta(env, 'ground-v4'); prefabFile(env, 'ground-v4', P);
  env.assetDb['db://assets/resources/level1/ground-v4.glb'] = G;
  const before4 = fs.readFileSync(path.join(env.level1, 'ground-v4.prefab'), 'utf8');
  await ext.methods.trialRun();
  check('C4a', '组合4 E21 fail-closed', has(env, '部分 Prefab 不一致') && has(env, 'asset-db：无') && has(env, '禁止自动重新创建'));
  check('C4b', '组合4 不误删不覆盖不重建', fs.readFileSync(path.join(env.level1, 'ground-v4.prefab'), 'utf8') === before4 && !env.sceneCalls.some(c => c.method === 'createModelNode'));
  env.restoreConsole();

  // ---------- B6 组合2：磁盘损坏 ----------
  env = makeEnv(); ext = loadExt(env);
  glbFile(env, 'ground-v4'); glbMeta(env, 'ground-v4');
  fs.writeFileSync(path.join(env.level1, 'ground-v4.prefab'), 'not json');
  fs.writeFileSync(path.join(env.level1, 'ground-v4.prefab.meta'), JSON.stringify({ uuid: P }));
  env.assetDb['db://assets/resources/level1/ground-v4.glb'] = G;
  env.assetDb['db://assets/resources/level1/ground-v4.prefab'] = P;
  await ext.methods.trialRun();
  check('C2', '组合2 E21 磁盘损坏', has(env, '磁盘文件：损坏') && fs.existsSync(path.join(env.level1, 'ground-v4.prefab')));
  env.restoreConsole();

  // ---------- B6 组合6 + B3（第2批前复核第1批） ----------
  async function batch2Env(onRefresh) {
    const e = makeEnv(); const x = loadExt(e);
    // 试跑+第1批标记；第1批 7 个 Prefab 齐备，其中 floater-a-v4 磁盘 uuid=B
    marker(e, 'trial-passed.json', { humanConfirmed: true, prefabUuid: P });
    const names = ['floater-a-v4', 'crate-v4', 'floater-140', 'ground-140', 'ground-240', 'ground-360', 'ground-thin-240'];
    marker(e, 'batch1-passed.json', { humanConfirmed: true, prefabUuids: names.map(n => ({ name: n, prefabUuid: P })) });
    for (const n of names) {
      glbFile(e, n); glbMeta(e, n); prefabFile(e, n, n === 'floater-a-v4' ? P2 : P);
      e.assetDb['db://assets/resources/level1/' + n + '.glb'] = G;
      e.assetDb['db://assets/resources/level1/' + n + '.prefab'] = P;
    }
    e.onRefresh = onRefresh;
    return { e, x };
  }
  // 组合6 刷新后仍不一致 -> 停下保留
  let r6 = await batch2Env(null);
  const before6 = fs.readFileSync(path.join(r6.e.level1, 'floater-a-v4.prefab'), 'utf8');
  await r6.x.methods.batch2Run();
  check('C6a', '组合6 刷新前后记录+E21标记一致', has(r6.e, '刷新前三处状态') && has(r6.e, '刷新后三处状态') && has(r6.e, '标记 uuid：一致'));
  check('C6b', '组合6 停下保留不删不覆盖', fs.readFileSync(path.join(r6.e.level1, 'floater-a-v4.prefab'), 'utf8') === before6 && !has(r6.e, '第 2 批开始') === false);
  r6.e.restoreConsole();
  // 组合6 刷新后恢复一致 -> 六项校验+标记核对后继续（第2批 GLB 缺失将在建批时停，但复核应通过）
  r6 = await batch2Env(() => { prefabFile(r6.e, 'floater-a-v4', P); });
  await r6.x.methods.batch2Run();
  check('C6c', '组合6 恢复一致校验后继续', has(r6.e, '组合 6 刷新后恢复一致'));
  r6.e.restoreConsole();

  // B3：第1批文件损坏 -> 第2批被拒
  env = makeEnv(); ext = loadExt(env);
  marker(env, 'batch1-passed.json', { humanConfirmed: true, prefabUuids: [{ name: 'floater-a-v4', prefabUuid: P }] });
  glbFile(env, 'floater-a-v4'); glbMeta(env, 'floater-a-v4');
  fs.writeFileSync(path.join(env.level1, 'floater-a-v4.prefab'), 'broken');
  fs.writeFileSync(path.join(env.level1, 'floater-a-v4.prefab.meta'), JSON.stringify({ uuid: P }));
  env.assetDb['db://assets/resources/level1/floater-a-v4.glb'] = G;
  env.assetDb['db://assets/resources/level1/floater-a-v4.prefab'] = P;
  await ext.methods.batch2Run();
  check('B3', '上一批文件损坏拒绝下一批', has(env, '批量被拒绝') && has(env, '磁盘文件：损坏'));
  env.restoreConsole();

  // ---------- B5 组装写 last-run tag=assemble + layout 自检/弹簧偏移 ----------
  env = makeEnv(); ext = loadExt(env);
  marker(env, 'last-run.json', { tag: 'trial', results: [] });
  // 全部 29 资产 Prefab 存在
  const layout = JSON.parse(fs.readFileSync(path.join(env.ext, 'layout.json'), 'utf8'));
  for (const a of [...new Set(layout.instances.map(i => i.asset))])
    env.assetDb['db://assets/resources/level1/' + a + '.prefab'] = P;
  await ext.methods.assembleRun();
  const report = JSON.parse(fs.readFileSync(path.join(env.ext, 'last-run.json'), 'utf8'));
  check('B5a', '组装写last-run tag=assemble整覆盖', report.tag === 'assemble' && report.results[0].placed === 88);
  check('B5b', '不写assemble-last-run', !fs.existsSync(path.join(env.ext, 'assemble-last-run.json')));
  const springs = env.placements.filter(p => p.asset === 'spring-n2');
  check('L8a', '弹簧呈现y=60逻辑40+偏移20', springs.length === 3 && springs.every(p => p.y === 60), JSON.stringify(springs.map(p => p.y)));
  check('L8b', '88实例摆放', env.placements.length === 88);
  env.restoreConsole();

  // layout 自检失败即停：改坏副本 layout
  env = makeEnv();
  const bad = JSON.parse(fs.readFileSync(path.join(env.ext, 'layout.json'), 'utf8'));
  bad.instances = bad.instances.slice(0, 87);
  fs.writeFileSync(path.join(env.ext, 'layout.json'), JSON.stringify(bad));
  ext = loadExt(env);
  await ext.methods.assembleRun();
  check('L8c', '布局自检失败停止组装', has(env, '布局自检失败') && !env.placements);
  env.restoreConsole();

  // ---------- 安全：disassemble 游戏场景拒绝 ----------
  env = makeEnv(); env.sceneName = 'level1-first-stubborn'; ext = loadExt(env);
  await ext.methods.disassembleRun();
  check('SEC1', '游戏场景拆除被拒不调removeAssembly', has(env, '拆除被拒绝') && !env.sceneCalls.some(c => c.method === 'removeAssembly'));
  env.restoreConsole();

  process.stdout.write('TOTAL pass=' + pass + ' fail=' + fail + '\n');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
